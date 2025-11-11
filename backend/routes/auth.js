const express = require('express');
const router = express.Router();
const { register, login, getMe, saveQuestionnaire, updateProfile, setupAgent, createAgent } = require('../controllers/authController');
const auth = require('../middleware/auth');

// @route   POST /api/auth/register
// @desc    Register user
// @access  Public
router.post('/register', register);

// @route   POST /api/auth/login
// @desc    Login user
// @access  Public
router.post('/login', login);

// @route   GET /api/auth/me
// @desc    Get current user
// @access  Private
router.get('/me', auth, getMe);

// @route   POST /api/auth/questionnaire
// @desc    Save questionnaire answers
// @access  Private
router.post('/questionnaire', auth, saveQuestionnaire);

// @route   PUT /api/auth/profile
// @desc    Update user profile
// @access  Private
router.put('/profile', auth, updateProfile);

// @route   POST /api/auth/setup-agent
// @desc    Save agent details and onboarding answers
// @access  Private
router.post('/setup-agent', auth, setupAgent);

// @route   POST /api/auth/create-agent
// @desc    Create AI Agent for user
// @access  Private
router.post('/create-agent', auth, createAgent);

module.exports = router;