const axios = require('axios');
const fs = require('fs');
const path = require('path');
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

    // Connect to socket and send a message
    const socket = io(base, { transports: ['websocket'], auth: { token } });

    const timeout = setTimeout(() => {
      console.error('Test timed out without final response');
      socket.close();
      process.exit(1);
    }, 20000);

    socket.on('connect', () => console.log('Socket connected'));
    socket.on('error', (err) => console.error('Socket error:', err));
    socket.on('chat_stream', (data) => {
      process.stdout.write('[STREAM] ' + (data?.content || '') + '\n');
    });
    socket.on('chat_response', async (data) => {
      clearTimeout(timeout);
      console.log('[FINAL]', data?.content || '');

      // TTS test
      try {
        const ttsRes = await axios.post(
          base + '/api/tts/synthesize',
          { text: data?.content || 'Hello from Fit Body AI' },
          { headers: { 'x-auth-token': token } }
        );
        const audioContent = ttsRes.data?.audioContent;
        if (audioContent) {
          const bytes = Buffer.from(audioContent, 'base64');
          const outPath = path.join(__dirname, 'tts_test_socket.mp3');
          fs.writeFileSync(outPath, bytes);
          console.log('TTS saved to', outPath);
        } else {
          console.log('TTS response without audioContent:', ttsRes.data);
        }
      } catch (ttsErr) {
        console.error('TTS error:', ttsErr.response?.data || ttsErr.message);
      }

      socket.close();
      process.exit(0);
    });

    socket.emit('chat_message', {
      message: 'Hi! Can you suggest a beginner workout plan?',
      meta: { agentName: 'your fitness assistant' }
    });
  } catch (err) {
    console.error('Test script error:', err.response?.data || err.message);
    process.exit(1);
  }
})();