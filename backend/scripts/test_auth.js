const axios = require('axios');

(async () => {
  const base = process.env.BASE_URL || 'http://localhost:5002';
  const ts = new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0, 14);
  const name = `auth_tester_${ts}`;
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
  try {
    const login = await axios.post(base + '/api/auth/login', { name, password });
    const token = login.data?.token;
    if (!token) {
      console.error('Login did not return token:', login.data);
      process.exit(1);
    }
    console.log('Login ok. Token acquired. Fetching /api/auth/me...');
    const me = await axios.get(base + '/api/auth/me', { headers: { 'x-auth-token': token } });
    console.log('Auth/me response:', JSON.stringify(me.data));
    console.log('Auth test completed successfully.');
    process.exit(0);
  } catch (err) {
    console.error('Login or auth/me error:', err.response?.data || err.message);
    process.exit(1);
  }
})();