const User = require('../models/user');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

// Generate JWT Token
const generateToken = (userId) => {
    return jwt.sign(
        { user: { id: userId } },
        process.env.JWT_SECRET,
        { expiresIn: '7d' }
    );
};

// @desc    Register user
// @route   POST /api/auth/register
// @access  Public
exports.register = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        // Validation
        if (!name || !email || !password) {
            return res.status(400).json({ success: false, message: 'Please provide all required fields' });
        }

        if (password.length < 6) {
            return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
        }

        // Check if user already exists by email
        const existingUserByEmail = await User.findOne({ email });
        if (existingUserByEmail) {
            return res.status(400).json({ success: false, message: 'User already exists with this email' });
        }

        // Check if user already exists by name
        const existingUserByName = await User.findOne({ name });
        if (existingUserByName) {
            return res.status(400).json({ success: false, message: 'Username already taken. Please choose another one.' });
        }

        // Create user without default AI agent settings
        const user = new User({
            name,
            email,
            password,
            isFirstLogin: true,
            // No default agent - user will create one after signup
        });

        await user.save();

        // Generate token
        const token = generateToken(user._id);

        // Reset chatbot session for this user (empty chat except for initial greeting)
        const chatProvider = require('../services/chatProvider');
        chatProvider.clearChatSession(user._id);

        res.status(201).json({
            success: true,
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                isFirstLogin: user.isFirstLogin
            },
            nextStep: 'createAgent' // Direct to agent creation immediately after signup
        });
    } catch (error) {
        console.error('Register error:', error.message);
        res.status(500).json({ success: false, message: 'Server error during registration', error: error.message });
    }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res) => {
    try {
        const { name, password } = req.body;

        // Validation
        if (!name || !password) {
            return res.status(400).json({ success: false, message: 'Please provide username and password' });
        }

        // Check if user exists by username (name)
        const user = await User.findOne({ name });
        if (!user) {
            return res.status(400).json({ success: false, message: 'Invalid credentials' });
        }

        // Check password
        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            return res.status(400).json({ success: false, message: 'Invalid credentials' });
        }

        // Reset chatbot session for this user
        const chatProvider = require('../services/chatProvider');
        chatProvider.clearChatSession(user._id);

        // Generate token
        const token = generateToken(user._id);

        res.json({
            success: true,
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                isFirstLogin: user.isFirstLogin,
                profile: user.profile,
                aiAgent: user.aiAgent
            },
            // Add next step information for frontend redirection
            nextStep: user.isFirstLogin ? 'createAgent' : 'dashboard'
        });
    } catch (error) {
        console.error('Login error:', error.message);
        res.status(500).json({ success: false, message: 'Server error during login', error: error.message });
    }
};

// @desc    Get current user
// @route   GET /api/auth/me
// @access  Private
exports.getMe = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('-password');
        res.json(user);
    } catch (error) {
        console.error('Get user error:', error.message);
        res.status(500).json({ message: 'Server error' });
    }
};

// @desc    Save questionnaire answers
// @route   POST /api/auth/questionnaire
// @access  Private
exports.saveQuestionnaire = async (req, res) => {
    try {
        const { answers } = req.body;
        const userId = req.user.id;

        console.log('Saving questionnaire answers:', JSON.stringify(answers));
        
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        // Update user answers and mark as not first login
        user.answers = answers;
        user.isFirstLogin = false;

        // Extract goal from answers if available
        let selectedGoal = 'general';
        const goalAnswer = answers.find(answer => 
            answer.questionId === 'goal' || 
            (answer.question && answer.question.toLowerCase().includes('goal')) ||
            (answer.answer && (
                answer.answer.toLowerCase().includes('bulk') || 
                answer.answer.toLowerCase().includes('cut') || 
                answer.answer.toLowerCase().includes('recomp')
            ))
        );
        
        if (goalAnswer && goalAnswer.answer) {
            const answerText = goalAnswer.answer.toLowerCase();
            if (answerText.includes('bulk')) {
                selectedGoal = 'bulk';
            } else if (answerText.includes('cut')) {
                selectedGoal = 'cut';
            } else if (answerText.includes('recomp')) {
                selectedGoal = 'recomposition';
            }
        }

        await user.save();

        // Generate a new token to reflect updated user state
        const token = generateToken(user._id);

        console.log('Questionnaire saved successfully, redirecting to:', selectedGoal);
        
        res.json({
            success: true,
            message: 'Questionnaire saved successfully',
            token,
            user: user.toJSON(),
            nextStep: 'goalPage',
            goalPage: selectedGoal || 'general'
        });
    } catch (error) {
        console.error('Save questionnaire error:', error.message);
        res.status(500).json({ success: false, message: 'Server error', error: error.message });
    }
};

