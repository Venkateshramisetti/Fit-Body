const WorkoutPlan = require('../models/workoutPlan');

// Create or update a user's workout plan
exports.saveWorkoutPlan = async (req, res) => {
  try {
    const { goalType, userMetrics, workoutPlan, aiRecommendations } = req.body;
    const userId = req.user.id;

    // Check if user already has a workout plan for this goal type
    let existingPlan = await WorkoutPlan.findOne({ 
      userId, 
      goalType 
    });

    if (existingPlan) {
      // Update existing plan
      existingPlan.userMetrics = userMetrics;
      existingPlan.workoutPlan = workoutPlan;
      existingPlan.aiRecommendations = aiRecommendations;
      
      await existingPlan.save();
      return res.status(200).json(existingPlan);
    } else {
      // Create new plan
      const newWorkoutPlan = new WorkoutPlan({
        userId,
        goalType,
        userMetrics,
        workoutPlan,
        aiRecommendations
      });

      await newWorkoutPlan.save();
      return res.status(201).json(newWorkoutPlan);
    }
  } catch (error) {
    console.error('Error saving workout plan:', error);
    return res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get a user's workout plan by goal type
exports.getWorkoutPlan = async (req, res) => {
  try {
    const userId = req.user.id;
    const { goalType } = req.params;

    const workoutPlan = await WorkoutPlan.findOne({ 
      userId, 
      goalType 
    });

    if (!workoutPlan) {
      return res.status(404).json({ message: 'Workout plan not found' });
    }

    return res.status(200).json(workoutPlan);
  } catch (error) {
    console.error('Error fetching workout plan:', error);
    return res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get all workout plans for a user
exports.getAllWorkoutPlans = async (req, res) => {
  try {
    const userId = req.user.id;

    const workoutPlans = await WorkoutPlan.find({ userId });

    return res.status(200).json(workoutPlans);
  } catch (error) {
    console.error('Error fetching workout plans:', error);
    return res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Delete a workout plan
exports.deleteWorkoutPlan = async (req, res) => {
  try {
    const userId = req.user.id;
    const { planId } = req.params;

    const workoutPlan = await WorkoutPlan.findOne({ 
      _id: planId,
      userId 
    });

    if (!workoutPlan) {
      return res.status(404).json({ message: 'Workout plan not found' });
    }

    await WorkoutPlan.deleteOne({ _id: planId });
    return res.status(200).json({ message: 'Workout plan deleted successfully' });
  } catch (error) {
    console.error('Error deleting workout plan:', error);
    return res.status(500).json({ message: 'Server error', error: error.message });
  }
};