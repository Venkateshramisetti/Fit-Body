const axios = require('axios');
require('dotenv').config();

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent';

/**
 * Generate personalized workout and nutrition plan using Google Gemini API
 * @param {Object} userProfile - User profile data including metrics and preferences
 * @param {Array} exercises - Available exercises filtered by user's equipment and goals
 * @returns {Object} Generated workout and nutrition plan
 */
async function generatePersonalizedPlan(userProfile, exercises) {
  try {
    // Format user data for the prompt
    const prompt = createPrompt(userProfile, exercises);
    
    // Call Gemini API
    const response = await axios.post(
      `${GEMINI_API_URL}?key=${GEMINI_API_KEY}`,
      {
        contents: [
          {
            role: "user",
            parts: [{ text: prompt }]
          }
        ]
      }
    );

    // Parse and structure the response
    const aiResponse = response.data.candidates[0].content.parts[0].text;
    return parseAIResponse(aiResponse, userProfile);
  } catch (error) {
    console.error('Error generating plan with Gemini API:', error);
    throw new Error('Failed to generate personalized plan');
  }
}

/**
 * Create a detailed prompt for the AI based on user profile and available exercises
 */
function createPrompt(userProfile, exercises) {
  const { 
    height, weight, age, bodyFat, gender, 
    goalType, equipment, dietPreference, allergies,
    experienceLevel
  } = userProfile;
  
  // Calculate BMI
  const bmi = weight / Math.pow(height/100, 2);
  
  // Format equipment list
  const equipmentList = equipment.join(', ');
  
  // Format allergies
  const allergyList = allergies.length > 0 ? allergies.join(', ') : 'none';

  return `Generate a personalized 7-day workout and nutrition plan with the following details:

User Profile:
- Age: ${age}
- Gender: ${gender}
- Height: ${height}cm
- Weight: ${weight}kg
- Body Fat: ${bodyFat}%
- BMI: ${bmi.toFixed(1)}
- Fitness Goal: ${goalType}
- Experience Level: ${experienceLevel}
- Available Equipment: ${equipmentList}
- Diet Preference: ${dietPreference}
- Allergies: ${allergyList}

Instructions:
1. Create a 7-day workout plan (Monday-Sunday) with specific exercises from this list: ${exercises.map(e => e.name).join(', ')}
2. For each exercise, specify sets, reps, and rest time
3. Include a nutrition plan with daily calorie target and macronutrient breakdown (protein, carbs, fats)
4. Provide 3-5 specific recommendations based on the user's profile
5. Format the response in a structured way that can be easily parsed

The workout plan should be appropriate for the user's BMI, experience level, and fitness goal.`;
}

/**
 * Parse the AI response into a structured format
 */
