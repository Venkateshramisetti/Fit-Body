const User = require('../models/user');
const Question = require('../models/questions');

// BMI helpers
function computeBmi(heightCm, weightKg) {
    if (typeof heightCm !== 'number' || typeof weightKg !== 'number') return null;
    if (heightCm <= 0 || weightKg <= 0) return null;
    const heightM = heightCm / 100;
    return weightKg / (heightM * heightM);
}

function getBmiCategory(bmi) {
    if (typeof bmi !== 'number' || !isFinite(bmi)) return null;
    if (bmi < 18.5) return 'Underweight';
    if (bmi < 25) return 'Normal';
    if (bmi < 30) return 'Overweight';
    return 'Obese';
}

// Save user answers
exports.saveUserAnswers = async (req, res) => {
    try {
        const { id } = req.params;
        const { userDetails, answers } = req.body;
        
        // Check if the user is trying to update their own profile or is an admin
        if (id !== req.user.id) {
            return res.status(403).json({ message: 'Unauthorized access' });
        }
        
        const user = await User.findById(id);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        
        // Update user details if provided
        if (userDetails) {
            if (!user.profile) {
                user.profile = {};
            }
            
            // Update profile fields
            Object.entries(userDetails).forEach(([key, value]) => {
                user.profile[key] = value;
            });
        }
        
        // Update or add answers
        if (answers) {
            // Handle direct key-value pairs from frontend
            if (typeof answers === 'object' && !Array.isArray(answers)) {
                // Convert object format to array format for database
                const answersArray = [];
                
                // Get all questions to match with answers
                const questions = await Question.find({});
                
                Object.entries(answers).forEach(([key, value]) => {
                    // Find matching question by key similarity
                    const matchingQuestion = questions.find(q => 
                        q.text.toLowerCase().includes(key.toLowerCase())
                    );
                    
                    if (matchingQuestion) {
                        answersArray.push({
                            questionId: matchingQuestion._id,
                            answer: value
                        });
                    }
                });
                
                // Update existing answers or add new ones
                answersArray.forEach(newAnswer => {
                    const existingAnswerIndex = user.answers.findIndex(
                        answer => answer.questionId.toString() === newAnswer.questionId.toString()
                    );
                    
                    if (existingAnswerIndex >= 0) {
                        user.answers[existingAnswerIndex].answer = newAnswer.answer;
                    } else {
                        user.answers.push(newAnswer);
                    }
                });
            } else if (Array.isArray(answers)) {
                // Handle array format (original implementation)
                answers.forEach(newAnswer => {
                    const existingAnswerIndex = user.answers.findIndex(
                        answer => answer.questionId.toString() === newAnswer.questionId
                    );
                    
                    if (existingAnswerIndex >= 0) {
                        user.answers[existingAnswerIndex] = newAnswer;
                    } else {
                        user.answers.push(newAnswer);
                    }
                });
            }
        }
        
        await user.save();
        
        // Return updated user with formatted answers
        const updatedUser = await User.findById(id).populate('answers.questionId');
        const formattedAnswers = {};
        
        if (updatedUser.answers && updatedUser.answers.length > 0) {
            updatedUser.answers.forEach(answer => {
                if (answer.questionId && answer.questionId.text) {
                    // Extract key from question text
                    let key = answer.questionId.text.toLowerCase();
                    
                    // Map common question patterns to expected keys
                    if (key.includes('fitness goal')) {
                        formattedAnswers.fitnessGoal = answer.answer;
                    } else if (key.includes('experience level')) {
                        formattedAnswers.experienceLevel = answer.answer;
                    } else if (key.includes('activity level')) {
                        formattedAnswers.activityLevel = answer.answer;
                    } else if (key.includes('preferred workout time')) {
                        formattedAnswers.preferredWorkoutTime = answer.answer;
                    } else if (key.includes('equipment')) {
                        formattedAnswers.equipment = answer.answer;
                    } else if (key.includes('sleep')) {
                        formattedAnswers.sleepHours = answer.answer;
                    } else if (key.includes('steps')) {
                        formattedAnswers.steps = answer.answer;
                    } else if (key.includes('diet')) {
                        formattedAnswers.dietaryPreference = answer.answer;
                    } else if (key.includes('water')) {
                        formattedAnswers.water = answer.answer;
                    } else if (key.includes('injuries')) {
                        formattedAnswers.injuries = answer.answer;
                    } else if (key.includes('body fat')) {
                        formattedAnswers.bodyFat = answer.answer;
                    } else if (key.includes('heart rate')) {
                        formattedAnswers.heartRate = answer.answer;
                    } else if (key.includes('training days')) {
                        formattedAnswers.trainingDays = answer.answer;
                    } else if (key.includes('split')) {
                        formattedAnswers.trainingSplit = answer.answer;
                    } else if (key.includes('focus areas')) {
                        formattedAnswers.focusAreas = answer.answer;
                    } else if (key.includes('allergies')) {
                        formattedAnswers.allergies = answer.answer;
                    } else if (key.includes('health conditions')) {
                        formattedAnswers.healthConditions = answer.answer;
                    } else if (key.includes('target weight')) {
                        formattedAnswers.targetWeight = answer.answer;
                    } else if (key.includes('target date')) {
                        formattedAnswers.targetDate = answer.answer;
                    }
                }
            });
        }
        
        // Compute BMI based on latest saved details
        const latestWeightEntry = (updatedUser.weightEntries || [])
            .slice()
            .sort((a, b) => new Date(b.date) - new Date(a.date))[0];
        const resolvedWeight = updatedUser.profile?.weight ?? updatedUser.profile?.weightKg ?? latestWeightEntry?.weightKg;
        const resolvedHeight = updatedUser.profile?.height ?? updatedUser.profile?.heightCm;
        const bmi = computeBmi(Number(resolvedHeight), Number(resolvedWeight));
        const bmiCategory = bmi != null ? getBmiCategory(bmi) : null;

        res.json({ 
            message: 'Profile updated successfully', 
            user: updatedUser,
            answers: formattedAnswers,
            bmi,
            bmiCategory
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).send('Server Error');
    }
};

// Get user profile with answers
exports.getUserProfile = async (req, res) => {
    try {
        const userId = req.user.id;
        
        const user = await User.findById(userId).populate('answers.questionId');
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }
        
        // Get all questions to display alongside answers
        const questions = await Question.find({});
        
        // Compute latest weight and height with fallbacks
        const latestWeightEntry = (user.weightEntries || [])
            .sort((a, b) => new Date(b.date) - new Date(a.date))[0];
        const resolvedWeight = latestWeightEntry?.weightKg ?? user.profile?.weight ?? user.profile?.weightKg;
        const resolvedHeight = user.profile?.height ?? user.profile?.heightCm;

        // Format the response to match frontend expectations
        const userProfile = {
            name: user.name,
            email: user.email,
            createdAt: user.createdAt,
            pronouns: user.pronouns,
            age: user.profile?.age,
            height: resolvedHeight,
            weight: resolvedWeight,
            goal: user.profile?.goal,
            medicalNotes: user.profile?.medicalNotes,
            preferredWorkoutTime: user.profile?.preferredWorkoutTime,
            country: user.profile?.country,
            lastLockDate: user.profile?.lastLockDate
        };

        // Compute BMI and category
        const bmi = computeBmi(Number(resolvedHeight), Number(resolvedWeight));
        const bmiCategory = bmi != null ? getBmiCategory(bmi) : null;
        
        // Process questionnaire answers
        const processedAnswers = {};
        if (user.answers && user.answers.length > 0) {
            user.answers.forEach(answer => {
                if (answer.questionId && answer.questionId.text) {
                    const questionText = answer.questionId.text;
                    
                    // Map questions to expected answer keys using the actual question text as key
                    processedAnswers[questionText] = answer.answer;
                    
                    // Also map to expected answer keys for compatibility
                    const questionTextLower = questionText.toLowerCase();
                    if (questionTextLower.includes('fitness goal')) {
                        processedAnswers.fitnessGoal = answer.answer;
                    } else if (questionTextLower.includes('experience level')) {
                        processedAnswers.experienceLevel = answer.answer;
                    } else if (questionTextLower.includes('activity level')) {
                        processedAnswers.activityLevel = answer.answer;
                    } else if (questionTextLower.includes('preferred workout time')) {
                        processedAnswers.preferredWorkoutTime = answer.answer;
                    } else if (questionTextLower.includes('equipment')) {
                        processedAnswers.equipment = answer.answer;
                    } else if (questionTextLower.includes('sleep')) {
                        processedAnswers.sleepHours = answer.answer;
                    } else if (questionTextLower.includes('steps')) {
                        processedAnswers.steps = answer.answer;
                    } else if (questionTextLower.includes('diet')) {
                        processedAnswers.dietaryPreference = answer.answer;
                    } else if (questionTextLower.includes('water')) {
                        processedAnswers.water = answer.answer;
                    } else if (questionTextLower.includes('injuries')) {
                        processedAnswers.injuries = answer.answer;
                    } else if (questionTextLower.includes('body fat')) {
                        processedAnswers.bodyFat = answer.answer;
                    } else if (questionTextLower.includes('heart rate')) {
                        processedAnswers.heartRate = answer.answer;
                    } else if (questionTextLower.includes('training days')) {
                        processedAnswers.trainingDays = answer.answer;
                    } else if (questionTextLower.includes('split')) {
                        processedAnswers.trainingSplit = answer.answer;
                    } else if (questionTextLower.includes('focus areas')) {
                        processedAnswers.focusAreas = answer.answer;
                    } else if (questionTextLower.includes('allergies')) {
                        processedAnswers.allergies = answer.answer;
                    } else if (questionTextLower.includes('health conditions')) {
                        processedAnswers.healthConditions = answer.answer;
                    } else if (questionTextLower.includes('target weight')) {
                        processedAnswers.targetWeight = answer.answer;
                    } else if (questionTextLower.includes('target date')) {
                        processedAnswers.targetDate = answer.answer;
                    } else if (questionTextLower.includes('age')) {
                        processedAnswers.age = answer.answer;
                    } else if (questionTextLower.includes('height')) {
                        processedAnswers.height = answer.answer;
                    } else if (questionTextLower.includes('weight')) {
                        processedAnswers.weight = answer.answer;
                    } else if (questionTextLower.includes('goal') || questionTextLower.includes('fitness')) {
                        processedAnswers.fitnessGoal = answer.answer;
                    } else if (questionTextLower.includes('medical')) {
                        processedAnswers.healthConditions = answer.answer;
                    } else if (questionTextLower.includes('preferred workout time') || questionTextLower.includes('workout time')) {
                        processedAnswers.preferredWorkoutTime = answer.answer;
                    } else if (questionTextLower.includes('activity level')) {
                        processedAnswers.activityLevel = answer.answer;
                    } else if (questionTextLower.includes('training experience') || questionTextLower.includes('experience')) {
                        processedAnswers.experienceLevel = answer.answer;
                    } else if (questionTextLower.includes('equipment')) {
                        processedAnswers.equipment = answer.answer;
                    } else if (questionTextLower.includes('hours of sleep') || questionTextLower.includes('sleep')) {
                        processedAnswers.sleepHours = answer.answer;
                    } else if (questionTextLower.includes('daily steps') || questionTextLower.includes('steps')) {
                        processedAnswers.steps = answer.answer;
                    } else if (questionTextLower.includes('diet preference') || questionTextLower.includes('diet')) {
                        processedAnswers.dietaryPreference = answer.answer;
                    } else if (questionTextLower.includes('water')) {
                        processedAnswers.water = answer.answer;
                    } else if (questionTextLower.includes('injuries') || questionTextLower.includes('limitations')) {
                        processedAnswers.injuries = answer.answer;
                    } else if (questionTextLower.includes('body fat')) {
                        processedAnswers.bodyFat = answer.answer;
                    } else if (questionTextLower.includes('resting heart rate') || questionTextLower.includes('heart rate')) {
                        processedAnswers.heartRate = answer.answer;
                    } else if (questionTextLower.includes('days per week') || questionTextLower.includes('train')) {
                        processedAnswers.trainingDays = answer.answer;
                    } else if (questionTextLower.includes('training split') || questionTextLower.includes('split')) {
                        processedAnswers.trainingSplit = answer.answer;
                    } else if (questionTextLower.includes('focus')) {
                        processedAnswers.focusAreas = answer.answer;
                    } else if (questionTextLower.includes('stress level') || questionTextLower.includes('stress')) {
                        processedAnswers.stressLevel = answer.answer;
                    }
                }
            });
        }

        res.json({
            success: true,
            user: userProfile,
            answers: processedAnswers,
            weightEntries: user.weightEntries || [],
            aiAgent: user.aiAgent || null,
            questions,
            bmi,
            bmiCategory
        });
    } catch (error) {
        console.error('Get user profile error:', error.message);
        res.status(500).json({ success: false, message: 'Server error', error: error.message });
    }
};

