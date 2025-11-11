const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const workoutPlanController = require('../controllers/workoutPlanController');

// Save or update a workout plan
router.post('/', auth, workoutPlanController.saveWorkoutPlan);

// Get a workout plan by goal type
router.get('/:goalType', auth, workoutPlanController.getWorkoutPlan);

// Get all workout plans for a user
router.get('/', auth, workoutPlanController.getAllWorkoutPlans);

// Delete a workout plan
router.delete('/:planId', auth, workoutPlanController.deleteWorkoutPlan);

module.exports = router;