import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './AIWorkoutRecommendations.css';
import { saveWorkoutPlan, getWorkoutPlan } from '../../services/workoutPlanService';

const AIWorkoutRecommendations = ({ userMetrics, goalType }) => {
  const [recommendations, setRecommendations] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');

  const generateRecommendations = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // In a production environment, this would be an API call to your backend
      // which would then call the Google Gemini API
      
      // For demonstration purposes, we'll simulate the API response
      // In a real implementation, you would make a call like:
      /*
      const response = await axios.post('/api/ai-recommendations', {
        userMetrics,
        goalType
      });
      setRecommendations(response.data);
      */
      
      // Simulate API delay
      setTimeout(() => {
        const simulatedResponse = generateSimulatedResponse(userMetrics, goalType);
        setRecommendations(simulatedResponse);
        setLoading(false);
      }, 2000);
    } catch (error) {
      console.error('Error generating AI recommendations:', error);
      setError('Failed to generate recommendations. Please try again later.');
      setLoading(false);
    }
  };

  // Function to generate simulated response (in production, this would come from Gemini API)
  const generateSimulatedResponse = (metrics, goal) => {
    const { height, weight, age, bodyFat, bmi } = metrics;
    
    // Calculate calorie needs based on metrics and goal
    const bmr = 10 * weight + 6.25 * height - 5 * age + (metrics.gender === 'male' ? 5 : -161);
    let calorieGoal;
    
    if (goal === 'bulk') {
      calorieGoal = Math.round(bmr * 1.5);
    } else if (goal === 'cut') {
      calorieGoal = Math.round(bmr * 0.85);
    } else { // recomposition
      calorieGoal = Math.round(bmr * 1.1);
    }
    
    // Determine exercise intensity based on BMI
    let intensity;
    if (bmi < 18.5) {
      intensity = 'low to moderate';
    } else if (bmi >= 18.5 && bmi < 25) {
      intensity = 'moderate to high';
    } else if (bmi >= 25 && bmi < 30) {
      intensity = 'moderate';
    } else {
      intensity = 'low to moderate';
    }
    
    // Generate workout recommendations based on goal
    let workoutRecommendations;
    if (goal === 'bulk') {
      workoutRecommendations = [
        "Focus on compound exercises with progressive overload",
        "Train each muscle group 2x per week with 48-72 hours recovery",
        "Aim for 4-5 sets of 6-12 reps for main lifts",
        "Include isolation exercises to target specific muscle groups",
        `Workout at ${intensity} intensity with proper form`
      ];
    } else if (goal === 'cut') {
      workoutRecommendations = [
        "Incorporate HIIT workouts 2-3x per week",
        "Maintain strength with compound exercises",
        "Add circuit training to maximize calorie burn",
        "Include steady-state cardio 2-3x per week",
        `Workout at ${intensity} intensity with minimal rest between sets`
      ];
    } else { // recomposition
      workoutRecommendations = [
        "Balance strength training with moderate cardio",
        "Focus on full-body workouts 3-4x per week",
        "Incorporate supersets to increase workout efficiency",
        "Gradually increase weights while maintaining form",
        `Workout at ${intensity} intensity with strategic rest periods`
      ];
    }
    
    // Generate nutrition recommendations
    const proteinGoal = Math.round(weight * 1.8); // g per day
    const fatGoal = Math.round(weight * 0.8); // g per day
    let carbGoal;
    
    if (goal === 'bulk') {
      carbGoal = Math.round((calorieGoal - (proteinGoal * 4 + fatGoal * 9)) / 4);
    } else if (goal === 'cut') {
      carbGoal = Math.round((calorieGoal - (proteinGoal * 4 + fatGoal * 9)) / 4);
    } else { // recomposition
      carbGoal = Math.round((calorieGoal - (proteinGoal * 4 + fatGoal * 9)) / 4);
    }
    
    // Ensure carbGoal is not negative
    carbGoal = Math.max(carbGoal, 50);
    
    const nutritionRecommendations = {
      calorieGoal,
      macros: {
        protein: `${proteinGoal}g (${Math.round(proteinGoal * 4)} calories)`,
        carbs: `${carbGoal}g (${Math.round(carbGoal * 4)} calories)`,
        fat: `${fatGoal}g (${Math.round(fatGoal * 9)} calories)`
      },
      mealTiming: goal === 'bulk' ? "5-6 meals per day" : goal === 'cut' ? "3-4 meals per day with intermittent fasting" : "4-5 balanced meals per day",
      hydration: `${Math.round(weight * 0.03 * 1000)}ml of water daily`
    };
    
    return {
      workoutRecommendations,
      nutritionRecommendations,
      generatedBy: "AI Fitness Coach (Simulated Gemini API)"
    };
  };

  // Save AI recommendations to database
  const saveRecommendations = async () => {
    try {
      setIsSaving(true);
      setSaveMessage('Saving recommendations...');
      
      // Get current workout plan
      const currentPlan = await getWorkoutPlan(goalType).catch(() => null);
      
      const planData = {
        goalType,
        userMetrics,
        workoutPlan: currentPlan?.workoutPlan || {},
        aiRecommendations: recommendations
      };
      
      await saveWorkoutPlan(planData);
      setSaveMessage('Recommendations saved!');
      
      // Clear message after 3 seconds
      setTimeout(() => {
        setSaveMessage('');
      }, 3000);
    } catch (error) {
      console.error('Error saving recommendations:', error);
      setSaveMessage('Error saving. Try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="ai-recommendations-container">
      <div className="ai-recommendations-header">
        <h2>AI-Powered Fitness Recommendations</h2>
        <p>Get personalized workout and nutrition advice based on your metrics and goals</p>
      </div>
      
      {!recommendations && !loading && (
        <div className="generate-section">
          <p>Our AI can analyze your body metrics and fitness goals to provide tailored recommendations.</p>
          <button 
            className="generate-button"
            onClick={generateRecommendations}
            disabled={loading}
          >
            Generate AI Recommendations
          </button>
        </div>
      )}
      
      {loading && (
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Generating your personalized recommendations...</p>
        </div>
      )}
      
      {error && (
        <div className="error-message">
          <p>{error}</p>
          <button 
            className="retry-button"
            onClick={generateRecommendations}
          >
            Try Again
          </button>
        </div>
      )}
      
      {recommendations && (
        <div className="recommendations-content">
          <div className="recommendations-source">
            <p>Powered by: {recommendations.generatedBy}</p>
          </div>
          
          <div className="workout-recommendations">
            <h3>Workout Recommendations</h3>
            <ul>
              {recommendations.workoutRecommendations.map((rec, index) => (
                <li key={index}>{rec}</li>
              ))}
            </ul>
          </div>
          
          <div className="nutrition-recommendations">
            <h3>Nutrition Plan</h3>
            <div className="nutrition-card">
              <div className="nutrition-item">
                <span className="nutrition-label">Daily Calories</span>
                <span className="nutrition-value">{recommendations.nutritionRecommendations.calorieGoal} calories</span>
              </div>
              
              <div className="macros-grid">
                <div className="macro-item">
                  <span className="macro-label">Protein</span>
                  <span className="macro-value">{recommendations.nutritionRecommendations.macros.protein}</span>
                </div>
                <div className="macro-item">
                  <span className="macro-label">Carbs</span>
                  <span className="macro-value">{recommendations.nutritionRecommendations.macros.carbs}</span>
                </div>
                <div className="macro-item">
                  <span className="macro-label">Fat</span>
                  <span className="macro-value">{recommendations.nutritionRecommendations.macros.fat}</span>
                </div>
              </div>
              
              <div className="nutrition-item">
                <span className="nutrition-label">Meal Timing</span>
                <span className="nutrition-value">{recommendations.nutritionRecommendations.mealTiming}</span>
              </div>
              
              <div className="nutrition-item">
                <span className="nutrition-label">Hydration</span>
                <span className="nutrition-value">{recommendations.nutritionRecommendations.hydration}</span>
              </div>
            </div>
          </div>
          
          <div className="recommendations-actions">
            <button 
              className="reset-button"
              onClick={() => setRecommendations(null)}
            >
              Generate New Recommendations
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AIWorkoutRecommendations;