const cron = require('node-cron');
const mongoose = require('mongoose');
const User = require('../models/user');
const WorkoutPlan = require('../models/workoutPlan');
const { generateWorkoutPlan } = require('../utils/geminiAI');
const Exercise = require('../models/exercise');

// Function to regenerate AI workout plans weekly
const regenerateAIWorkoutPlans = async () => {
  console.log('Starting weekly AI workout plan regeneration...');
  
  try {
    // Find all users who have existing AI workout plans
    const users = await User.find({}).populate('profile');
    
    for (const user of users) {
      try {
        // Check if user has an existing AI workout plan
        const existingPlan = await WorkoutPlan.findOne({ 
          userId: user._id, 
          planType: 'ai-recommendation' 
        }).sort({ createdAt: -1 });
        
        if (!existingPlan) {
          console.log(`No existing AI plan for user ${user._id}, skipping...`);
          continue;
        }
        
        // Get user metrics from profile
        if (!user.profile) {
          console.log(`No profile for user ${user._id}, skipping...`);
          continue;
        }
        
        const { height, weight, age, bodyFat, equipment } = user.profile;
        const goalType = existingPlan.goalType;
        
        // Calculate BMI
        const heightInMeters = height / 100;
        const bmi = weight / (heightInMeters * heightInMeters);
        
        // Determine recommended difficulty based on BMI
        let recommendedDifficulty;
        if (bmi < 18.5) {
          recommendedDifficulty = 'beginner';
        } else if (bmi >= 18.5 && bmi < 25) {
          recommendedDifficulty = 'intermediate';
        } else {
          recommendedDifficulty = 'beginner';
        }
        
        // Get exercises that match the user's equipment and recommended difficulty
        const exercises = await Exercise.find({
          equipmentNeeded: { $in: equipment || ['bodyweight'] },
          difficulty: recommendedDifficulty
        });
        
        if (exercises.length === 0) {
          console.log(`No suitable exercises found for user ${user._id}, skipping...`);
          continue;
        }
        
        // Generate a new AI workout plan
        const workoutPlan = await generateWorkoutPlan({
          exercises,
          userMetrics: {
            height,
            weight,
            age,
            bodyFat,
            bmi,
            equipment: equipment || ['bodyweight']
          },
          goalType
        });
        
        // Create a new workout plan in the database
        const newPlan = new WorkoutPlan({
          userId: user._id,
          goalType,
          planType: 'ai-recommendation',
          weekNumber: existingPlan.weekNumber + 1,
          userMetrics: {
            height,
            weight,
            age,
            bodyFat,
            bmi,
            equipment: equipment || ['bodyweight']
          },
          exercises: workoutPlan.weeklyPlan
        });
        
        await newPlan.save();
        console.log(`Successfully regenerated AI workout plan for user ${user._id}`);
      } catch (userError) {
        console.error(`Error regenerating plan for user ${user._id}:`, userError);
        // Continue with next user
      }
    }
    
    console.log('Weekly AI workout plan regeneration completed');
  } catch (error) {
    console.error('Error in weekly AI workout plan regeneration:', error);
  }
};

// Schedule the cron job to run every Sunday at midnight
const scheduleCronJob = () => {
  // Run every Sunday at midnight (0 0 * * 0)
  cron.schedule('0 0 * * 0', regenerateAIWorkoutPlans);
  console.log('Scheduled weekly AI workout plan regeneration (Sundays at midnight)');
};

module.exports = {
  scheduleCronJob,
  regenerateAIWorkoutPlans // Export for testing purposes
};