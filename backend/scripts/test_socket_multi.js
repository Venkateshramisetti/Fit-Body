const axios = require('axios');
let io;

try {
  ({ io } = require('socket.io-client'));
} catch (e) {
  console.error('socket.io-client not installed. Please run: npm i socket.io-client');
  process.exit(1);
}

(async () => {
  const base = process.env.BASE_URL || 'http://localhost:5002';
  const email = process.env.TEST_EMAIL || 'tester@example.com';
  const password = process.env.TEST_PASSWORD || 'Password123!';
  const name = process.env.TEST_NAME || 'Test User';

  const queries = [
    'Who are you and how can you help me here?',
    'Suggest a 3-day beginner full-body workout plan with rest guidance.',
    'Give simple nutrition advice for fat loss while keeping muscle.',
    'How can I stay motivated and track progress effectively?',
    'Based on my goals, what should I do next in this app?'
  ];

  const results = [];
  let current = 0;
  let socket;
  let perMessageTimer;

  const startPerMessageTimer = () => {
    clearTimeout(perMessageTimer);
    perMessageTimer = setTimeout(() => {
      console.error('Timeout waiting for response to message #', current + 1);
      cleanupAndExit(1);
    }, 30000);
  };

  const cleanupAndExit = (code = 0) => {
    clearTimeout(perMessageTimer);
    try { socket && socket.close(); } catch (_) {}
    // Print summary
    console.log('\n=== Summary ===');
    results.forEach((r, i) => {
      console.log(`Q${i + 1}: ${queries[i]}`);
      console.log(`A${i + 1}: ${r?.slice(0, 300) || ''}${(r && r.length > 300) ? ' ...' : ''}`);
      console.log('---');
    });
    process.exit(code);
  };

  try {
    // Ensure user exists
    try {
      await axios.post(base + '/api/auth/register', { name, email, password });
      console.log('Registered test user');
    } catch (regErr) {
      console.log('Register skipped (likely exists):', regErr.response?.status || regErr.message);
    }

    // Login to obtain token (username-based login)
    const login = await axios.post(base + '/api/auth/login', { name, password });
    const token = login.data?.token;
    if (!token) {
      console.error('Login did not return a token:', login.data);
      process.exit(1);
    }
    console.log('Obtained token');

    // Connect to socket
    socket = io(base, { transports: ['websocket'], auth: { token } });

    socket.on('connect', () => {
      console.log('Socket connected');
      // Send first message
      startPerMessageTimer();
      socket.emit('chat_message', { message: queries[current], meta: { agentName: 'FitBot' } });
    });

    socket.on('error', (err) => console.error('Socket error:', err));

    socket.on('chat_stream', (data) => {
      if (data?.content) {
        process.stdout.write(`[STREAM ${current + 1}] ${data.content}\n`);
      }
    });

    socket.on('chat_response', async (data) => {
      clearTimeout(perMessageTimer);
      const finalText = data?.content || '';
      console.log(`[FINAL ${current + 1}]`, finalText);
      results[current] = finalText;

      current += 1;
      if (current < queries.length) {
        // Next query
        startPerMessageTimer();
        socket.emit('chat_message', { message: queries[current], meta: { agentName: 'FitBot' } });
      } else {
        cleanupAndExit(0);
      }
    });

  } catch (err) {
    console.error('Test script error:', err.response?.data || err.message);
    cleanupAndExit(1);
  }
})();