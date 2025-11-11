const Exercise = require('../models/exercise');
const WorkoutPlan = require('../models/workoutPlan');
const User = require('../models/user');
const { GoogleGenerativeAI } = require('@google/generative-ai');

// Initialize Google Generative AI with API key
const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY);

// Helper function to calculate BMI
const calculateBMI = (height, weight) => {
  return weight / ((height / 100) ** 2);
};

// Generate AI workout plan
exports.generateAIWorkoutPlan = async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Get user profile data
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Extract user metrics
    const { height, weight, age, bodyFat } = user.metrics || {};
    const goalType = req.body.goalType || user.goal || 'bulk';
    const equipment = user.equipment || [];

    // Validate required data
    if (!height || !weight) {
      return res.status(400).json({ 
        success: false, 
        message: 'Missing required user metrics (height, weight)'
      });
    }

    // Calculate BMI
    const bmi = calculateBMI(height, weight);

    // Get all exercises from database
    const exercises = await Exercise.find({
      goalType: goalType
    });

    if (exercises.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'No exercises found for the selected goal'
      });
    }

    // Format exercises for the AI prompt
    const exerciseData = exercises.map(ex => ({
      exerciseName: ex.exerciseName,
      muscleGroup: ex.muscleGroup,
      difficulty: ex.difficulty,
      equipmentNeeded: ex.equipmentNeeded,
      instructions: ex.instructions,
      youtubeDemoLink: ex.youtubeDemoLink
    }));

    // Create prompt for Gemini AI
    const prompt = `
    You are a professional fitness coach. Based on the following user details:
    - Height: ${height} cm
    - Weight: ${weight} kg
    - BMI: ${bmi.toFixed(1)}
    ${age ? `- Age: ${age} years` : ''}
    ${bodyFat ? `- Body Fat: ${bodyFat}%` : ''}
    - Goal: ${goalType}
    ${equipment.length > 0 ? `- Available Equipment: ${equipment.join(', ')}` : '- No specific equipment available'}

    Select 4-6 exercises per day for 7 days from the provided database of exercises.
    The intensity should be appropriate for someone with BMI ${bmi.toFixed(1)}.
    
    Here are the available exercises:
    ${JSON.stringify(exerciseData)}

    Return output as a JSON structure with this exact format:
    {
      "workoutPlan": [
        {
          "day": 1,
          "exercises": [
            {
              "exerciseName": "Exercise Name",
              "instructions": "Exercise instructions",
              "youtubeDemoLink": "YouTube link"
            }
          ]
        }
      ]
    }

    Include exactly 7 days in the plan. Each day should have 4-6 exercises.
    Only include exercises from the provided database.
    `;

    // Generate content with Gemini
    const model = genAI.getGenerativeModel({ model: "gemini-pro" });
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    
    // Extract JSON from the response
    let workoutPlanData;
    try {
      // Find JSON in the response text (it might be wrapped in markdown code blocks)
      const jsonMatch = text.match(/```json\n([\s\S]*?)\n```/) || 
                        text.match(/```\n([\s\S]*?)\n```/) || 
                        text.match(/{[\s\S]*?}/);
      
      const jsonString = jsonMatch ? jsonMatch[0].replace(/```json\n|```\n|```/g, '') : text;
      workoutPlanData = JSON.parse(jsonString);
    } catch (error) {
      console.error('Error parsing AI response:', error);
      return res.status(500).json({ 
        success: false, 
        message: 'Failed to parse AI response', 
        error: error.message 
      });
    }

    // Create workout plan in database
    const newWorkoutPlan = new WorkoutPlan({
      userId,
      goalType,
      planType: 'ai_recommended',
      weekNumber: 1,
      userMetrics: {
        height,
        weight,
        age,
        bodyFat,
        bmi,
        equipment
      },
      exercises: []
    });

    // Format exercises for database
    if (workoutPlanData && workoutPlanData.workoutPlan) {
      workoutPlanData.workoutPlan.forEach(day => {
        day.exercises.forEach(exercise => {
          newWorkoutPlan.exercises.push({
            exerciseName: exercise.exerciseName,
            instructions: exercise.instructions,
            youtubeDemoLink: exercise.youtubeDemoLink,
            day: day.day
          });
        });
      });
    }

    // Save the workout plan
    await newWorkoutPlan.save();

    res.status(201).json({
      success: true,
      message: 'AI workout plan generated successfully',
      workoutPlan: newWorkoutPlan
    });
  } catch (error) {
    console.error('Error generating AI workout plan:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Server error', 
      error: error.message 
    });
  }
};

// Save workout plan
exports.saveWorkoutPlan = async (req, res) => {
  try {
    const { planId } = req.body;
    const userId = req.user.id;

    // Find the workout plan
    const workoutPlan = await WorkoutPlan.findById(planId);
    
    if (!workoutPlan) {
      return res.status(404).json({ success: false, message: 'Workout plan not found' });
    }

    // Verify ownership
    if (workoutPlan.userId.toString() !== userId) {
      return res.status(403).json({ success: false, message: 'Not authorized to save this plan' });
    }

    // Plan is already saved, just return it
    res.status(200).json({
      success: true,
      message: 'Workout plan saved',
      workoutPlan
    });
  } catch (error) {
    console.error('Error saving workout plan:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// Get user's AI workout plans
exports.getUserAIWorkoutPlans = async (req, res) => {
  try {
    const userId = req.user.id;
    
    const workoutPlans = await WorkoutPlan.find({
      userId,
      planType: 'ai_recommended'
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: workoutPlans.length,
      workoutPlans
    });
  } catch (error) {
    console.error('Error fetching user workout plans:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};