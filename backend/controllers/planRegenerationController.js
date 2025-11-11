const User = require('../models/user');
const WorkoutPlan = require('../models/workoutPlan');
const { generateWorkoutPlan } = require('./workoutPlanController');

// Regenerate workout plans for users whose plans are older than 7 days
const regenerateWeeklyPlans = async (req, res) => {
  try {
    // Find all workout plans that are older than 7 days
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

    const plansToUpdate = await WorkoutPlan.find({
      updatedAt: { $lt: oneWeekAgo }
    }).populate('user', 'name email preferences');

    if (plansToUpdate.length === 0) {
      return res.status(200).json({ message: 'No plans need regeneration at this time' });
    }

    const results = {
      total: plansToUpdate.length,
      successful: 0,
      failed: 0,
      details: []
    };

    // Process each plan
    for (const plan of plansToUpdate) {
      try {
        // Get user preferences from the plan
        const userPreferences = plan.user.preferences || {};
        
        // Generate a new workout plan
        const newPlan = await generateWorkoutPlan({
          goal: plan.goal,
          fitnessLevel: userPreferences.fitnessLevel || 'beginner',
          daysPerWeek: userPreferences.daysPerWeek || 3,
          timePerWorkout: userPreferences.timePerWorkout || 30,
          equipment: userPreferences.equipment || ['bodyweight']
        });

        // Update the existing plan
        plan.exercises = newPlan.exercises;
        plan.updatedAt = new Date();
        await plan.save();

        results.successful++;
        results.details.push({
          userId: plan.user._id,
          planId: plan._id,
          status: 'success',
          message: 'Plan regenerated successfully'
        });
      } catch (error) {
        results.failed++;
        results.details.push({
          userId: plan.user._id,
          planId: plan._id,
          status: 'error',
          message: error.message
        });
      }
    }

    return res.status(200).json(results);
  } catch (error) {
    console.error('Error regenerating workout plans:', error);
    return res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Schedule weekly plan regeneration (to be called by a cron job)
const scheduleWeeklyRegeneration = async () => {
  try {
    // Find all workout plans that are older than 7 days
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

    const plansToUpdate = await WorkoutPlan.find({
      updatedAt: { $lt: oneWeekAgo }
    }).populate('user', 'name email preferences');

    console.log(`Found ${plansToUpdate.length} plans to regenerate`);

    // Process each plan
    for (const plan of plansToUpdate) {
      try {
        // Get user preferences from the plan
        const userPreferences = plan.user.preferences || {};
        
        // Generate a new workout plan
        const newPlan = await generateWorkoutPlan({
          goal: plan.goal,
          fitnessLevel: userPreferences.fitnessLevel || 'beginner',
          daysPerWeek: userPreferences.daysPerWeek || 3,
          timePerWorkout: userPreferences.timePerWorkout || 30,
          equipment: userPreferences.equipment || ['bodyweight']
        });

        // Update the existing plan
        plan.exercises = newPlan.exercises;
        plan.updatedAt = new Date();
        await plan.save();

        console.log(`Successfully regenerated plan for user ${plan.user._id}`);
      } catch (error) {
        console.error(`Error regenerating plan for user ${plan.user._id}:`, error);
      }
    }

    console.log('Weekly plan regeneration completed');
  } catch (error) {
    console.error('Error in scheduled plan regeneration:', error);
  }
};

module.exports = {
  regenerateWeeklyPlans,
  scheduleWeeklyRegeneration
};