function parseAIResponse(aiResponse, userProfile) {
  // This is a simplified parser - in production, you would use more robust parsing
  try {
    // Extract workout plan
    const workoutPlan = [];
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    
    days.forEach(day => {
      const dayRegex = new RegExp(`${day}[\\s\\S]*?(?=${days.find(d => d > day) || '$'})`, 'i');
      const dayMatch = aiResponse.match(dayRegex);
      
      if (dayMatch) {
        const dayPlan = dayMatch[0];
        const exercises = [];
        
        // Extract exercises (simplified)
        const exerciseMatches = dayPlan.matchAll(/([A-Za-z\s-]+):\s*(\d+)\s*sets\s*[xX]\s*(\d+)(?:-\d+)?\s*reps/g);
        
        for (const match of exerciseMatches) {
          exercises.push({
            name: match[1].trim(),
            sets: parseInt(match[2]),
            reps: parseInt(match[3]),
            rest: '60-90 seconds', // Default rest time
            videoUrl: '', // Will be populated from the exercise database
            instructions: ''
          });
        }
        
        workoutPlan.push({
          day,
          exercises
        });
      }
    });
    
    // Extract nutrition plan (simplified)
    const caloriesMatch = aiResponse.match(/(\d{1,4})\s*(?:to\s*\d{1,4})?\s*calories/i);
    const proteinMatch = aiResponse.match(/Protein:\s*(\d{1,3})\s*(?:to\s*\d{1,3})?\s*g/i);
    const carbsMatch = aiResponse.match(/Carb(?:ohydrate)?s:\s*(\d{1,3})\s*(?:to\s*\d{1,3})?\s*g/i);
    const fatsMatch = aiResponse.match(/Fats?:\s*(\d{1,3})\s*(?:to\s*\d{1,3})?\s*g/i);
    
    const nutritionPlan = {
      calories: caloriesMatch ? parseInt(caloriesMatch[1]) : calculateCalories(userProfile),
      protein: proteinMatch ? parseInt(proteinMatch[1]) : Math.round(userProfile.weight * 1.8),
      carbs: carbsMatch ? parseInt(carbsMatch[1]) : calculateCarbs(userProfile),
      fats: fatsMatch ? parseInt(fatsMatch[1]) : calculateFats(userProfile),
      meals: [] // Would extract meal suggestions in a more robust implementation
    };
    
    return {
      workoutPlan,
      nutritionPlan,
      aiRecommendations: aiResponse,
      bmi: userProfile.weight / Math.pow(userProfile.height/100, 2)
    };
  } catch (error) {
    console.error('Error parsing AI response:', error);
    // Fallback to a basic structure if parsing fails
    return createFallbackPlan(userProfile);
  }
}

// Helper functions for nutrition calculations
function calculateCalories(userProfile) {
  const { weight, height, age, gender, goalType } = userProfile;
  
  // Basic BMR calculation (Mifflin-St Jeor)
  let bmr;
  if (gender.toLowerCase() === 'male') {
    bmr = 10 * weight + 6.25 * height - 5 * age + 5;
  } else {
    bmr = 10 * weight + 6.25 * height - 5 * age - 161;
  }
  
  // Adjust for activity level and goal
  let calories = bmr * 1.4; // Assuming moderate activity
  
  if (goalType === 'bulk') {
    calories += 500;
  } else if (goalType === 'cut') {
    calories -= 500;
  }
  
  return Math.round(calories);
}

function calculateCarbs(userProfile) {
  const { weight, goalType } = userProfile;
  
  // Carb calculations based on goal
  if (goalType === 'bulk') {
    return Math.round(weight * 5);
  } else if (goalType === 'cut') {
    return Math.round(weight * 3);
  } else { // recompose
    return Math.round(weight * 4);
  }
}

function calculateFats(userProfile) {
  const { weight, goalType } = userProfile;
  
  // Fat calculations based on goal
  if (goalType === 'bulk') {
    return Math.round(weight * 1);
  } else if (goalType === 'cut') {
    return Math.round(weight * 0.8);
  } else { // recompose
    return Math.round(weight * 0.9);
  }
}

function createFallbackPlan(userProfile) {
  // Create a basic fallback plan if AI parsing fails
  const workoutPlan = [];
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  
  days.forEach(day => {
    workoutPlan.push({
      day,
      exercises: [
        {
          name: 'Push-up',
          sets: 3,
          reps: 12,
          rest: '60 seconds',
          videoUrl: '',
          instructions: 'Keep your core tight and body straight'
        },
        {
          name: 'Squat',
          sets: 3,
          reps: 15,
          rest: '60 seconds',
          videoUrl: '',
          instructions: 'Keep your back straight and knees behind toes'
        }
      ]
    });
  });
  
  return {
    workoutPlan,
    nutritionPlan: {
      calories: calculateCalories(userProfile),
      protein: Math.round(userProfile.weight * 1.8),
      carbs: calculateCarbs(userProfile),
      fats: calculateFats(userProfile),
      meals: []
    },
    aiRecommendations: 'Follow a balanced diet and stay consistent with your workouts.',
    bmi: userProfile.weight / Math.pow(userProfile.height/100, 2)
  };
}

module.exports = {
  generatePersonalizedPlan
};