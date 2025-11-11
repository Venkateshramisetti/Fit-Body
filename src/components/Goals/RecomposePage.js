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
          // If no plan exists or it's not for recomposition, generate one
          const generateResponse = await axios.post('/api/plans/generate', 
            { userProfile: { goalType: 'recompose' } },
            { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
          );
          setWorkoutPlan(generateResponse.data.plan);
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

  const handleExerciseComplete = (exercise, isCompleted) => {
    if (isCompleted) {
      setCompletedExercises([...completedExercises, exercise.name]);
    } else {
      setCompletedExercises(completedExercises.filter(name => name !== exercise.name));
    }
  };

  const regeneratePlan = async () => {
    try {
      setLoading(true);
      const response = await axios.post('/api/plans/regenerate', 
        { userProfile: { goalType: 'recompose' } },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      setWorkoutPlan(response.data.plan);
      setCompletedExercises([]);
    } catch (error) {
      console.error('Error regenerating workout plan:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="loading">Loading your personalized recomposition workout plan...</div>;
  }

  if (!workoutPlan) {
    return (
      <div className="no-plan">
        <h2>No Workout Plan Found</h2>
        <p>We couldn't find a workout plan for your recomposition goal.</p>
        <button className="generate-btn" onClick={regeneratePlan}>Generate Plan</button>
      </div>
    );
  }

  return (
    <div className="goal-page">
      <div className="goal-header">
        <h1>Body Recomposition Plan</h1>
        <p className="goal-description">
          This personalized plan is designed to help you build muscle and lose fat simultaneously.
        </p>
      </div>

      <div className="plan-details">
        <div className="day-selector">
          {workoutPlan.workoutPlan.map((day, index) => (
            <button 
              key={index}
              className={`day-btn ${activeDay === index ? 'active' : ''}`}
              onClick={() => setActiveDay(index)}
            >
              {day.day}
            </button>
          ))}
        </div>

        <div className="workout-content">
          <div className="exercises-section">
            <h2>{workoutPlan.workoutPlan[activeDay].day} Workout</h2>
            
            {workoutPlan.workoutPlan[activeDay].exercises.map((exercise, index) => (
              <ExerciseCard 
                key={index} 
                exercise={exercise} 
                onComplete={handleExerciseComplete}
              />
            ))}
          </div>

          <div className="nutrition-section">
            <h2>Nutrition Plan</h2>
            <div className="nutrition-card">
              <div className="macro-details">
                <div className="macro">
                  <h3>Calories</h3>
                  <p>{workoutPlan.nutritionPlan.calories} kcal</p>
                </div>
                <div className="macro">
                  <h3>Protein</h3>
                  <p>{workoutPlan.nutritionPlan.protein}g</p>
                </div>
                <div className="macro">
                  <h3>Carbs</h3>
                  <p>{workoutPlan.nutritionPlan.carbs}g</p>
                </div>
                <div className="macro">
                  <h3>Fats</h3>
                  <p>{workoutPlan.nutritionPlan.fats}g</p>
                </div>
              </div>
              
              {workoutPlan.nutritionPlan.meals && workoutPlan.nutritionPlan.meals.length > 0 && (
                <div className="meals">
                  <h3>Suggested Meals</h3>
                  <ul>
                    {workoutPlan.nutritionPlan.meals.map((meal, index) => (
                      <li key={index}>
                        <strong>{meal.name}</strong> - {meal.description} ({meal.calories} kcal)
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* AI recommendations removed */}

        <div className="actions">
          <button className="regenerate-btn" onClick={regeneratePlan}>
            Regenerate Plan
          </button>
        </div>
      </div>
    </div>
  );
};

export default RecomposePage;