import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../contexts/AuthContext';
import { useLocation, useNavigate } from 'react-router-dom';
import { generateAIRecommendation, saveAIWorkoutPlan } from '../../services/aiRecommendationService';
import '../WorkoutPages/WorkoutPages.css';
import './GoalPage.css';

const AIRecommendationPage = () => {
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState(null);
  const [aiPlan, setAiPlan] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const { currentUser } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const { goalType } = location.state || { goalType: 'bulk' };

  useEffect(() => {
    const fetchUserProfile = async () => {
      try {
        setLoading(true);
        const response = await axios.get(`${process.env.REACT_APP_API_URL}/api/user-profile/${currentUser.uid}`);
        setUserProfile(response.data);
        setLoading(false);
      } catch (err) {
        console.error('Error fetching user profile:', err);
        setError('Failed to load your profile data. Please try again later.');
        setLoading(false);
      }
    };

    if (currentUser?.uid) {
      fetchUserProfile();
    }
  }, [currentUser]);

  const handleGeneratePlan = async () => {
    try {
      setGenerating(true);
      setError(null);
      
      // Use our service function to generate the plan
      const userData = {
        userId: currentUser.uid,
        goalType: goalType,
        height: userProfile.height,
        weight: userProfile.weight,
        bodyFat: userProfile.bodyFat,
        age: userProfile.age,
        equipment: userProfile.equipment || []
      };
      
      const plan = await generateAIRecommendation(userData);
      setAiPlan(plan);
      setGenerating(false);
    } catch (err) {
      console.error('Error generating Gemini AI workout plan:', err);
      setError('Failed to generate AI workout plan. Please try again later.');
      setGenerating(false);
    }
  };

  const handleSavePlan = async () => {
    try {
      setLoading(true);
      
      // Use our service function to save the plan
      await saveAIWorkoutPlan({
        userId: currentUser.uid,
        planId: aiPlan._id
      });
      
      setLoading(false);
      navigate(`/${goalType.toLowerCase()}`);
    } catch (err) {
      console.error('Error saving Gemini AI workout plan:', err);
      setError('Failed to save your workout plan. Please try again later.');
      setLoading(false);
    }
  };

  const getDayName = (dayNumber) => {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return days[dayNumber % 7];
  };

  if (loading && !aiPlan) return <div className="loading-container"><div className="loading-spinner"></div></div>;
  if (error && !aiPlan) return <div className="error-message">{error}</div>;
  if (!userProfile) return <div className="no-plan-message">No user profile found. Please complete the onboarding questionnaire.</div>;

  return (
    <div className="workout-page-container ai-recommendation-container">
      <h1 className="page-title">Google Gemini AI Recommended {goalType.charAt(0).toUpperCase() + goalType.slice(1)} Plan</h1>
      
      {!aiPlan ? (
        <div className="generate-plan-section">
          <p className="plan-description">
            Our AI will generate a personalized 7-day workout plan based on your profile data:
          </p>
          
          <div className="user-metrics">
            <p><strong>Height:</strong> {userProfile.height} cm</p>
            <p><strong>Weight:</strong> {userProfile.weight} kg</p>
            <p><strong>Body Fat:</strong> {userProfile.bodyFat}%</p>
            <p><strong>Age:</strong> {userProfile.age} years</p>
            <p><strong>Goal:</strong> {goalType.charAt(0).toUpperCase() + goalType.slice(1)}</p>
            {userProfile.equipment && userProfile.equipment.length > 0 && (
              <p><strong>Available Equipment:</strong> {userProfile.equipment.join(', ')}</p>
            )}
          </div>
          
          <button 
            className="generate-btn" 
            onClick={handleGeneratePlan}
            disabled={generating}
          >
            {generating ? 'Generating Plan...' : 'Generate Recommendation Plan'}
          </button>
          
          {error && <div className="error-message">{error}</div>}
        </div>
      ) : (
        <div className="ai-plan-container">
          {aiPlan.exercises.reduce((days, exercise) => {
            const day = exercise.day;
            if (!days[day]) days[day] = [];
            days[day].push(exercise);
            return days;
          }, []).map((exercises, dayIndex) => (
            <div key={dayIndex} className="day-container">
              <div className="day-header">
                <h2>Day {dayIndex + 1} - {getDayName(dayIndex)}</h2>
              </div>
              
              <div className="exercises-list">
                {exercises.map((exercise, exIndex) => (
                  <div key={exIndex} className="exercise-card">
                    <h3 className="exercise-name">{exercise.exerciseName}</h3>
                    <p className="exercise-instructions">{exercise.instructions}</p>
                    {exercise.youtubeDemoLink && (
                      <a 
                        href={exercise.youtubeDemoLink} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="video-link"
                      >
                        Watch Demo Video
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
          
          <button 
            className="save-plan-btn" 
            onClick={handleSavePlan}
            disabled={loading}
          >
            {loading ? 'Saving...' : 'Save This Workout Plan'}
          </button>
        </div>
      )}
    </div>
  );
};

export default AIRecommendationPage;