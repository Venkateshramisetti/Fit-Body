const express = require('express');
const router = express.Router();
const aiWorkoutController = require('../controllers/aiWorkoutController');
const auth = require('../middleware/auth');

// All routes require authentication
router.use(auth);

// Generate AI workout plan
router.post('/generate', aiWorkoutController.generateAIWorkoutPlan);

// Save workout plan
router.post('/save', aiWorkoutController.saveWorkoutPlan);

// Get user's AI workout plans
router.get('/plans', aiWorkoutController.getUserAIWorkoutPlans);

module.exports = router;