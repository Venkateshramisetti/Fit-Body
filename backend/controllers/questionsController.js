const Question = require('../models/questions');

// Get all question templates
exports.getAllQuestions = async (req, res) => {
    try {
        const questions = await Question.find({}).sort({ order: 1 });
        res.json(questions);
    } catch (error) {
        console.error(error.message);
        res.status(500).send('Server Error');
    }
};

// Get onboarding questions
exports.getOnboardingQuestions = async (req, res) => {
    try {
        // Get questions specifically for onboarding (could filter by a category field if needed)
        const questions = await Question.find({}).sort({ order: 1 });
        res.json({
            success: true,
            questions
        });
    } catch (error) {
        console.error('Error fetching onboarding questions:', error.message);
        res.status(500).json({ success: false, message: 'Server Error', error: error.message });
    }
};

// Create a new question (admin only)
exports.createQuestion = async (req, res) => {
    try {
        // In a real application, you would add admin validation here
        const { text, type, options, required, order } = req.body;
        
        const newQuestion = new Question({
            text,
            type,
            options,
            required,
            order
        });
        
        await newQuestion.save();
        res.status(201).json(newQuestion);
    } catch (error) {
        console.error(error.message);
        res.status(500).send('Server Error');
    }
};