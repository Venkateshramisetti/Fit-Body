const express = require('express');
const router = express.Router();
const { getAllQuestions, createQuestion, getOnboardingQuestions } = require('../controllers/questionsController');
const auth = require('../middleware/auth');

// @route   GET /api/questions
// @desc    Get all question templates
// @access  Public
router.get('/', getAllQuestions);

// @route   GET /api/questions/onboarding
// @desc    Get onboarding questions
// @access  Private
router.get('/onboarding', auth, getOnboardingQuestions);

// @route   POST /api/questions
// @desc    Create a new question (admin only)
// @access  Private (Admin)
router.post('/', auth, createQuestion);

module.exports = router;