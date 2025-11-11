const User = require('../models/user');
const WorkoutPlan = require('../models/workoutPlan');
const Exercise = require('../models/exercise');
const { generatePersonalizedPlan } = require('../utils/geminiClient');

/**
 * Generate a new workout plan for a user
 */
exports.generatePlan = async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await User.findById(userId);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // Get user profile data from request or database
    const userProfile = req.body.userProfile || await getUserProfile(userId);
    
    // Calculate BMI
    const bmi = userProfile.weight / Math.pow(userProfile.height/100, 2);
    
    // Get exercises that match user's equipment and goals
    const exercises = await Exercise.find({
      goalType: userProfile.goalType,
      equipment: { $in: userProfile.equipment }
    });
    
    if (exercises.length === 0) {
      return res.status(400).json({ 
        message: 'No exercises found matching your equipment and goals' 
      });
    }
    
    // Generate plan using Gemini API
    const generatedPlan = await generatePersonalizedPlan(userProfile, exercises);
    
    // Enhance the workout plan with video URLs from our exercise database
    const enhancedWorkoutPlan = enhanceWorkoutPlan(generatedPlan.workoutPlan, exercises);
    
    // Create new workout plan in database
    const newPlan = new WorkoutPlan({
      userId,
      goalType: userProfile.goalType,
      bmi,
      weekNumber: await getNextWeekNumber(userId),
      userMetrics: userProfile,
      workoutPlan: enhancedWorkoutPlan,
      nutritionPlan: generatedPlan.nutritionPlan,
      aiRecommendations: generatedPlan.aiRecommendations
    });
    
    await newPlan.save();
    
    res.status(201).json({
      message: 'Workout plan generated successfully',
      plan: newPlan
    });
  } catch (error) {
    console.error('Error generating workout plan:', error);
    res.status(500).json({ message: 'Failed to generate workout plan' });
  }
};

/**
 * Get the current workout plan for a user
 */
exports.getCurrentPlan = async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Get the most recent workout plan
    const currentPlan = await WorkoutPlan.findOne({ 
      userId 
    }).sort({ generatedAt: -1 });
    
    if (!currentPlan) {
      return res.status(404).json({ message: 'No workout plan found' });
    }
    
    res.status(200).json({ plan: currentPlan });
  } catch (error) {
    console.error('Error fetching workout plan:', error);
    res.status(500).json({ message: 'Failed to fetch workout plan' });
  }
};

/**
 * Regenerate a workout plan for a user
 */
exports.regeneratePlan = async (req, res) => {
  try {
    // Similar to generatePlan but forces a new plan generation
    const userId = req.user.id;
    
    // Delete the current plan if requested
    if (req.query.replace === 'true') {
      await WorkoutPlan.findOneAndDelete({ 
        userId 
      }).sort({ generatedAt: -1 });
    }
    
    // Then generate a new plan
    return exports.generatePlan(req, res);
  } catch (error) {
    console.error('Error regenerating workout plan:', error);
    res.status(500).json({ message: 'Failed to regenerate workout plan' });
  }
};

/**
 * Get all workout plans for a user
 */
exports.getUserPlans = async (req, res) => {
  try {
    const userId = req.user.id;
    
    const plans = await WorkoutPlan.find({ userId })
      .sort({ generatedAt: -1 });
    
    res.status(200).json({ plans });
  } catch (error) {
    console.error('Error fetching user plans:', error);
    res.status(500).json({ message: 'Failed to fetch user plans' });
  }
};

// Helper functions

/**
 * Get user profile data from the database
 */
async function getUserProfile(userId) {
  // This would fetch from your user profile or questionnaire collection
  // For now, we'll use a simplified approach
  const user = await User.findById(userId);
  
  // Default values if not found
  return {
    height: user.height || 175,
    weight: user.weight || 70,
    age: user.age || 30,
    bodyFat: user.bodyFat || 15,
    gender: user.gender || 'male',
    goalType: user.goalType || 'recompose',
    equipment: user.equipment || ['bodyweight'],
    dietPreference: user.dietPreference || 'balanced',
    allergies: user.allergies || [],
    experienceLevel: user.experienceLevel || 'intermediate'
  };
}

/**
 * Get the next week number for a user's workout plan
 */
async function getNextWeekNumber(userId) {
  const latestPlan = await WorkoutPlan.findOne({ userId })
    .sort({ weekNumber: -1 });
  
  return latestPlan ? latestPlan.weekNumber + 1 : 1;
}

/**
 * Enhance workout plan with video URLs from our exercise database
 */
function enhanceWorkoutPlan(workoutPlan, exercises) {
  return workoutPlan.map(day => {
    const enhancedExercises = day.exercises.map(exercise => {
      // Find matching exercise in our database
      const matchingExercise = exercises.find(e => 
        e.name.toLowerCase() === exercise.name.toLowerCase()
      );
      
      if (matchingExercise) {
        return {
          ...exercise,
          videoUrl: matchingExercise.videoUrl,
          instructions: matchingExercise.instructions
        };
      }
      
      return exercise;
    });
    
    return {
      ...day,
      exercises: enhancedExercises
    };
  });
}

/**
 * Auto-regenerate workout plans (to be called by a cron job)
 */
exports.autoRegeneratePlans = async () => {
  try {
    // Find all plans that are about to expire
    const expiringPlans = await WorkoutPlan.find({
      expiresAt: { $lte: new Date(Date.now() + 24 * 60 * 60 * 1000) } // Expiring in the next 24 hours
    });
    
    console.log(`Auto-regenerating ${expiringPlans.length} workout plans`);
    
    for (const plan of expiringPlans) {
      try {
        const userId = plan.userId;
        const userProfile = await getUserProfile(userId);
        
        // Get exercises that match user's equipment and goals
        const exercises = await Exercise.find({
          goalType: userProfile.goalType,
          equipment: { $in: userProfile.equipment }
        });
        
        // Generate new plan
        const generatedPlan = await generatePersonalizedPlan(userProfile, exercises);
        const enhancedWorkoutPlan = enhanceWorkoutPlan(generatedPlan.workoutPlan, exercises);
        
        // Create new workout plan
        const newPlan = new WorkoutPlan({
          userId,
          goalType: userProfile.goalType,
          bmi: userProfile.weight / Math.pow(userProfile.height/100, 2),
          weekNumber: plan.weekNumber + 1,
          userMetrics: userProfile,
          workoutPlan: enhancedWorkoutPlan,
          nutritionPlan: generatedPlan.nutritionPlan,
          aiRecommendations: generatedPlan.aiRecommendations
        });
        
        await newPlan.save();
        console.log(`Auto-regenerated plan for user ${userId}`);
      } catch (error) {
        console.error(`Error auto-regenerating plan for user ${plan.userId}:`, error);
      }
    }
    
    return { success: true, count: expiringPlans.length };
  } catch (error) {
    console.error('Error in auto-regeneration process:', error);
    return { success: false, error: error.message };
  }
};