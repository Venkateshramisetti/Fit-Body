const axios = require('axios');

(async () => {
  const base = process.env.BASE_URL || 'http://localhost:5002';
  const ts = new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0, 14);
  const name = `prod_tester_${ts}`;
  const email = `${name}@example.com`;
  const password = 'Test1234!';

  console.log('Seeding DaySplit and UserExercises (run once if needed) ...');
  try {
    await axios.post(base + '/api/auth/register', { name, email, password });
  } catch (_) {}
  
  console.log('Logging in ...');
  const login = await axios.post(base + '/api/auth/login', { name, password });
  const token = login.data?.token;
  if (!token) throw new Error('Missing token from login');

  console.log('Submitting onboarding and generating plan ...');
  const submit = await axios.post(base + '/api/production/onboarding', {
    goal: 'Bulk',
    daySplit: '4-day'
  }, { headers: { 'x-auth-token': token } });

  console.log('Plan generated. Days:', submit.data?.data?.dailyWorkoutPlan?.length);
  console.log(JSON.stringify(submit.data?.data?.dailyWorkoutPlan?.[0], null, 2));

  console.log('Fetch plan endpoint ...');
  const plan = await axios.get(base + '/api/production/plan', { headers: { 'x-auth-token': token } });
  console.log('Fetched plan summary:', {
    goal: plan.data?.data?.goal,
    split: plan.data?.data?.daySplit,
    days: plan.data?.data?.dailyWorkoutPlan?.length
  });
})();