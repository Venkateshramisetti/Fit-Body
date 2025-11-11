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

// Save or update a workout plan
export const saveWorkoutPlan = async (workoutPlanData) => {
  try {
    const response = await axios.post(
      `${API_URL}/workout-plans`, 
      workoutPlanData, 
      getAuthHeader()
    );
    return response.data;
  } catch (error) {
    console.error('Error saving workout plan:', error);
    throw error;
  }
};

// Get a workout plan by goal type
export const getWorkoutPlan = async (goalType) => {
  try {
    const response = await axios.get(
      `${API_URL}/workout-plans/${goalType}`, 
      getAuthHeader()
    );
    return response.data;
  } catch (error) {
    console.error('Error fetching workout plan:', error);
    throw error;
  }
};

// Get all workout plans for a user
export const getAllWorkoutPlans = async () => {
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

// Delete a workout plan
export const deleteWorkoutPlan = async (planId) => {
  try {
    const response = await axios.delete(
      `${API_URL}/workout-plans/${planId}`, 
      getAuthHeader()
    );
    return response.data;
  } catch (error) {
    console.error('Error deleting workout plan:', error);
    throw error;
  }
};