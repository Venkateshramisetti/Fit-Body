import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../../contexts/AuthContext';
import axios from 'axios';
import './GoalPage.css';

const BulkPage = () => {
  const { user } = useContext(AuthContext);
  const [workoutPlan, setWorkoutPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [completedExercises, setCompletedExercises] = useState([]);
  const [planType, setPlanType] = useState('standard'); // 'standard' or 'ai'
  const [savingPlan, setSavingPlan] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [expandedMap, setExpandedMap] = useState({});

  useEffect(() => {
    const fetchWorkoutPlan = async () => {
      try {
        setLoading(true);
        const response = await axios.get('/api/plans/current', {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        });
        
        if (response.data.plan && response.data.plan.goalType === 'bulk') {
          setWorkoutPlan(response.data.plan);
        } else {
          // If no plan exists or it's not for bulk, generate one
          const generateResponse = await axios.post('/api/plans/generate', 
            { userProfile: { goalType: 'bulk' } },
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

  const handleExerciseComplete = (exercise, isCompleted) => {
    const exerciseId = exercise._id || `${exercise.name}`;
    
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
    const exerciseId = exercise._id || `${exercise.name}`;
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
        goalType: 'bulk',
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
          { userProfile: { goalType: 'bulk' } },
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
        <p>Loading your bulk workout plan...</p>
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
    <div className="goal-page bulk-page">
      <div className="goal-header">
        <h1>Bulk Workout Plan</h1>
        <p className="goal-description">
          This plan focuses on building muscle mass through progressive overload and 
          compound exercises. Follow the workout schedule below for optimal results.
        </p>
        
        <div className="plan-type-selector">
          <button 
            className={`plan-type-button ${planType === 'standard' ? 'active' : ''}`}
            onClick={() => {
              if (planType !== 'standard') {
                setPlanType('standard');
                // Generate plan handled by useEffect
              }
            }}
          >
            Standard Plan
          </button>
          <button 
            className={`plan-type-button ${planType === 'ai' ? 'active' : ''}`}
            onClick={fetchAIRecommendedPlan}
          >
            AI Recommended Plan
          </button>
        </div>
        
        <div className="plan-actions">
          <button 
            className="generate-new-plan-button"
            onClick={generateNewPlan}
          >
            Generate New Plan
          </button>
          <button 
            className="save-workout-button"
            onClick={saveWorkoutPlan}
            disabled={savingPlan}
          >
            {savingPlan ? 'Saving...' : 'Save Workout'}
          </button>
          {saveSuccess && <span className="save-success">Workout saved successfully!</span>}
        </div>
      </div>
      {/* Split overview based on user workout days */}
      <section className="split-overview">
        <h2>Weekly Split</h2>
        <div className="split-grid">
          {workoutPlan.weeklyPlan.map((day, idx) => (
            <div key={idx} className="split-card">
              <div className="day-label">Day {idx + 1}</div>
              <div className="focus-label">{day.focus || 'Workout'}</div>
            </div>
          ))}
        </div>
      </section>

      {/* All days with daily workout plan list and expandable details */}
      <section className="weekly-plan">
        <h2>Daily Workouts</h2>
        {workoutPlan.weeklyPlan.map((day, dayIdx) => (
          <div key={dayIdx} className="day-block">
            <div className="day-block-header">
              <div className="day-block-title">Day {dayIdx + 1} — {day.focus || 'Workout'}</div>
            </div>
            {day.exercises.length === 0 ? (
              <div className="rest-day">
                <h3>Rest Day</h3>
                <p>Recover, hydrate, and sleep well.</p>
              </div>
            ) : (
              <div className="exercise-list">
                {day.exercises.map((ex, exIdx) => {
                  const key = `${dayIdx}-${exIdx}-${ex.name}`;
                  const expanded = !!expandedMap[key];
                  const targetMuscle = ex.targetMuscle || ex.muscleGroup || (Array.isArray(ex.muscles) ? ex.muscles.join(', ') : null);
                  const steps = Array.isArray(ex.steps) && ex.steps.length > 0
                    ? ex.steps
                    : (ex.instructions ? ex.instructions.split(/\.|\n/).map(s => s.trim()).filter(Boolean) : []);
                  const getYoutubeId = (url) => {
                    if (!url) return null;
                    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
                    const match = url.match(regExp);
                    return (match && match[2].length === 11) ? match[2] : null;
                  };
                  const videoId = getYoutubeId(ex.youtubeDemoLink || ex.videoUrl);
                  const toggle = () => setExpandedMap(prev => ({ ...prev, [key]: !expanded }));
                  const completed = isExerciseCompleted(ex);

                  return (
                    <div key={key} className="exercise-item">
                      <div className="exercise-header-row">
                        <div>
                          <div className={`exercise-name ${expanded ? 'expanded' : ''}`} onClick={toggle}>
                            {ex.name || ex.exerciseName}
                          </div>
                          <div className="exercise-summary">Sets: {ex.sets} • Reps: {ex.reps}</div>
                        </div>
                        <button className="toggle-details-btn" onClick={toggle}>
                          {expanded ? '▲ Hide Video & Steps' : '▼ Click for Video & Steps'}
                        </button>
                      </div>

                      <div className={`exercise-details ${expanded ? 'expanded' : ''}`}>
                        <div className="exercise-meta">
                          <div className="exercise-meta-item">Target muscles: {targetMuscle || '—'}</div>
                          {ex.weight && <div className="exercise-meta-item">Weight: {ex.weight}</div>}
                          {ex.duration && <div className="exercise-meta-item">Duration: {ex.duration}</div>}
                          {ex.rest && <div className="exercise-meta-item">Rest: {ex.rest}</div>}
                        </div>
                        {steps.length > 0 && (
                          <div className="exercise-steps">
                            <strong>Steps:</strong>
                            <ul>
                              {steps.map((s, i) => (<li key={i}>{s}</li>))}
                            </ul>
                          </div>
                        )}
                        {videoId ? (
                          <div className="exercise-video">
                            <iframe
                              width="100%"
                              height="200"
                              src={`https://www.youtube.com/embed/${videoId}`}
                              title={ex.name || ex.exerciseName}
                              frameBorder="0"
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                              allowFullScreen
                            ></iframe>
                          </div>
                        ) : (
                          <div className="media-placeholder">Image or GIF demo</div>
                        )}
                        <div style={{ marginTop: 10 }}>
                          <button
                            className="toggle-details-btn"
                            onClick={() => handleExerciseComplete(ex, !completed)}
                          >
                            {completed ? 'Unmark Completed' : 'Mark Completed'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </section>

      <div className="nutrition-section">
        <h2>Nutrition Recommendations</h2>
        <div className="nutrition-cards">
          <div className="nutrition-card">
            <h3>Calorie Surplus</h3>
            <p>Aim for 300-500 calories above your maintenance level.</p>
          </div>
          <div className="nutrition-card">
            <h3>Protein Intake</h3>
            <p>1.6-2.2g per kg of bodyweight daily.</p>
          </div>
          <div className="nutrition-card">
            <h3>Meal Timing</h3>
            <p>4-6 meals per day, including pre and post-workout nutrition.</p>
          </div>
        </div>
      </div>

      <div className="tips-section">
        <h2>Bulking Tips</h2>
        <ul className="tips-list">
          <li>Focus on compound movements (squats, deadlifts, bench press)</li>
          <li>Progressive overload - gradually increase weight or reps</li>
          <li>Prioritize recovery with 7-9 hours of sleep</li>
          <li>Stay consistent with your calorie surplus</li>
          <li>Track your progress with measurements and photos</li>
        </ul>
      </div>
    </div>
  );
};

export default BulkPage;