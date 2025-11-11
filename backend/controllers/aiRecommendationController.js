const Exercise = require('../models/exercise');
const WorkoutPlan = require('../models/workoutPlan');
const User = require('../models/user');
const { generateWorkoutPlan } = require('../utils/geminiAI');

/**
 * Generate an AI workout recommendation plan based on user data
 */
exports.generateAIRecommendation = async (req, res) => {
  try {
    const userId = req.user.id;
    const { goalType } = req.body;

    // Get user data
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Get user metrics from the most recent onboarding data
    const userMetrics = {
      height: user.height,
      weight: user.weight,
      age: user.age,
      bodyFat: user.bodyFat,
      goal: goalType || user.goalType,
      equipment: user.availableEquipment || []
    };

    // Calculate BMI
    const heightInMeters = userMetrics.height / 100;
    const bmi = userMetrics.weight / (heightInMeters * heightInMeters);
    userMetrics.bmi = bmi;

    // Fetch all exercises
    let exercises = await Exercise.find({});

    // Filter exercises based on user data
    // 1. Filter by available equipment if specified
    if (userMetrics.equipment && userMetrics.equipment.length > 0) {
      exercises = exercises.filter(exercise => 
        userMetrics.equipment.includes(exercise.equipmentNeeded) || 
        exercise.equipmentNeeded === 'None'
      );
    }

    // 2. Filter by difficulty based on BMI
    let recommendedDifficulty = 'medium';
    if (bmi < 18.5) {
      recommendedDifficulty = 'easy';
    } else if (bmi >= 25) {
      recommendedDifficulty = 'hard';
    }

    // Ensure we have enough exercises of each difficulty level
    const easyExercises = exercises.filter(ex => ex.difficulty === 'easy');
    const mediumExercises = exercises.filter(ex => ex.difficulty === 'medium');
    const hardExercises = exercises.filter(ex => ex.difficulty === 'hard');

    // Prioritize exercises based on difficulty but include some variety
    let filteredExercises = [];
    
    if (recommendedDifficulty === 'easy') {
      filteredExercises = [
        ...easyExercises,
        ...mediumExercises.slice(0, Math.min(15, mediumExercises.length)),
        ...hardExercises.slice(0, Math.min(5, hardExercises.length))
      ];
    } else if (recommendedDifficulty === 'medium') {
      filteredExercises = [
        ...easyExercises.slice(0, Math.min(10, easyExercises.length)),
        ...mediumExercises,
        ...hardExercises.slice(0, Math.min(10, hardExercises.length))
      ];
    } else {
      filteredExercises = [
        ...easyExercises.slice(0, Math.min(5, easyExercises.length)),
        ...mediumExercises.slice(0, Math.min(15, mediumExercises.length)),
        ...hardExercises
      ];
    }

    // Ensure we have enough exercises (at least 35 for a week)
    if (filteredExercises.length < 35) {
      // Add more exercises if needed
      filteredExercises = exercises;
    }

    // Generate AI workout plan
    const aiPlan = await generateWorkoutPlan(userMetrics, filteredExercises);

    // Format the plan for storage
    const formattedExercises = [];
    
    // Process each day in the AI plan
    for (let i = 1; i <= 7; i++) {
      const dayKey = `day${i}`;
      
      if (aiPlan[dayKey] && Array.isArray(aiPlan[dayKey])) {
        // Process each exercise for this day
        for (const exercise of aiPlan[dayKey]) {
          // Find the full exercise details from our database
          const exerciseDetails = exercises.find(ex => ex.exerciseName === exercise.exerciseName);
          
          if (exerciseDetails) {
            formattedExercises.push({
              day: i,
              exerciseName: exercise.exerciseName,
              sets: exercise.sets || 3,
              reps: exercise.reps || 10,
              instructions: exerciseDetails.instructions,
              youtubeDemoLink: exerciseDetails.youtubeDemoLink
            });
          }
        }
      }
    }

    // Create a new workout plan
    const workoutPlan = new WorkoutPlan({
      userId,
      goalType: userMetrics.goal,
      planType: 'ai_recommended',
      weekNumber: 1,
      userMetrics: {
        height: userMetrics.height,
        weight: userMetrics.weight,
        age: userMetrics.age,
        bodyFat: userMetrics.bodyFat,
        bmi: userMetrics.bmi,
        equipment: userMetrics.equipment
      },
      exercises: formattedExercises,
      createdAt: new Date()
    });

    // Save the workout plan
    await workoutPlan.save();

    // Return the plan
    return res.status(200).json({
      success: true,
      message: 'AI workout plan generated successfully',
      plan: {
        id: workoutPlan._id,
        goalType: workoutPlan.goalType,
        planType: workoutPlan.planType,
        exercises: formattedExercises,
        createdAt: workoutPlan.createdAt
      }
    });
  } catch (error) {
    console.error('Error generating AI recommendation:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to generate AI workout plan',
      error: error.message
    });
  }
};

/**
 * Get the user's saved AI workout plan
 */
exports.getUserAIWorkoutPlan = async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Find the most recent AI workout plan for this user
    const workoutPlan = await WorkoutPlan.findOne({
      userId,
      planType: 'ai_recommended'
    }).sort({ createdAt: -1 });

    if (!workoutPlan) {
      return res.status(404).json({
        success: false,
        message: 'No AI workout plan found for this user'
      });
    }

    return res.status(200).json({
      success: true,
      plan: {
        id: workoutPlan._id,
        goalType: workoutPlan.goalType,
        planType: workoutPlan.planType,
        exercises: workoutPlan.exercises,
        createdAt: workoutPlan.createdAt
      }
    });
  } catch (error) {
    console.error('Error fetching AI workout plan:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch AI workout plan',
      error: error.message
    });
  }
};

/**
 * Save a generated AI workout plan
 */
exports.saveAIWorkoutPlan = async (req, res) => {
  try {
    const userId = req.user.id;
    const { planId } = req.body;

    // Find the workout plan
    const workoutPlan = await WorkoutPlan.findOne({
      _id: planId,
      userId
    });

    if (!workoutPlan) {
      return res.status(404).json({
        success: false,
        message: 'Workout plan not found'
      });
    }

    // The plan is already saved, so we just confirm
    return res.status(200).json({
      success: true,
      message: 'Workout plan saved successfully',
      planId: workoutPlan._id
    });
  } catch (error) {
    console.error('Error saving workout plan:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to save workout plan',
      error: error.message
    });
  }
};