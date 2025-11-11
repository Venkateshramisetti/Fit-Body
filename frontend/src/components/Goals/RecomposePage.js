import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../../contexts/AuthContext';
import ExerciseCard from '../Workout/ExerciseCard';
import axios from 'axios';
import './GoalPage.css';

const RecomposePage = () => {
  const { user } = useContext(AuthContext);
  const [workoutPlan, setWorkoutPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeDay, setActiveDay] = useState(0);
  const [completedExercises, setCompletedExercises] = useState([]);
  const [planType, setPlanType] = useState('standard'); // 'standard' or 'ai'
  const [savingPlan, setSavingPlan] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    const fetchWorkoutPlan = async () => {
      try {
        setLoading(true);
        const response = await axios.get('/api/plans/current', {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        });
        
        if (response.data.plan && response.data.plan.goalType === 'recompose') {
          setWorkoutPlan(response.data.plan);
        } else {
          // If no plan exists or it's not for recompose, generate one
          const generateResponse = await axios.post('/api/plans/generate', 
            { userProfile: { goalType: 'recompose' } },
            { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
          );
          setWorkoutPlan(generateResponse.data.plan);
        }
        
        // Load completed exercises from localStorage
        const savedCompletedExercises = localStorage.getItem('completedExercises');
        if (savedCompletedExercises) {
          setCompletedExercises(JSON.parse(savedCompletedExercises));
        }
      } catch (error) {
        console.error('Error fetching workout plan:', error);
      } finally {
        setLoading(false);
      }
    };

    if (user) {
      fetchWorkoutPlan();
    }
  }, [user]);

  const handleDayChange = (day) => {
    setActiveDay(day);
  };

  const handleExerciseComplete = (exercise, isCompleted) => {
    const exerciseId = exercise._id || `${exercise.name}-${activeDay}`;
    
    if (isCompleted) {
      // Add to completed exercises
      const updatedCompleted = [...completedExercises, exerciseId];
      setCompletedExercises(updatedCompleted);
      localStorage.setItem('completedExercises', JSON.stringify(updatedCompleted));
    } else {
      // Remove from completed exercises
      const updatedCompleted = completedExercises.filter(id => id !== exerciseId);
      setCompletedExercises(updatedCompleted);
      localStorage.setItem('completedExercises', JSON.stringify(updatedCompleted));
    }
  };

  const isExerciseCompleted = (exercise) => {
    const exerciseId = exercise._id || `${exercise.name}-${activeDay}`;
    return completedExercises.includes(exerciseId);
  };
  
  const fetchAIRecommendedPlan = async () => {
    try {
      setLoading(true);
      // Get user profile data for height, weight, and body fat percentage
      const userResponse = await axios.get('/api/user/profile', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      
      const userData = {
        userId: user._id,
        goalType: 'recompose',
        height: userResponse.data.profile.heightCm,
        weight: userResponse.data.profile.weightKg,
        bodyFat: userResponse.data.profile.bodyFat
      };
      
      // Fetch AI recommended exercises
      const response = await axios.post('/api/plans/ai-recommendation', 
        userData,
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      
      setWorkoutPlan(response.data.plan);
      setPlanType('ai');
      setCompletedExercises([]);
    } catch (error) {
      console.error('Error fetching AI recommended plan:', error);
    } finally {
      setLoading(false);
    }
  };
  
  const saveWorkoutPlan = async () => {
    try {
      setSavingPlan(true);
      await axios.post('/api/plans/save', 
        { plan: workoutPlan },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (error) {
      console.error('Error saving workout plan:', error);
    } finally {
      setSavingPlan(false);
    }
  };
  
  const generateNewPlan = async () => {
    try {
      setLoading(true);
      if (planType === 'standard') {
        const response = await axios.post('/api/plans/regenerate', 
          { userProfile: { goalType: 'recompose' } },
          { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
        );
        setWorkoutPlan(response.data.plan);
      } else {
        await fetchAIRecommendedPlan();
      }
      setCompletedExercises([]);
    } catch (error) {
      console.error('Error regenerating workout plan:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>Loading your recomposition workout plan...</p>
      </div>
    );
  }

  if (!workoutPlan) {
    return (
      <div className="error-container">
        <h2>Unable to load workout plan</h2>
        <p>Please try again later or contact support if the problem persists.</p>
      </div>
    );
  }

  return (
    <div className="goal-page recompose-page">
      <div className="goal-header">
        <h1>Body Recomposition Workout Plan</h1>
        <p className="goal-description">
          This plan focuses on simultaneously building muscle and losing fat through strategic 
          training and nutrition. Follow the workout schedule below for optimal results.
        </p>
      </div>
      
      <div className="plan-type-selector">
        <button 
          className={planType === 'standard' ? 'active' : ''} 
          onClick={() => setPlanType('standard')}
        >
          Standard Plan
        </button>
        <button 
          className={planType === 'ai' ? 'active' : ''} 
          onClick={fetchAIRecommendedPlan}
        >
          AI Recommended Plan
        </button>
      </div>
      
      <div className="action-buttons">
        <button onClick={generateNewPlan} className="generate-btn">
          Generate New Plan
        </button>
        <button 
          onClick={saveWorkoutPlan} 
          className="save-btn"
          disabled={savingPlan}
        >
          {savingPlan ? 'Saving...' : 'Save Workout'}
        </button>
        {saveSuccess && <span className="save-success">Workout saved successfully!</span>}
      </div>

      <div className="day-selector">
        {workoutPlan.weeklyPlan.map((day, index) => (
          <button
            key={index}
            className={`day-button ${activeDay === index ? 'active' : ''}`}
            onClick={() => handleDayChange(index)}
          >
            Day {index + 1}
          </button>
        ))}
      </div>

      <div className="active-day-plan">
        <h2>{workoutPlan.weeklyPlan[activeDay].focus}</h2>
        
        {workoutPlan.weeklyPlan[activeDay].exercises.length === 0 ? (
          <div className="rest-day">
            <h3>Rest Day</h3>
            <p>Take time to recover and let your muscles rebuild. Stay hydrated and get plenty of sleep.</p>
          </div>
        ) : (
          <div className="exercises-list">
            {workoutPlan.weeklyPlan[activeDay].exercises.map((exercise, index) => (
              <ExerciseCard
                key={index}
                exercise={exercise}
                onComplete={handleExerciseComplete}
                isCompleted={isExerciseCompleted(exercise)}
              />
            ))}
          </div>
        )}
      </div>

      <div className="nutrition-section">
        <h2>Nutrition Recommendations</h2>
        <div className="nutrition-cards">
          <div className="nutrition-card">
            <h3>Calorie Balance</h3>
            <p>Aim for maintenance calories or slight deficit (100-200 calories).</p>
          </div>
          <div className="nutrition-card">
            <h3>Protein Intake</h3>
            <p>2.0-2.4g per kg of bodyweight daily for optimal recomposition.</p>
          </div>
          <div className="nutrition-card">
            <h3>Nutrient Timing</h3>
            <p>Focus on protein and carbs around workouts, balanced meals throughout the day.</p>
          </div>
        </div>
      </div>

      <div className="tips-section">
        <h2>Recomposition Tips</h2>
        <ul className="tips-list">
          <li>Focus on progressive overload in strength training</li>
          <li>Include both resistance training and strategic cardio</li>
          <li>Prioritize recovery with 7-9 hours of sleep</li>
          <li>Be patient - recomposition is slower than dedicated bulk/cut cycles</li>
          <li>Track body measurements rather than just weight</li>
        </ul>
      </div>
    </div>
  );
};

export default RecomposePage;