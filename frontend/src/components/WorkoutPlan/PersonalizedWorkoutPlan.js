import React, { useState, useEffect } from 'react';
import './PersonalizedWorkoutPlan.css';
import { useNavigate, Link } from 'react-router-dom';
import AIWorkoutRecommendations from '../AIRecommendations/AIWorkoutRecommendations';
import { saveWorkoutPlan, getWorkoutPlan } from '../../services/workoutPlanService';
import axios from 'axios';
import { useAuth } from '../../contexts/AuthContext';
import ExerciseMedia from '../ExerciseMedia/ExerciseMedia';

const PersonalizedWorkoutPlan = ({ goalType }) => {
  const [workoutPlan, setWorkoutPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showAIRecommendations, setShowAIRecommendations] = useState(false);
  const [userMetrics, setUserMetrics] = useState({
    height: 0,
    weight: 0,
    age: 0,
    bodyFat: 0,
    equipment: [],
    trainingDays: 5,
    bmi: 0
  });
  const [activeDay, setActiveDay] = useState(1);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [splitOverview, setSplitOverview] = useState([]);
  const [showExerciseDetails, setShowExerciseDetails] = useState({});

  // Calculate BMI and determine exercise difficulty
  const calculateBMI = (height, weight) => {
    // BMI = weight(kg) / (height(m))²
    const heightInMeters = height / 100;
    return weight / (heightInMeters * heightInMeters);
  };

  const determineExerciseDifficulty = (bmi) => {
    if (bmi < 18.5) return 'beginner'; // Underweight
    if (bmi >= 18.5 && bmi < 25) return 'intermediate'; // Normal weight
    if (bmi >= 25 && bmi < 30) return 'intermediate'; // Overweight
    return 'beginner'; // Obese - start with beginner exercises
  };

  const parseTrainingDays = (val) => {
    if (!val) return null;
    if (typeof val === 'number') return val;
    const match = String(val).match(/\d+/);
    return match ? Number(match[0]) : null;
  };

  const buildSplitOverview = (goal, td) => {
    const n = Number(td) || 5;
    if (n <= 3) return ['Push', 'Pull', 'Legs'];
    if (n === 4) return ['Upper', 'Lower', 'Upper (variation)', 'Lower (variation)'];
    if (n === 5)
      return goal === 'cut'
        ? ['Full Body', 'Cardio + Core', 'Upper', 'Lower', 'HIIT']
        : ['Chest + Triceps', 'Back + Biceps', 'Legs', 'Shoulders + Core', 'Full Body Power'];
    if (n >= 6) return ['Chest', 'Back', 'Legs', 'Shoulders', 'Arms', goal === 'cut' ? 'Cardio + Core' : 'Full Body'];
    return ['Full Body', 'Rest', 'Full Body', 'Rest', 'Full Body'];
  };

  useEffect(() => {
    const fetchUserDataAndPlan = async () => {
      try {
        let userData;
        const baseUrl = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

        if (currentUser) {
          const profileRes = await axios.get(`${baseUrl}/users/${currentUser.uid}/profile`, {
            headers: { 'x-auth-token': localStorage.getItem('token') }
          });
          const questionsRes = await axios.get(`${baseUrl}/questions/user-answers`, {
            headers: { 'x-auth-token': localStorage.getItem('token') }
          });

          const { user, weightEntries: entriesFromApi, bmi: bmiFromApi } = profileRes.data;
          const answers = questionsRes.data.answers || {};
          const height = Number(user.height) || 170;
          const latestWeight = entriesFromApi && entriesFromApi.length > 0
            ? Number(entriesFromApi[entriesFromApi.length - 1].weightKg)
            : Number(user.weight) || 70;
          const bmi = typeof bmiFromApi === 'number' ? bmiFromApi : calculateBMI(height, latestWeight);
          const equipmentAns = answers.equipment || '';
          const equipment = Array.isArray(equipmentAns) ? equipmentAns : String(equipmentAns).split(',').map(s => s.trim()).filter(Boolean);
          const tDays = parseTrainingDays(answers.trainingDays) || 5;

          userData = {
            height,
            weight: latestWeight,
            age: Number(user.age) || 30,
            bodyFat: Number(user.bodyFat) || 20,
            equipment,
            trainingDays: tDays,
            bmi,
          };
        } else {
          const responses = JSON.parse(localStorage.getItem('onboardingResponses')) || {};
          const height = parseFloat(Object.values(responses).find(answer => typeof answer === 'string' && answer.includes('cm')) || '170');
          const weight = parseFloat(Object.values(responses).find(answer => typeof answer === 'string' && answer.includes('kg')) || '70');
          const age = parseFloat(Object.values(responses).find(answer => !isNaN(answer) && parseInt(answer) > 10 && parseInt(answer) < 100) || '30');
          const bodyFat = parseFloat(Object.values(responses).find(answer => typeof answer === 'string' && answer.includes('%')) || '20%');
          const equipmentAnswer = Object.values(responses).find(answer => typeof answer === 'string' && (answer.includes('gym') || answer.includes('dumbbell') || answer.includes('equipment'))) || '';
          const equipment = equipmentAnswer.split(',').map(item => item.trim());
          const bmi = calculateBMI(height, weight);
          const tDays = 5;
          userData = { height, weight, age, bodyFat, equipment, trainingDays: tDays, bmi };
        }

        setUserMetrics(userData);
        setSplitOverview(buildSplitOverview(goalType, userData.trainingDays));

        setLoading(true);
        try {
          const savedPlan = await getWorkoutPlan(goalType);
          if (savedPlan) {
            setWorkoutPlan(savedPlan);
            setSaveMessage('Loaded saved plan');
          } else {
            const difficulty = determineExerciseDifficulty(userData.bmi);
            const plan = generatePlanBasedOnGoal(goalType, difficulty, userData.equipment);
            setWorkoutPlan(plan);
            localStorage.setItem('personalizedWorkoutPlan', JSON.stringify(plan));
          }
        } catch (error) {
          console.error('Error loading workout plan:', error);
          const difficulty = determineExerciseDifficulty(userData.bmi);
          const plan = generatePlanBasedOnGoal(goalType, difficulty, userData.equipment);
          setWorkoutPlan(plan);
        } finally {
          setLoading(false);
        }
      } catch (error) {
        console.error('Error fetching user data:', error);
        const defaults = { height: 170, weight: 70, age: 30, bodyFat: 20, equipment: ['bodyweight'], trainingDays: 5, bmi: calculateBMI(170, 70) };
        setUserMetrics(defaults);
        setSplitOverview(buildSplitOverview(goalType, defaults.trainingDays));
        const difficulty = determineExerciseDifficulty(defaults.bmi);
        const plan = generatePlanBasedOnGoal(goalType, difficulty, defaults.equipment);
        setWorkoutPlan(plan);
        setLoading(false);
      }
    };

    fetchUserDataAndPlan();
  }, [goalType, currentUser]);
  
  // Save workout plan to database
  const saveWorkoutPlanToDatabase = async () => {
    try {
      setIsSaving(true);
      setSaveMessage('Saving...');
      
      const planData = {
        goalType,
        userMetrics,
        workoutPlan: workoutPlan,
        aiRecommendations: workoutPlan.aiRecommendations || {}
      };
      
      await saveWorkoutPlan(planData);
      setSaveMessage('Plan saved successfully!');
      
      // Clear message after 3 seconds
      setTimeout(() => {
        setSaveMessage('');
      }, 3000);
    } catch (error) {
      console.error('Error saving workout plan:', error);
      setSaveMessage('Error saving plan. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  // Function to regenerate a new workout plan
  const regenerateWorkoutPlan = async () => {
    try {
      setLoading(true);
      
      // Generate a new plan based on the goal type
      const newPlan = generatePlanBasedOnGoal(goalType, 'intermediate', userMetrics.equipment || []);
      setWorkoutPlan(newPlan);
      
      // Save the new plan to the database
      const planData = {
        goalType,
        userMetrics,
        workoutPlan: newPlan,
        aiRecommendations: newPlan.aiRecommendations || {}
      };
      
      await saveWorkoutPlan(planData);
      setSaveMessage('New plan generated and saved!');
      
      // Clear message after 3 seconds
      setTimeout(() => {
        setSaveMessage('');
      }, 3000);
    } catch (error) {
      console.error('Error generating new workout plan:', error);
      setSaveMessage('Error generating plan. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Function to generate a plan based on goal type
  const generatePlanBasedOnGoal = (goal, difficulty, equipment = []) => {
    // Default values if goal or difficulty is undefined
    const safeGoal = goal || 'bulk';
    const safeDifficulty = difficulty || 'beginner';
    
    const exercises = {
      bulk: {
        beginner: [
          { name: 'Push-ups', sets: '3 sets of 12', type: 'chest' },
          { name: 'Mountain Climbers', sets: '3 sets of 30 seconds', type: 'cardio' }
        ],
        intermediate: [
          { name: 'Incline Bench Press', sets: '4 sets of 10-12 reps', type: 'chest' },
          { name: 'Walking Lunges', sets: '3 sets of 12 reps per leg', type: 'legs' },
          { name: 'Bent-Over Rows', sets: '4 sets of 10-12 reps', type: 'back' },
          { name: 'Shoulder Press', sets: '3 sets of 10-12 reps', type: 'shoulders' },
          { name: 'Burpees', sets: '3 sets of 15 reps', type: 'cardio' }
        ]
      },
      cut: {
        beginner: [
          { name: 'Jumping Jacks', sets: '3 sets of 30 seconds', type: 'cardio' },
          { name: 'Bodyweight Squats', sets: '3 sets of 15 reps', type: 'legs' }
        ],
        intermediate: [
          { name: 'Mountain Climbers', sets: '3 sets of 45 seconds', type: 'cardio' },
          { name: 'Jump Squats', sets: '3 sets of 15 reps', type: 'legs' }
        ]
      },
      recomposition: {
        beginner: [
          { name: 'Push-ups', sets: '3 sets of 10-12 reps', type: 'chest' },
          { name: 'Goblet Squats', sets: '3 sets of 12 reps', type: 'legs' },
          { name: 'Dumbbell Rows', sets: '3 sets of 10 reps per arm', type: 'back' },
          { name: 'Lateral Raises', sets: '3 sets of 12 reps', type: 'shoulders' },
          { name: 'Bicycle Crunches', sets: '3 sets of 20 reps', type: 'core' }
        ],
        intermediate: [
          { name: 'Dumbbell Bench Press', sets: '4 sets of 10 reps', type: 'chest' },
          { name: 'Bulgarian Split Squats', sets: '3 sets of 10 reps per leg', type: 'legs' },
          { name: 'Pull-ups', sets: '3 sets of 8-10 reps', type: 'back' },
          { name: 'Arnold Press', sets: '3 sets of 10 reps', type: 'shoulders' },
          { name: 'Hanging Leg Raises', sets: '3 sets of 12 reps', type: 'core' }
        ]
      }
    };

    // Adjust exercises based on available equipment
    const hasWeights = Array.isArray(equipment) && equipment.some(item => 
      item && typeof item === 'string' && (item.includes('dumbbell') || item.includes('barbell') || item.includes('gym')));
    
    // Make sure the goal and difficulty exist in our exercise database, otherwise use defaults
    const validGoal = exercises[safeGoal] ? safeGoal : 'bulk';
    const validDifficulty = exercises[validGoal][safeDifficulty] ? safeDifficulty : 'beginner';
    
    // If no weights available, replace weighted exercises with bodyweight alternatives
    const selectedExercises = exercises[validGoal][validDifficulty].map(exercise => {
      if (!hasWeights && (exercise.name.includes('Dumbbell') || exercise.name.includes('Barbell') || 
          exercise.name.includes('Bench Press') || exercise.name.includes('Military Press'))) {
        // Replace with bodyweight alternative
        if (exercise.type === 'chest') return { name: 'Push-ups', sets: exercise.sets, type: exercise.type };
        if (exercise.type === 'legs') return { name: 'Bodyweight Squats', sets: exercise.sets, type: exercise.type };
        if (exercise.type === 'back') return { name: 'Inverted Rows', sets: exercise.sets, type: exercise.type };
        if (exercise.type === 'shoulders') return { name: 'Pike Push-ups', sets: exercise.sets, type: exercise.type };
      }
      return exercise;
    });

    // Create a 7-day workout plan
    return {
      goal: validGoal,
      difficulty: validDifficulty,
      days: [
        {
          day: 1,
          title: 'Chest & Triceps',
          workouts: selectedExercises.filter(ex => ex.type === 'chest').concat([
            { name: 'Tricep Dips', sets: '3 sets of 10-12 reps', type: 'triceps' }
          ])
        },
        {
          day: 2,
          title: 'Back & Biceps',
          workouts: selectedExercises.filter(ex => ex.type === 'back').concat([
            { name: 'Bicep Curls', sets: '3 sets of 12 reps', type: 'biceps' }
          ])
        },
        {
          day: 3,
          title: 'Rest Day',
          workouts: [{ name: 'Light Stretching', sets: '15-20 minutes', type: 'recovery' }]
        },
        {
          day: 4,
          title: 'Legs',
          workouts: selectedExercises.filter(ex => ex.type === 'legs').concat([
            { name: 'Calf Raises', sets: '3 sets of 15-20 reps', type: 'calves' }
          ])
        },
        {
          day: 5,
          title: 'Shoulders & Abs',
          workouts: selectedExercises.filter(ex => ex.type === 'shoulders' || ex.type === 'core')
        },
        {
          day: 6,
          title: goal === 'cut' ? 'Cardio & Core' : 'Arms & Core',
          workouts: goal === 'cut' 
            ? selectedExercises.filter(ex => ex.type === 'cardio' || ex.type === 'core')
            : [
                { name: 'Tricep Extensions', sets: '3 sets of 12 reps', type: 'triceps' },
                { name: 'Hammer Curls', sets: '3 sets of 12 reps', type: 'biceps' },
                { name: 'Plank', sets: '3 sets of 45 seconds', type: 'core' }
              ]
        },
        {
          day: 7,
          title: 'Rest Day',
          workouts: [{ name: 'Light Walking', sets: '20-30 minutes', type: 'recovery' }]
        }
      ],
      nutritionPlan: {
        calorieGoal: validGoal === 'bulk' 
          ? `${Math.round((userMetrics?.weight || 70) * 35)} calories` 
          : validGoal === 'cut' 
            ? `${Math.round((userMetrics?.weight || 70) * 25)} calories`
            : `${Math.round((userMetrics?.weight || 70) * 30)} calories`,
        proteinGoal: `${Math.round((userMetrics?.weight || 70) * 1.8)}g`,
        carbGoal: validGoal === 'bulk' 
          ? `${Math.round((userMetrics?.weight || 70) * 4)}g` 
          : validGoal === 'cut' 
            ? `${Math.round((userMetrics?.weight || 70) * 2)}g`
            : `${Math.round((userMetrics?.weight || 70) * 3)}g`,
        fatGoal: `${Math.round((userMetrics?.weight || 70) * 0.8)}g`
      }
    };
  };

  if (loading) {
    return (
      <div className="personalized-workout-container">
        <h2>Generating Your Personalized Workout Plan...</h2>
        <div className="loading-spinner"></div>
      </div>
    );
  }

  return (
    <div className="personalized-workout-container">
      <div className="workout-header">
        <h2>Your Personalized {goalType?.charAt(0).toUpperCase() + goalType?.slice(1) || 'Custom'} Workout Plan</h2>
        <div className="user-metrics">
          <p><strong>BMI:</strong> {userMetrics?.bmi ? userMetrics.bmi.toFixed(1) : '0'} ({userMetrics?.bmi < 18.5 ? 'Underweight' : userMetrics?.bmi < 25 ? 'Normal' : userMetrics?.bmi < 30 ? 'Overweight' : 'Obese'})</p>
          <p><strong>Difficulty:</strong> {workoutPlan?.difficulty || 'beginner'}</p>
        </div>
        
        <div className="save-plan-section">
          <button 
            className="save-plan-button" 
            onClick={saveWorkoutPlanToDatabase}
            disabled={isSaving}
          >
            {isSaving ? 'Saving...' : 'Save Workout Plan'}
          </button>
          <button 
            className="generate-plan-button" 
            onClick={regenerateWorkoutPlan}
            disabled={loading}
          >
            {loading ? 'Generating...' : 'Generate New Plan'}
          </button>
          {saveMessage && <p className="save-message">{saveMessage}</p>}
        </div>
      </div>

      <div className="view-toggle" />
      {showAIRecommendations ? (
        <AIWorkoutRecommendations userMetrics={userMetrics} goalType={goalType} />
      ) : (
        <>
          {splitOverview && splitOverview.length > 0 && (
            <div className="split-overview">
              <h3>Your Weekly Split</h3>
              <div className="split-items">
                {splitOverview.map((title, idx) => (
                  <div key={idx} className="split-item">Day {idx + 1}: {title}</div>
                ))}
              </div>
            </div>
          )}
          <div className="nutrition-plan">
            <h3>Nutrition Guidelines</h3>
            <div className="nutrition-details">
              <div className="nutrition-item">
                <span className="nutrition-label">Daily Calories:</span>
                <span className="nutrition-value">{workoutPlan.nutritionPlan.calorieGoal}</span>
              </div>
              <div className="nutrition-item">
                <span className="nutrition-label">Protein:</span>
                <span className="nutrition-value">{workoutPlan.nutritionPlan.proteinGoal}</span>
              </div>
              <div className="nutrition-item">
                <span className="nutrition-label">Carbs:</span>
                <span className="nutrition-value">{workoutPlan.nutritionPlan.carbGoal}</span>
              </div>
              <div className="nutrition-item">
                <span className="nutrition-label">Fats:</span>
                <span className="nutrition-value">{workoutPlan.nutritionPlan.fatGoal}</span>
              </div>
            </div>
          </div>

          <div className="day-selector">
            {workoutPlan.days.map((day) => (
              <button
                key={day.day}
                className={`day-button ${activeDay === day.day ? 'active' : ''}`}
                onClick={() => setActiveDay(day.day)}
              >
                Day {day.day}
              </button>
            ))}
          </div>

          <div className="workout-details">
            {workoutPlan.days
              .filter((day) => day.day === activeDay)
              .map((day) => (
                <div key={day.day} className="day-workout">
                  <h3>{day.title}</h3>
                  <div className="exercises-list">
                    {day.workouts.map((workout, index) => (
                      <div key={index} className="exercise-item">
                        <button
                          className="exercise-name-btn"
                          onClick={() => {
                            const key = `${activeDay}-${index}`;
                            setShowExerciseDetails(prev => ({ ...prev, [key]: !prev[key] }));
                          }}
                        >
                          <h4>{workout.name}</h4>
                        </button>
                        <p>{workout.sets}</p>
                        {showExerciseDetails[`${activeDay}-${index}`] && (
                          <div className="exercise-details-panel">
                            <p><strong>Target:</strong> {workout.type}</p>
                            <p><strong>Tips:</strong> Keep form controlled; focus on mind-muscle connection.</p>
                            <ExerciseMedia exerciseName={workout.name} />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
          </div>
        </>
      )}

      {/* Additional Resources Section */}
      <div className="additional-resources">
        <h3>Supporting Resources</h3>
        <div className="resources-grid">
          <Link to="/meals" className="resource-card nutrition-card">
            <div className="resource-icon">🍽️</div>
            <h4>{goalType.charAt(0).toUpperCase() + goalType.slice(1)} Nutrition</h4>
            <p>Nutrition guides tailored to your goals</p>
          </Link>
          <Link to="/yoga" className="resource-card yoga-card">
            <div className="resource-icon">🧘</div>
            <h4>Mobility Work</h4>
            <p>Maintain flexibility for better performance</p>
          </Link>
          <Link to="/notes" className="resource-card notes-card">
            <div className="resource-icon">📈</div>
            <h4>Progress Tracking</h4>
            <p>Log workouts and track your progress</p>
          </Link>
        </div>
      </div>

      {/* AI recommendation CTA removed */}
      {/*
      <div className="ai-recommendation">
        <h3>Want a more personalized plan?</h3>
        <button className="ai-recommendation-button" onClick={() => navigate('/chatbot')}>
          Get AI Recommendations
        </button>
      </div>
      */}
    </div>
  );
};

export default PersonalizedWorkoutPlan;