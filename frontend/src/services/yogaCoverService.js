import axios from 'axios';

// Normalize API base URL to always include "/api"
const rawBase = process.env.REACT_APP_API_URL || 'http://localhost:5000';
const API_URL = rawBase.endsWith('/api') ? rawBase : `${rawBase}/api`;

// Auth header helper
const getAuthHeader = () => {
  const token = localStorage.getItem('token');
  return {
    headers: {
      'Content-Type': 'application/json',
      'x-auth-token': token
    }
  };
};

// Search Google images via backend proxy
export const searchYogaImages = async (query) => {
  try {
    const res = await axios.get(`${API_URL}/yoga-covers/google-images`, {
      params: { q: query },
      ...getAuthHeader()
    });
    return res.data?.images || [];
  } catch (err) {
    console.error('searchYogaImages error:', err);
    throw err;
  }
};

// Save yoga cover
export const saveYogaCover = async ({ category, coverUrl, title }) => {
  try {
    const res = await axios.post(`${API_URL}/yoga-covers`, { category, coverUrl, title }, getAuthHeader());
    return res.data;
  } catch (err) {
    console.error('saveYogaCover error:', err);
    throw err;
  }
};

// Get saved covers for current user
export const getYogaCovers = async () => {
  try {
    const res = await axios.get(`${API_URL}/yoga-covers`, getAuthHeader());
    return res.data || [];
  } catch (err) {
    console.error('getYogaCovers error:', err);
    throw err;
  }
};