import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../../contexts/AuthContext';
// Using inline expandable items; ExerciseCard no longer needed
import axios from 'axios';
import './GoalPage.css';

// Helper: convert instruction string to array of readable steps
const toStepsArray = (text) => {
  if (!text) return [];
  // Split into sentences, trim, and remove empties
  return String(text)
    .split(/[\.!?]\s+/)
    .map(s => s.trim())
    .filter(Boolean);
};

// Transform production plan (dailyWorkoutPlan) to CutPage's weeklyPlan shape
const transformProductionPlan = (productionDoc, exerciseIndex) => {
  if (!productionDoc || !Array.isArray(productionDoc.dailyWorkoutPlan)) {
    return { weeklyPlan: [] };
  }
  const weeklyPlan = productionDoc.dailyWorkoutPlan.map(day => {
    const focus = Array.isArray(day.muscleAreas) && day.muscleAreas.length
      ? day.muscleAreas.join(', ')
      : 'General';

    const exercises = (day.exercises || []).map(ex => {
      const match = exerciseIndex[(ex.name || '').trim().toLowerCase()];
      const steps = match?.steps && match.steps.length > 0
        ? match.steps
        : toStepsArray(match?.instructions);
      return {
        name: ex.name,
        sets: ex.sets,
        reps: ex.reps,
        instructions: steps || [],
        youtubeDemoLink: match?.youtubeDemoLink || '',
        imageUrl: match?.imageUrl || ''
      };
    });

    return { focus, exercises };
  });
  return { weeklyPlan };
};

