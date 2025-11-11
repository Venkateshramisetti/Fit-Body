const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const userPlanController = require('../controllers/userPlanController');

// All routes require authentication
router.use(auth);

// Fetch current user's plan (both current and saved)
router.get('/', userPlanController.getUserPlan);

// Set/update the current (unsaved) plan
router.put('/current', userPlanController.setCurrentPlan);

// Save/lock the current plan (or provided plan)
router.post('/save', userPlanController.saveCurrentPlan);

module.exports = router;