// @desc    Create AI Agent for user
// @route   POST /api/auth/create-agent
// @access  Private
exports.createAgent = async (req, res) => {
    try {
        const { agentName, agentGender } = req.body;
        const userId = req.user.id;

        // Validation
        if (!agentName || !agentGender) {
            return res.status(400).json({ success: false, message: 'Please provide agent name and gender' });
        }

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        // Update user's AI agent
        user.aiAgent = {
            name: agentName,
            gender: agentGender,
            isActive: true
        };

        await user.save();

        // Initialize chatbot session with agent details
        const chatProvider = require('../services/chatProvider');
        chatProvider.clearChatSession(user._id);
        chatProvider.getChatSession(user._id, agentName, agentGender);

        // Generate a new token to reflect updated user state
        const token = generateToken(user._id);

        res.json({
            success: true,
            message: 'Agent created successfully',
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                aiAgent: user.aiAgent
            },
            nextStep: 'onboardingQuestions' // Direct to onboarding questions after agent creation
        });
    } catch (error) {
        console.error('Create agent error:', error.message);
        res.status(500).json({ success: false, message: 'Server error during agent creation', error: error.message });
    }
};

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
exports.updateProfile = async (req, res) => {
    try {
        const userId = req.user.id;
        const updates = req.body;

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Update profile fields
        if (updates.profile) {
            user.profile = { ...user.profile, ...updates.profile };

            // If country or date field is the current date, set lock for 31 days
            if (updates.profile.country || updates.profile.date) {
                const now = new Date();
                const providedDate = updates.profile.date ? new Date(updates.profile.date) : now;
                const isToday = providedDate.toDateString() === now.toDateString();
                if (isToday) {
                    user.profile.lastLockDate = now;
                }
            }
        }

        // Removed aiAgent update from profile page
        
        if (updates.pronouns !== undefined) {
            user.pronouns = updates.pronouns;
        }

        await user.save();

        res.json({
            success: true,
            message: 'Profile updated successfully',
            user: user.toJSON()
        });
    } catch (error) {
        console.error('Update profile error:', error.message);
        res.status(500).json({ message: 'Server error' });
    }
};

// @desc    Save agent details and onboarding answers
// @route   POST /api/auth/setup-agent
// @access  Private
exports.setupAgent = async (req, res) => {
    try {
        const { aiAgent, answers } = req.body;
        const userId = req.user.id;

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        // Validate required agent fields
        if (aiAgent && (!aiAgent.name || !aiAgent.gender)) {
            return res.status(400).json({ 
                success: false, 
                message: 'Agent name and gender are required' 
            });
        }

        // Update AI agent details
        if (aiAgent) {
            user.aiAgent = { 
                name: aiAgent.name,
                gender: aiAgent.gender,
                isActive: true 
            };
            
            // If only agent details are provided (no answers), show high message and redirect to onboarding
            if (!answers || answers.length === 0) {
                await user.save();
                
                // Generate a new token to reflect updated user state
                const token = generateToken(user._id);
                
                return res.json({
                    success: true,
                    message: 'Hi! I\'m your new fitness assistant. Let\'s get to know each other better!',
                    highMessage: true, // Flag for frontend to show high message
                    token,
                    user: user.toJSON(),
                    nextStep: 'onboarding'
                });
            }
        }

        // Update user answers and mark as not first login
        if (answers && answers.length > 0) {
            user.answers = answers;
            user.isFirstLogin = false;
            
            // Extract goal from answers if available
            let selectedGoal = 'general';
            const goalAnswer = answers.find(answer => answer.questionId === 'goal' || answer.question.toLowerCase().includes('goal'));
            if (goalAnswer && goalAnswer.answer) {
                selectedGoal = goalAnswer.answer.toLowerCase();
            }
        }

        await user.save();

        // Generate a new token to reflect updated user state
        const token = generateToken(user._id);

        res.json({
            success: true,
            message: 'Onboarding completed successfully!',
            token,
            user: user.toJSON(),
            nextStep: 'goalPage', // Changed to indicate we're going to a specific goal page
            goalPage: selectedGoal || 'general'
        });
    } catch (error) {
        console.error('Agent setup error:', error.message);
        res.status(500).json({ 
            success: false, 
            message: 'Server error during agent setup',
            error: error.message 
        });
    }
};