const axios = require('axios');

async function registerAndLogin(base, name) {
  const email = `${name}@example.com`;
  const password = 'Test1234!';
  try {
    await axios.post(base + '/api/auth/register', { name, email, password });
  } catch (_) {}
  const login = await axios.post(base + '/api/auth/login', { name, password });
  const token = login.data?.token;
  if (!token) throw new Error('Missing token from login for ' + name);
  return token;
}

async function run() {
  const base = process.env.BASE_URL || 'http://localhost:5002';
  const ts = new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0, 14);

  // User A: Bulk, 4 days
  const nameA = `prod_multi_A_${ts}`;
  const tokenA = await registerAndLogin(base, nameA);
  await axios.post(base + '/api/onboarding', { goal: 'Bulk', days: 4 }, { headers: { 'x-auth-token': tokenA } });
  const genA = await axios.post(base + '/api/production/generate', {}, { headers: { 'x-auth-token': tokenA } });
  const planA = await axios.get(base + '/api/production/plan', { headers: { 'x-auth-token': tokenA } });

  // User B: Cut, 3 days
  const nameB = `prod_multi_B_${ts}`;
  const tokenB = await registerAndLogin(base, nameB);
  await axios.post(base + '/api/onboarding', { goal: 'Cut', days: 3 }, { headers: { 'x-auth-token': tokenB } });
  const genB = await axios.post(base + '/api/production/generate', {}, { headers: { 'x-auth-token': tokenB } });
  const planB = await axios.get(base + '/api/production/plan', { headers: { 'x-auth-token': tokenB } });

  console.log('User A summary:', {
    goal: planA.data?.data?.goal,
    split: planA.data?.data?.daySplit,
    days: planA.data?.data?.dailyWorkoutPlan?.length,
    day1Exercises: planA.data?.data?.dailyWorkoutPlan?.[0]?.exercises?.length
  });

  console.log('User B summary:', {
    goal: planB.data?.data?.goal,
    split: planB.data?.data?.daySplit,
    days: planB.data?.data?.dailyWorkoutPlan?.length,
    day1Exercises: planB.data?.data?.dailyWorkoutPlan?.[0]?.exercises?.length
  });

  console.log('Sample Day 1 for User A:', JSON.stringify(planA.data?.data?.dailyWorkoutPlan?.[0], null, 2));
  console.log('Sample Day 1 for User B:', JSON.stringify(planB.data?.data?.dailyWorkoutPlan?.[0], null, 2));
}

run().catch(err => {
  console.error('Multi-user production test failed:', err.response?.data || err.message);
  process.exit(1);
});