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

// Log a workout session
export const logWorkout = async (progressData) => {
  try {
    const response = await axios.post(
      `${API_URL}/progress`, 
      progressData, 
      getAuthHeader()
    );
    return response.data;
  } catch (error) {
    console.error('Error logging workout:', error);
    throw error;
  }
};

// Get all progress logs
export const getProgressLogs = async (filters = {}) => {
  try {
    const { startDate, endDate, workoutType, limit } = filters;
    let url = `${API_URL}/progress?`;
    
    if (startDate) url += `startDate=${startDate}&`;
    if (endDate) url += `endDate=${endDate}&`;
    if (workoutType) url += `workoutType=${workoutType}&`;
    if (limit) url += `limit=${limit}&`;
    
    const response = await axios.get(url, getAuthHeader());
    return response.data;
  } catch (error) {
    console.error('Error fetching progress logs:', error);
    throw error;
  }
};

// Get a specific progress log
export const getProgressLog = async (logId) => {
  try {
    const response = await axios.get(
      `${API_URL}/progress/${logId}`, 
      getAuthHeader()
    );
    return response.data;
  } catch (error) {
    console.error('Error fetching progress log:', error);
    throw error;
  }
};

// Update a progress log
export const updateProgressLog = async (logId, progressData) => {
  try {
    const response = await axios.put(
      `${API_URL}/progress/${logId}`, 
      progressData, 
      getAuthHeader()
    );
    return response.data;
  } catch (error) {
    console.error('Error updating progress log:', error);
    throw error;
  }
};

// Delete a progress log
export const deleteProgressLog = async (logId) => {
  try {
    const response = await axios.delete(
      `${API_URL}/progress/${logId}`, 
      getAuthHeader()
    );
    return response.data;
  } catch (error) {
    console.error('Error deleting progress log:', error);
    throw error;
  }
};

// Get progress statistics
export const getProgressStats = async (filters = {}) => {
  try {
    const { startDate, endDate, workoutType } = filters;
    let url = `${API_URL}/progress/stats/summary?`;
    
    if (startDate) url += `startDate=${startDate}&`;
    if (endDate) url += `endDate=${endDate}&`;
    if (workoutType) url += `workoutType=${workoutType}&`;
    
    const response = await axios.get(url, getAuthHeader());
    return response.data;
  } catch (error) {
    console.error('Error fetching progress statistics:', error);
    throw error;
  }
};