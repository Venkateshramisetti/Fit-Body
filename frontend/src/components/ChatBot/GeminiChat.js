import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { io } from 'socket.io-client';
import { useAuth } from '../../contexts/AuthContext';

// Simple chat UI with text + voice input, streaming display, and TTS playback
const GeminiChat = () => {
  const { currentUser } = useAuth();
  const [messages, setMessages] = useState([]); // {role: 'user'|'assistant', content}
  const [input, setInput] = useState('');
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [connecting, setConnecting] = useState(true);
  const socketRef = useRef(null);
  const recognitionRef = useRef(null);

  // Initialize socket connection
  useEffect(() => {
    const token = currentUser?.token || localStorage.getItem('token');
    if (!token) return;
    const backendUrl = process.env.REACT_APP_WS_URL || 'http://localhost:5002';
    const socket = io(backendUrl, {
      auth: { token },
      transports: ['websocket']
    });
    socketRef.current = socket;

    socket.on('connect', () => setConnecting(false));
    socket.on('chat_stream', (data) => {
      // Append streaming chunk to last assistant message or create new
      setMessages((prev) => {
        const last = prev[prev.length - 1];
        if (last && last.role === 'assistant' && last.streaming) {
          const updated = [...prev];
          updated[updated.length - 1] = { ...last, content: last.content + (data.content || ''), streaming: true };
          return updated;
        }
        return [...prev, { role: 'assistant', content: data.content || '', streaming: true }];
      });
    });
    socket.on('chat_response', async (data) => {
      // Finalize assistant message
      setMessages((prev) => {
        const last = prev[prev.length - 1];
        if (last && last.role === 'assistant' && last.streaming) {
          const updated = [...prev];
          updated[updated.length - 1] = { role: 'assistant', content: data.content || '' };
          return updated;
        }
        return [...prev, { role: 'assistant', content: data.content || '' }];
      });
      // Trigger TTS
      speakText(data.content || '');
    });
    socket.on('error', (err) => {
      console.error('Socket error:', err);
    });

    return () => {
      socket.disconnect();
    };
  }, [currentUser]);

  const sendText = () => {
    if (!input.trim()) return;
    setMessages((prev) => [...prev, { role: 'user', content: input }]);
    socketRef.current?.emit('chat_message', { message: input });
    setInput('');
  };

  // Web Speech API for STT
  const startListening = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      alert('Speech Recognition not supported in this browser.');
      return;
    }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SR();
    recognition.lang = 'en-US';
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.onresult = (event) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        transcript += event.results[i][0].transcript;
      }
      setInput(transcript);
    };
    recognition.onstart = () => setListening(true);
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    recognition.start();
  };

  const stopListening = () => {
    recognitionRef.current?.stop();
    setListening(false);
  };

  // TTS via backend synthesize -> play audio
  const speakText = async (text) => {
    try {
      setSpeaking(true);
      const token = localStorage.getItem('token');
      const apiBase = process.env.REACT_APP_API_URL || 'http://localhost:5002';
      const res = await axios.post(`${apiBase}/api/tts/synthesize`, { text }, {
        headers: { 'x-auth-token': token },
      });
      if (res.data?.audioContent) {
        const audio = new Audio(`data:audio/mp3;base64,${res.data.audioContent}`);
        await audio.play();
      }
    } catch (err) {
      console.error('TTS error:', err);
    } finally {
      setSpeaking(false);
    }
  };

  return (
    <div style={{ maxWidth: 800, margin: '0 auto', padding: 16 }}>
      <h2 style={{margin:'auto'}}>FitBody Chatbot</h2>
      <div style={{ marginBottom: '14px' }}>
        <span>Status: {connecting ? 'Connecting…' : 'Connected'}</span>
      </div>
      <div style={{ boxShadow:'0 0 15px rgba(231, 7, 7, 0.81)', border: '2px solid #c51212', borderRadius: 8, padding: 12, height: 400, overflowY: 'auto', background: '#0707078c' }}>
        {messages.map((m, i) => (
          <div key={i} style={{ marginBottom: 8, textAlign: m.role === 'user' ? 'right' : 'left' }}>
            <div style={{ display: 'inline-block', padding: '8px 12px', borderRadius: 12, background: m.role === 'user' ? '#dd3b3bff' : '#414570ff' }}>
              <strong>{m.role === 'user' ? 'You' : 'AI'}: </strong>
              <span>{m.content}</span>
              {m.streaming && <span style={{ opacity: 0.5 }}> ▋</span>}
            </div>
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type your question…"
          style={{ flex: 1, padding: 10, borderRadius: 8, border: '2px solid #c51212',background: '#0707078c' }}
        />
        <button onClick={sendText} style={{ boxShadow:'0 4px 8px rgba(219, 9, 9, 0.85)',background:'transparent', padding: '10px 16px' }}>Send</button>
        {!listening ? (
          <button onClick={startListening} style={{ boxShadow:'0 4px 8px rgba(219, 9, 9, 0.85)',background:'transparent',padding: '10px 16px' }}>🎤 Speak</button>
        ) : (
          <button onClick={stopListening} style={{boxShadow:'0 4px 8px rgba(219, 9, 9, 0.85)',background:'transparent', padding: '10px 16px' }}>⏹️ Stop</button>
        )}
        <button disabled={speaking} style={{boxShadow:'0 4px 8px rgba(219, 9, 9, 0.85)',background:'transparent', padding: '10px 16px' }}>{speaking ? '🔊 Speaking…' : '🔊 Ready'}</button>
      </div>
    </div>
  );
};

export default GeminiChat;