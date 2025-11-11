const express = require('express');
const router = express.Router();
const { saveUserAnswers, getUserProfile, updatePronouns, addWeightEntry } = require('../controllers/userProfileController');
const auth = require('../middleware/auth');

// @route   PUT /api/users/:id/answers
// @desc    Save user answers
// @access  Private
router.put('/:id/answers', auth, saveUserAnswers);

// @route   PUT /api/users/:id/profile
// @desc    Update profile details and answers
// @access  Private
router.put('/:id/profile', auth, saveUserAnswers);

// @route   GET /api/users/:id/profile
// @desc    Get user profile with answers
// @access  Private
router.get('/:id/profile', auth, getUserProfile);

// @route   PUT /api/users/:id/pronouns
// @desc    Update user pronouns
// @access  Private
router.put('/:id/pronouns', auth, updatePronouns);

// @route   POST /api/users/:id/weight-entries
// @desc    Add a new weight entry
// @access  Private
router.post('/:id/weight-entries', auth, addWeightEntry);

module.exports = router;