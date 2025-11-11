import axios from 'axios';

// The app sets axios default 'x-auth-token' in AuthContext after login
// Endpoints are relative to the backend: /api/userplan

export const getUserPlan = async () => {
  const res = await axios.get('/api/userplan');
  return res.data; // { current, saved, goalType }
};

export const setCurrentPlan = async ({ plan, goalType }) => {
  const res = await axios.put('/api/userplan/current', { plan, goalType });
  return res.data;
};

export const saveCurrentPlan = async ({ plan, goalType } = {}) => {
  const res = await axios.post('/api/userplan/save', plan ? { plan, goalType } : { goalType });
  return res.data;
};