const CutPage = () => {
  const { user } = useContext(AuthContext);
  const [workoutPlan, setWorkoutPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  // Render all days with expandable workouts, no activeDay
  const [completedExercises, setCompletedExercises] = useState([]);
  const [expandedMap, setExpandedMap] = useState({});
  const [planType, setPlanType] = useState('standard'); // 'standard' or 'ai'
  const [savingPlan, setSavingPlan] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    const fetchWorkoutPlan = async () => {
      try {
        setLoading(true);
        const headers = { Authorization: `Bearer ${localStorage.getItem('token')}` };

        // Fetch exercise catalog to enrich plan items
        const exRes = await axios.get('/api/exercises');
        const exerciseList = exRes.data?.data || [];
        const exerciseIndex = {};
        exerciseList.forEach(e => {
          if (e.exerciseName) {
            exerciseIndex[e.exerciseName.trim().toLowerCase()] = e;
          }
        });

        // Try to get existing production plan
        let planDoc;
        try {
          const response = await axios.get('/api/production/plan', { headers });
          planDoc = response.data?.data;
        } catch (err) {
          // Ignore and fall back to generation
          planDoc = null;
        }

        if (!planDoc || !Array.isArray(planDoc.dailyWorkoutPlan) || planDoc.dailyWorkoutPlan.length === 0) {
          // Generate based on saved onboarding answers
          const genRes = await axios.post('/api/production/generate', {}, { headers });
          planDoc = genRes.data?.data;
        }

        const transformed = transformProductionPlan(planDoc, exerciseIndex);
        setWorkoutPlan(transformed);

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

  // Removed day change; we show all days with details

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
        goalType: 'cut',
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
        const headers = { Authorization: `Bearer ${localStorage.getItem('token')}` };
        const response = await axios.post('/api/production/generate', {}, { headers });
        // Fetch exercises to enrich
        const exRes = await axios.get('/api/exercises');
        const exerciseList = exRes.data?.data || [];
        const exerciseIndex = {};
        exerciseList.forEach(e => {
          if (e.exerciseName) {
            exerciseIndex[e.exerciseName.trim().toLowerCase()] = e;
          }
        });
        const transformed = transformProductionPlan(response.data?.data, exerciseIndex);
        setWorkoutPlan(transformed);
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
        <p>Loading your cutting workout plan...</p>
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
    <div className="goal-page cut-page">
      <div className="goal-header">
        <h1>Cutting Workout Plan</h1>
        <p className="goal-description">
          This plan focuses on fat loss while preserving muscle mass through a combination of 
          resistance training and strategic cardio. Follow the workout schedule below for optimal results.
        </p>
        
        <div className="plan-type-selector">
          <button 
            className={`plan-type-button ${planType === 'standard' ? 'active' : ''}`}
            onClick={() => {
              if (planType !== 'standard') {
                setPlanType('standard');
                generateNewPlan();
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

      {/* Split overview based on weekly plan focus */}
      <div className="split-overview">
        <h2>Split Overview</h2>
        <div className="split-grid">
          {workoutPlan.weeklyPlan.map((day, idx) => (
            <div className="split-card" key={`split-${idx}`}>
              <div className="day-label">Day {idx + 1}</div>
              <div className="focus-label">{day.focus || 'General'}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Weekly plan - all days with expandable workouts */}
      <div className="weekly-plan">
        {workoutPlan.weeklyPlan.map((day, dayIdx) => (
          <div className="day-block" key={`day-${dayIdx}`}>
            <div className="day-block-header">
              <div className="day-block-title">Day {dayIdx + 1}: {day.focus || 'General'}</div>
            </div>

            {day.exercises && day.exercises.length > 0 ? (
              <div className="exercise-list">
                {day.exercises.map((exercise, exIdx) => {
                  const key = `${dayIdx}-${exIdx}`;
                  const isExpanded = !!expandedMap[key];
                  const completed = isExerciseCompleted(exercise);
                  return (
                    <div className="exercise-item" key={key}>
                      <div className="exercise-header-row">
                        <span className={`exercise-name ${isExpanded ? 'expanded' : ''}`} onClick={() => setExpandedMap(prev => ({ ...prev, [key]: !prev[key] }))}>
                          {exercise.name || 'Exercise'}
                        </span>
                        <div>
                          <button
                            className="toggle-details-btn"
                            onClick={() => setExpandedMap(prev => ({ ...prev, [key]: !prev[key] }))}
                          >
                            {isExpanded ? '▲ Hide Video & Steps' : '▼ Click for Video & Steps'}
                          </button>
                        </div>
                      </div>

                      <div className={`exercise-details ${isExpanded ? 'expanded' : ''}`}>
                        <div className="exercise-meta">
                          {exercise.sets && <div className="exercise-meta-item">Sets: {exercise.sets}</div>}
                          {exercise.reps && <div className="exercise-meta-item">Reps: {exercise.reps}</div>}
                          {exercise.weight && <div className="exercise-meta-item">Weight: {exercise.weight}</div>}
                          {exercise.rest && <div className="exercise-meta-item">Rest: {exercise.rest}</div>}
                        </div>
                        {exercise.instructions && exercise.instructions.length > 0 && (
                          <ul className="exercise-steps">
                            {exercise.instructions.map((step, i) => (
                              <li key={`step-${i}`}>{step}</li>
                            ))}
                          </ul>
                        )}
                        {exercise.youtubeDemoLink && (
                          <div className="media-placeholder">
                            <a href={exercise.youtubeDemoLink} target="_blank" rel="noreferrer">Watch demo</a>
                          </div>
                        )}
                        {!exercise.youtubeDemoLink && <div className="media-placeholder">Video/Media coming soon</div>}
                      </div>

                      <div className="exercise-actions">
                        <label>
                          <input
                            type="checkbox"
                            checked={completed}
                            onChange={(e) => handleExerciseComplete(exercise, e.target.checked)}
                          />{' '}
                          Mark Completed
                        </label>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rest-day">
                <h3>Rest Day</h3>
                <p>Take time to recover and let your muscles rebuild. Stay hydrated and get plenty of sleep.</p>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="nutrition-section">
        <h2>Nutrition Recommendations</h2>
        <div className="nutrition-cards">
          <div className="nutrition-card">
            <h3>Calorie Deficit</h3>
            <p>Aim for 300-500 calories below your maintenance level.</p>
          </div>
          <div className="nutrition-card">
            <h3>Protein Intake</h3>
            <p>1.8-2.2g per kg of bodyweight daily to preserve muscle.</p>
          </div>
          <div className="nutrition-card">
            <h3>Meal Timing</h3>
            <p>4-5 meals per day, with protein in each meal.</p>
          </div>
        </div>
      </div>

      <div className="tips-section">
        <h2>Cutting Tips</h2>
        <ul className="tips-list">
          <li>Maintain strength training to preserve muscle mass</li>
          <li>Add strategic cardio (HIIT and steady-state)</li>
          <li>Stay hydrated and prioritize sleep</li>
          <li>Be consistent with your calorie deficit</li>
          <li>Track your progress with measurements and photos</li>
        </ul>
      </div>
    </div>
  );
};

export default CutPage;