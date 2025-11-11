const axios = require('axios');
require('dotenv').config({ override: true });

(async () => {
  const base = process.env.BASE_URL || 'http://localhost:5002';
  const ts = new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0, 14);
  const name = `agent_tester_${ts}`;
  const email = `${name}@example.com`;
  const password = 'Test1234!';

  console.log('Base URL:', base);
  console.log('Registering user:', name, email);
  try {
    const reg = await axios.post(base + '/api/auth/register', { name, email, password });
    console.log('Register status:', reg.status, 'user:', reg.data?.user?.name);
  } catch (err) {
    const status = err.response?.status;
    console.log('Register failed/exists. Status:', status, 'message:', err.response?.data || err.message);
  }

  console.log('Logging in with name/password...');
  let token;
  try {
    const login = await axios.post(base + '/api/auth/login', { name, password });
    token = login.data?.token;
    if (!token) {
      console.error('Login did not return token:', login.data);
      process.exit(1);
    }
    console.log('Login ok. Token acquired.');
  } catch (err) {
    console.error('Login error:', err.response?.data || err.message);
    process.exit(1);
  }

  // Setup AI agent only (no answers) to avoid createAgent and setup-agent issues
  try {
    const setup = await axios.post(base + '/api/auth/setup-agent', { aiAgent: { name: 'Alex', gender: 'male' } }, { headers: { 'x-auth-token': token } });
    console.log('Setup-agent status:', setup.status, 'nextStep:', setup.data?.nextStep);
    token = setup.data?.token || token;
  } catch (err) {
    console.error('Setup-agent error:', err.response?.data || err.message);
    process.exit(1);
  }

  // Save questionnaire answers
  try {
    const payload = {
      answers: [
        { questionId: '68dbf610c6ca21b3aed485eb', question: 'What is your primary fitness goal?', answer: 'Bulk' },
        { questionId: '68dbf610c6ca21b3aed485ef', question: 'How many training days per week do you prefer?', answer: '4-day' }
      ]
    };
    const saveQ = await axios.post(base + '/api/auth/questionnaire', payload, { headers: { 'x-auth-token': token } });
    console.log('Questionnaire status:', saveQ.status, 'nextStep:', saveQ.data?.nextStep, 'goalPage:', saveQ.data?.goalPage);
    token = saveQ.data?.token || token;
  } catch (err) {
    console.error('Questionnaire error:', err.response?.data || err.message);
    process.exit(1);
  }

  // Fetch /me and print answers and profile
  try {
    const me = await axios.get(base + '/api/auth/me', { headers: { 'x-auth-token': token } });
    const data = me.data || {};
    console.log('User id:', data.id || data._id);
    console.log('Has answers:', Array.isArray(data.answers), 'length:', Array.isArray(data.answers) ? data.answers.length : 0);
    console.log('First answer IDs:', (data.answers || []).map(a => String(a.questionId)).slice(0,2));
    console.log('Profile goal:', data?.profile?.goal);
    console.log('AI Agent:', data?.aiAgent);
  } catch (err) {
    console.error('Auth/me error:', err.response?.data || err.message);
    process.exit(1);
  }

  console.log('Done.');
  process.exit(0);
})();