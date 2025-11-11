import React, { useState, useEffect, useContext } from 'react';
import { logWorkout } from '../../services/progressService';
import AuthContext from '../../contexts/auth/authContext';
import './ProgressTracker.css';

const ProgressTracker = ({ workoutType, exercises }) => {
  const { user } = useContext(AuthContext);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [completedExercises, setCompletedExercises] = useState([]);
  const [bodyMetrics, setBodyMetrics] = useState({
    weight: '',
    bodyFatPercentage: '',
    caloriesBurned: '',
    caloriesConsumed: ''
  });
  const [notes, setNotes] = useState('');

  useEffect(() => {
    // Initialize completed exercises from props
    if (exercises && exercises.length > 0) {
      const initialExercises = exercises.map(exercise => ({
        name: exercise.name,
        sets: exercise.sets || 3,
        reps: exercise.reps || 10,
        weight: 0,
        notes: ''
      }));
      setCompletedExercises(initialExercises);
    }
  }, [exercises]);

  const handleExerciseChange = (index, field, value) => {
    const updatedExercises = [...completedExercises];
    updatedExercises[index][field] = value;
    setCompletedExercises(updatedExercises);
  };

  const handleBodyMetricsChange = (field, value) => {
    setBodyMetrics({
      ...bodyMetrics,
      [field]: value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      // Validate required fields
      if (!bodyMetrics.weight) {
        setMessage('Weight is required');
        setLoading(false);
        return;
      }

      // Filter out exercises with no weight (not completed)
      const validExercises = completedExercises.filter(ex => ex.weight > 0);

      const progressData = {
        workoutType,
        exercises: validExercises,
        bodyMetrics: {
          weight: parseFloat(bodyMetrics.weight),
          bodyFatPercentage: bodyMetrics.bodyFatPercentage ? parseFloat(bodyMetrics.bodyFatPercentage) : undefined,
          caloriesBurned: bodyMetrics.caloriesBurned ? parseFloat(bodyMetrics.caloriesBurned) : undefined,
          caloriesConsumed: bodyMetrics.caloriesConsumed ? parseFloat(bodyMetrics.caloriesConsumed) : undefined
        },
        notes,
        workoutCompleted: validExercises.length > 0
      };

      await logWorkout(progressData);
      setMessage('Workout logged successfully!');
      
      // Reset form
      setNotes('');
      setBodyMetrics({
        weight: '',
        bodyFatPercentage: '',
        caloriesBurned: '',
        caloriesConsumed: ''
      });
      
      // Reset exercises
      if (exercises && exercises.length > 0) {
        const initialExercises = exercises.map(exercise => ({
          name: exercise.name,
          sets: exercise.sets || 3,
          reps: exercise.reps || 10,
          weight: 0,
          notes: ''
        }));
        setCompletedExercises(initialExercises);
      }
    } catch (error) {
      setMessage('Error logging workout: ' + (error.response?.data?.message || error.message));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="progress-tracker-container">
      <h2>Log Your Workout</h2>
      
      <form onSubmit={handleSubmit}>
        <div className="section-title">
          <h3>Exercises Completed</h3>
        </div>
        
        <div className="exercises-list">
          {completedExercises.map((exercise, index) => (
            <div key={index} className="exercise-item">
              <div className="exercise-name">{exercise.name}</div>
              
              <div className="exercise-details">
                <div className="input-group">
                  <label>Sets</label>
                  <input
                    type="number"
                    value={exercise.sets}
                    onChange={(e) => handleExerciseChange(index, 'sets', parseInt(e.target.value))}
                    min="0"
                  />
                </div>
                
                <div className="input-group">
                  <label>Reps</label>
                  <input
                    type="number"
                    value={exercise.reps}
                    onChange={(e) => handleExerciseChange(index, 'reps', parseInt(e.target.value))}
                    min="0"
                  />
                </div>
                
                <div className="input-group">
                  <label>Weight (kg)</label>
                  <input
                    type="number"
                    value={exercise.weight}
                    onChange={(e) => handleExerciseChange(index, 'weight', parseFloat(e.target.value))}
                    min="0"
                    step="0.5"
                  />
                </div>
              </div>
              
              <div className="exercise-notes">
                <label>Notes</label>
                <input
                  type="text"
                  value={exercise.notes}
                  onChange={(e) => handleExerciseChange(index, 'notes', e.target.value)}
                  placeholder="Optional notes"
                />
              </div>
            </div>
          ))}
        </div>
        
        <div className="section-title">
          <h3>Body Metrics</h3>
        </div>
        
        <div className="body-metrics">
          <div className="input-group">
            <label>Weight (kg) *</label>
            <input
              type="number"
              value={bodyMetrics.weight}
              onChange={(e) => handleBodyMetricsChange('weight', e.target.value)}
              min="0"
              step="0.1"
              required
            />
          </div>
          
          <div className="input-group">
            <label>Body Fat %</label>
            <input
              type="number"
              value={bodyMetrics.bodyFatPercentage}
              onChange={(e) => handleBodyMetricsChange('bodyFatPercentage', e.target.value)}
              min="0"
              max="100"
              step="0.1"
            />
          </div>
          
          <div className="input-group">
            <label>Calories Burned</label>
            <input
              type="number"
              value={bodyMetrics.caloriesBurned}
              onChange={(e) => handleBodyMetricsChange('caloriesBurned', e.target.value)}
              min="0"
            />
          </div>
          
          <div className="input-group">
            <label>Calories Consumed</label>
            <input
              type="number"
              value={bodyMetrics.caloriesConsumed}
              onChange={(e) => handleBodyMetricsChange('caloriesConsumed', e.target.value)}
              min="0"
            />
          </div>
        </div>
        
        <div className="section-title">
          <h3>Additional Notes</h3>
        </div>
        
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="How did you feel during this workout? Any achievements or challenges?"
          rows="4"
        ></textarea>
        
        {message && <div className={message.includes('Error') ? 'error-message' : 'success-message'}>{message}</div>}
        
        <button type="submit" className="submit-button" disabled={loading}>
          {loading ? 'Saving...' : 'Log Workout'}
        </button>
      </form>
    </div>
  );
};

export default ProgressTracker;