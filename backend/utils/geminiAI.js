const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

// Initialize the Google Generative AI with API key
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

/**
 * Generate an AI workout plan based on user data and available exercises
 * @param {Object} userData - User's fitness data (height, weight, age, bodyFat, goal)
 * @param {Array} exercises - Array of exercise objects filtered based on user preferences
 * @returns {Object} - Structured weekly workout plan
 */
async function generateWorkoutPlan(userData, exercises) {
  try {
    // Calculate BMI
    const heightInMeters = userData.height / 100;
    const bmi = userData.weight / (heightInMeters * heightInMeters);
    
    // Determine difficulty based on BMI
    let recommendedDifficulty = 'medium';
    if (bmi < 18.5) {
      recommendedDifficulty = 'easy';
    } else if (bmi >= 25) {
      recommendedDifficulty = 'hard';
    }

    // Create a list of exercise names to send to Gemini
    const exerciseList = exercises.map(ex => ({
      name: ex.exerciseName,
      targetMuscle: ex.targetMuscle,
      difficulty: ex.difficulty,
      equipment: ex.equipmentNeeded
    }));

    // Create prompt for Gemini
    const prompt = `
    You are a fitness expert. Based on user data:
    Height: ${userData.height} cm
    Weight: ${userData.weight} kg
    Age: ${userData.age}
    Body Fat: ${userData.bodyFat}%
    Goal: ${userData.goal}
    BMI: ${bmi.toFixed(2)} (Recommended difficulty: ${recommendedDifficulty})

    Select 5-6 exercises per day for 7 days from this provided exercise list:
    ${JSON.stringify(exerciseList)}

    Return a structured weekly plan in JSON format with the following structure:
    {
      "day1": [
        { "exerciseName": "Exercise Name", "sets": number, "reps": number },
        ...
      ],
      "day2": [...],
      ...
      "day7": [...]
    }

    Ensure the plan is appropriate for the user's goal (${userData.goal}), takes into account their BMI and fitness level, and provides a balanced workout across the week targeting different muscle groups.
    `;

    // Get the generative model
    const model = genAI.getGenerativeModel({ model: "gemini-pro" });

    // Generate content
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    // Extract JSON from the response
    const jsonMatch = text.match(/```json\n([\s\S]*?)\n```/) || text.match(/\{[\s\S]*\}/);
    
    if (jsonMatch) {
      const jsonString = jsonMatch[1] || jsonMatch[0];
      return JSON.parse(jsonString);
    }
    
    // If no JSON format is detected, try to parse the entire response
    try {
      return JSON.parse(text);
    } catch (error) {
      throw new Error('Failed to parse AI response into valid JSON');
    }
  } catch (error) {
    console.error('Error generating workout plan with Gemini:', error);
    throw error;
  }
}

module.exports = { generateWorkoutPlan };