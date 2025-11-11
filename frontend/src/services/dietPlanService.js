import axios from 'axios';

const rawBase = process.env.REACT_APP_API_URL || 'http://localhost:5000';
const API_URL = rawBase.endsWith('/api') ? rawBase : `${rawBase}/api`;

const getAuthHeader = () => {
  const token = localStorage.getItem('token');
  return {
    headers: {
      'Content-Type': 'application/json',
      'x-auth-token': token
    }
  };
};

export const searchDietImages = async (query) => {
  try {
    const res = await axios.get(`${API_URL}/diet-plans/google-images`, {
      params: { q: query },
      ...getAuthHeader()
    });
    return res.data?.images || [];
  } catch (err) {
    console.error('searchDietImages error:', err);
    throw err;
  }
};

export const saveDietPlanCover = async ({ goal, coverUrl, title }) => {
  try {
    const res = await axios.post(`${API_URL}/diet-plans`, { goal, coverUrl, title }, getAuthHeader());
    return res.data;
  } catch (err) {
    console.error('saveDietPlanCover error:', err);
    throw err;
  }
};

export const getDietPlanCovers = async () => {
  try {
    const res = await axios.get(`${API_URL}/diet-plans`, getAuthHeader());
    return res.data || [];
  } catch (err) {
    console.error('getDietPlanCovers error:', err);
    throw err;
  }
};