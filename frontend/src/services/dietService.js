import axios from 'axios';

// Normalize API base URL to always include "/api"
const rawBase = process.env.REACT_APP_API_URL || 'http://localhost:5000';
const API_URL = rawBase.endsWith('/api') ? rawBase : `${rawBase}/api`;

// Auth header helper (AuthContext also sets default header after login)
const getAuthHeader = () => {
  const token = localStorage.getItem('token');
  return {
    headers: {
      'Content-Type': 'application/json',
      'x-auth-token': token
    }
  };
};

// Get diet plan tailored to the user's questionnaire answers
export const getMyDietPlan = async () => {
  try {
    const res = await axios.get(`${API_URL}/diet/my`, getAuthHeader());
    return res.data;
  } catch (err) {
    console.error('getMyDietPlan error:', err);
    throw err;
  }
};