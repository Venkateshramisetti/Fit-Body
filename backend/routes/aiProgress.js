const express = require('express');
const router = express.Router();
const { auth } = require('../middleware/auth');
const { 
  logAIWorkoutProgress, 
  getProgressHistory,
  getProgressSummary
} = require('../controllers/aiProgressController');

// Log progress for AI workout plan
router.post('/log', auth, logAIWorkoutProgress);

// Get progress history for a user
router.get('/history/:userId', auth, getProgressHistory);

// Get progress summary for a user
router.get('/summary/:userId', auth, getProgressSummary);

module.exports = router;