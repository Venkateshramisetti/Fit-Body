const express = require('express');
const router = express.Router();
const planController = require('../controllers/planController');
const auth = require('../middleware/auth');

// All routes require authentication
router.use(auth);

// Generate a new workout plan
router.post('/generate', planController.generatePlan);

// Get current workout plan
router.get('/current', planController.getCurrentPlan);

// Regenerate workout plan
router.post('/regenerate', planController.regeneratePlan);

// Get all workout plans for a user
router.get('/history', planController.getUserPlans);

module.exports = router;