// Add a new weight entry and optionally update current profile weight
exports.addWeightEntry = async (req, res) => {
    try {
        const { id } = req.params;
        const { weightKg, date, fatPercentage, musclePercentage } = req.body;

        if (id !== req.user.id) {
            return res.status(403).json({ message: 'Unauthorized access' });
        }

        if (typeof weightKg !== 'number' || weightKg <= 0) {
            return res.status(400).json({ message: 'Invalid weight value' });
        }

        const user = await User.findById(id);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Enforce 31-day lock: if last entry < 31 days ago, block
        user.weightEntries = user.weightEntries || [];
        const lastEntry = user.weightEntries
            .slice()
            .sort((a, b) => new Date(b.date) - new Date(a.date))[0];
        const nowDate = date ? new Date(date) : new Date();
        if (lastEntry) {
            const diffMs = nowDate - new Date(lastEntry.date);
            const diffDays = diffMs / (1000 * 60 * 60 * 24);
            if (diffDays < 31) {
                return res.status(400).json({
                    message: 'Locked until day 31',
                    locked: true,
                    daysRemaining: Math.ceil(31 - diffDays)
                });
            }
        }

        // Push new entry with optional fat/muscle percentages
        user.weightEntries.push({ 
            weightKg, 
            date: nowDate,
            fatPercentage: typeof fatPercentage === 'number' ? fatPercentage : undefined,
            musclePercentage: typeof musclePercentage === 'number' ? musclePercentage : undefined
        });

        // Update latest weight in profile for convenience
        user.profile = user.profile || {};
        user.profile.weight = weightKg;
        user.profile.weightKg = weightKg;

        await user.save();

        res.json({
            message: 'Weight entry added successfully',
            weightEntries: user.weightEntries
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).send('Server Error');
    }
};

// Update user pronouns
exports.updatePronouns = async (req, res) => {
    try {
        const { id } = req.params;
        const { pronouns } = req.body;
        
        if (id !== req.user.id) {
            return res.status(403).json({ message: 'Unauthorized access' });
        }
        
        const user = await User.findById(id);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        
        user.pronouns = pronouns;
        await user.save();
        
        res.json({ message: 'Pronouns updated successfully', user });
    } catch (error) {
        console.error(error.message);
        res.status(500).send('Server Error');
    }
};