import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { getWorkoutPlans } from '../../services/workoutService';
import './GoalSpecificWorkouts.css';

const GoalSpecificWorkouts = () => {
  const { currentUser } = useAuth();
  const [workoutPlans, setWorkoutPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeGoal, setActiveGoal] = useState('');

  useEffect(() => {
    const fetchWorkoutPlans = async () => {
      try {
        setLoading(true);
        const plans = await getWorkoutPlans();
        setWorkoutPlans(plans);
        
        // Set active goal based on user preferences or default to first plan
        if (currentUser?.profile?.fitnessGoal) {
          setActiveGoal(currentUser.profile.fitnessGoal.toLowerCase());
        } else if (plans.length > 0) {
          setActiveGoal(plans[0].goal.toLowerCase());
        }
        
        setLoading(false);
      } catch (err) {
        console.error('Error fetching workout plans:', err);
        setError('Failed to load workout plans. Please try again later.');
        setLoading(false);
      }
    };

    fetchWorkoutPlans();
  }, [currentUser]);

  const filterPlansByGoal = (goal) => {
    return workoutPlans.filter(plan => 
      plan.goal.toLowerCase() === goal.toLowerCase()
    );
  };

  const renderWorkoutCard = (workout, index) => {
    return (
      <div className="workout-card" key={workout._id || index}>
        <div className="workout-day">Day {index + 1}</div>
        <h3 className="workout-title">{workout.name}</h3>
        <div className="workout-focus">
          <span className="focus-label">Focus:</span> {workout.focus}
        </div>
        <div className="workout-duration">
          <span className="duration-label">Duration:</span> {workout.duration} minutes
        </div>
        <div className="exercise-list">
          <h4>Exercises:</h4>
          <ul>
            {workout.exercises.map((exercise, idx) => (
              <li key={idx} className="exercise-item">
                <div className="exercise-name">{exercise.name}</div>
                <div className="exercise-details">
                  {exercise.sets} sets × {exercise.reps} reps
                  {exercise.weight && ` • ${exercise.weight}`}
                </div>
                {exercise.notes && <div className="exercise-notes">{exercise.notes}</div>}
              </li>
            ))}
          </ul>
        </div>
        {workout.notes && (
          <div className="workout-notes">
            <h4>Notes:</h4>
            <p>{workout.notes}</p>
          </div>
        )}
      </div>
    );
  };

  const renderGoalSection = (goal) => {
    const goalPlans = filterPlansByGoal(goal);
    
    if (goalPlans.length === 0) {
      return (
        <div className="no-plans-message">
          No workout plans available for {goal}. Generate a new plan from your dashboard.
        </div>
      );
    }

    // Use the most recent plan
    const latestPlan = goalPlans[0];
    
    return (
      <div className="goal-workouts">
        <div className="plan-header">
          <h3>{latestPlan.name || `${goal.charAt(0).toUpperCase() + goal.slice(1)} Plan`}</h3>
          <div className="plan-meta">
            <span>Created: {new Date(latestPlan.createdAt).toLocaleDateString()}</span>
            <span>Duration: {latestPlan.workouts.length} days</span>
          </div>
        </div>
        <div className="workouts-container">
          {latestPlan.workouts.map((workout, index) => renderWorkoutCard(workout, index))}
        </div>
      </div>
    );
  };

  if (loading) {
    return <div className="loading-spinner">Loading workout plans...</div>;
  }

  if (error) {
    return <div className="error-message">{error}</div>;
  }

  return (
    <div className="goal-specific-workouts">
      <div className="goal-tabs">
        <button 
          className={`goal-tab ${activeGoal === 'bulk' ? 'active' : ''}`}
          onClick={() => setActiveGoal('bulk')}
        >
          Bulk
        </button>
        <button 
          className={`goal-tab ${activeGoal === 'cut' ? 'active' : ''}`}
          onClick={() => setActiveGoal('cut')}
        >
          Cut
        </button>
        <button 
          className={`goal-tab ${activeGoal === 'recompose' ? 'active' : ''}`}
          onClick={() => setActiveGoal('recompose')}
        >
          Recompose
        </button>
      </div>
      
      <div className="goal-content">
        {activeGoal === 'bulk' && renderGoalSection('bulk')}
        {activeGoal === 'cut' && renderGoalSection('cut')}
        {activeGoal === 'recompose' && renderGoalSection('recompose')}
      </div>
    </div>
  );
};

export default GoalSpecificWorkouts;