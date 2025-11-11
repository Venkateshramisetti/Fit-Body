const chatProvider = require('../services/chatProvider');
const User = require('../models/user');

// @desc    Send message to AI chatbot
// @route   POST /api/chatbot/message
// @access  Private
exports.sendMessage = async (req, res) => {
    try {
        const { message } = req.body;
        const userId = req.user.id;

        if (!message || message.trim() === '') {
            return res.status(400).json({ 
                success: false, 
                message: 'Message is required' 
            });
        }

        // Get user's AI agent configuration
        const user = await User.findById(userId);
        const agentName = user.aiAgent?.name || 'FitBot';
        const agentGender = user.aiAgent?.gender || 'female';

        // Send message to AI
        const aiResponse = await chatProvider.sendMessage(userId, message, agentName, agentGender);

        if (aiResponse.success) {
            res.json({
                success: true,
                response: aiResponse.response,
                agentName: aiResponse.agentName,
                timestamp: new Date()
            });
        } else {
            res.status(500).json({
                success: false,
                message: aiResponse.error,
                fallbackResponse: aiResponse.fallbackResponse
            });
        }
    } catch (error) {
        console.error('Chatbot message error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error',
            fallbackResponse: "I'm sorry, I'm having trouble right now. Please try again!"
        });
    }
};

// @desc    Get chat history
// @route   GET /api/chatbot/history
// @access  Private
exports.getChatHistory = async (req, res) => {
    try {
        const userId = req.user.id;
        const history = chatProvider.getChatHistory(userId);

        res.json({
            success: true,
            history: history
        });
    } catch (error) {
        console.error('Get chat history error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Clear chat session
// @route   DELETE /api/chatbot/session
// @access  Private
exports.clearChatSession = async (req, res) => {
    try {
        const userId = req.user.id;
        const result = chatProvider.clearChatSession(userId);

        res.json(result);
    } catch (error) {
        console.error('Clear chat session error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Update AI agent configuration
// @route   PUT /api/chatbot/agent
// @access  Private
exports.updateAgentConfig = async (req, res) => {
    try {
        const { name, gender } = req.body;
        const userId = req.user.id;

        if (!name || !gender) {
            return res.status(400).json({
                success: false,
                message: 'Agent name and gender are required'
            });
        }

        if (!['male', 'female'].includes(gender)) {
            return res.status(400).json({
                success: false,
                message: 'Gender must be either "male" or "female"'
            });
        }

        // Update user's AI agent configuration in database
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Check if this is the first time creating an agent
        const isFirstAgentCreation = !user.aiAgent || !user.aiAgent.isActive;

        user.aiAgent = {
            name: name,
            gender: gender,
            isActive: true
        };

        await user.save();

        // Update AI chatbot configuration - ensure unique agent per user
        chatProvider.updateAgentConfig(userId, name, gender);

        res.json({
            success: true,
            message: 'AI agent configuration updated successfully',
            agent: user.aiAgent,
            redirectToOnboarding: isFirstAgentCreation // Flag to redirect to onboarding questions
        });
    } catch (error) {
        console.error('Update agent config error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Get available AI models (for debugging)
// @route   GET /api/chatbot/models
// @access  Private
exports.getAvailableModels = async (req, res) => {
    try {
        const models = await chatProvider.getAvailableModels();
        res.json(models);
    } catch (error) {
        console.error('Get models error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};