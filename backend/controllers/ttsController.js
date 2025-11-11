const axios = require('axios');
const googleTTS = require('google-tts-api');

// Synthesize speech using Google Cloud Text-to-Speech via API key
// POST /api/tts/synthesize
// Body: { text: string, voice?: { languageCode, name, ssmlGender }, audioConfig?: { speakingRate, pitch } }
exports.synthesize = async (req, res) => {
  try {
    const { text, voice = {}, audioConfig = {} } = req.body || {};
    if (!text || !text.trim()) {
      return res.status(400).json({ success: false, message: 'Text is required' });
    }

    const apiKey = process.env.GOOGLE_API_KEY;

    // First attempt: official Google Cloud TTS if API key configured
    if (apiKey) {
      try {
        const payload = {
          input: { text },
          voice: {
            languageCode: voice.languageCode || 'en-US',
            name: voice.name || 'en-US-Neural2-F',
            ssmlGender: voice.ssmlGender || 'FEMALE',
          },
          audioConfig: {
            audioEncoding: 'MP3',
            speakingRate: audioConfig.speakingRate || 1.0,
            pitch: audioConfig.pitch || 0.0,
          },
        };
        const url = `https://texttospeech.googleapis.com/v1/text:synthesize?key=${apiKey}`;
        const { data } = await axios.post(url, payload, { headers: { 'Content-Type': 'application/json' } });
        if (data?.audioContent) {
          return res.json({ success: true, audioContent: data.audioContent });
        }
        console.warn('Cloud TTS response without audioContent, falling back');
      } catch (cloudErr) {
        console.error('Cloud TTS error, falling back:', cloudErr.response?.data || cloudErr.message);
      }
    }

    // Fallback: use google-tts-api (Translate TTS) without API key
    try {
      const langCodeRaw = voice.languageCode || 'en-US';
      const lang = (langCodeRaw || 'en').split('-')[0];
      const slow = !!audioConfig.slow;
      const base64 = await googleTTS.getAudioBase64(text, { lang, slow });
      if (!base64 || typeof base64 !== 'string') {
        throw new Error('Fallback TTS returned empty base64');
      }
      return res.json({ success: true, audioContent: base64 });
    } catch (fallbackErr) {
      console.error('Fallback TTS error:', fallbackErr.message);
      return res.status(500).json({ success: false, message: 'TTS synthesize failed' });
    }
  } catch (error) {
    console.error('TTS synthesize error (outer):', error.message);
    res.status(500).json({ success: false, message: 'TTS synthesize failed' });
  }
};