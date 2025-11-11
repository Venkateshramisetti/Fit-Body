import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// Create axios instance with auth token
const getAuthHeader = () => {
  const token = localStorage.getItem('token');
  return {
    headers: {
      'Content-Type': 'application/json',
      'x-auth-token': token
    }
  };
};

// Get all workout plans for a user
export const getWorkoutPlans = async () => {
  try {
    const response = await axios.get(
      `${API_URL}/workout-plans`, 
      getAuthHeader()
    );
    return response.data;
  } catch (error) {
    console.error('Error fetching workout plans:', error);
    throw error;
  }
};

// Get workout plans by goal
export const getWorkoutPlansByGoal = async (goal) => {
  try {
    const response = await axios.get(
      `${API_URL}/workout-plans/goal/${goal}`, 
      getAuthHeader()
    );
    return response.data;
  } catch (error) {
    console.error(`Error fetching ${goal} workout plans:`, error);
    throw error;
  }
};

// Save workout completion status
export const saveWorkoutCompletion = async (workoutId, completionData) => {
  try {
    const response = await axios.post(
      `${API_URL}/workout-plans/${workoutId}/complete`, 
      completionData,
      getAuthHeader()
    );
    return response.data;
  } catch (error) {
    console.error('Error saving workout completion:', error);
    throw error;
  }
};