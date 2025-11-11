import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL;

// Generate a new AI workout plan recommendation
export const generateAIRecommendation = async (userData) => {
  const response = await axios.post(`${API_URL}/api/ai-recommendation/generate`, userData);
  return response.data;
};

// Get the user's current AI workout plan
export const getUserAIWorkoutPlan = async (userId) => {
  const response = await axios.get(`${API_URL}/api/ai-recommendation/user/${userId}`);
  return response.data;
};

// Save an AI workout plan
export const saveAIWorkoutPlan = async (planData) => {
  const response = await axios.post(`${API_URL}/api/ai-recommendation/save`, planData);
  return response.data;
};

// Track progress for a workout plan
export const trackProgress = async (progressData) => {
  const response = await axios.post(`${API_URL}/api/progress/track`, progressData);
  return response.data;
};

// Get user's progress history
export const getProgressHistory = async (userId) => {
  const response = await axios.get(`${API_URL}/api/progress/user/${userId}`);
  return response.data;
};