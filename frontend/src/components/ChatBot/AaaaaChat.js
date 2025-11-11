import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import './AaaaaChat.css';
import { useAuth } from '../../contexts/AuthContext';

const AVAILABLE_MODELS = ['gemini-1.5-pro', 'gemini-1.0-pro'];

const AaaaaChat = () => {
  const { currentUser } = useAuth();
  const agentName = currentUser?.aiAgent?.name || localStorage.getItem('aiAgentName') || 'FitBot';
  const agentGender = currentUser?.aiAgent?.gender || localStorage.getItem('aiAgentGender') || 'female';
  const [messages, setMessages] = useState([]); // { role: 'user'|'model', text }
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [modelName, setModelName] = useState(AVAILABLE_MODELS[0]);
  const scrollerRef = useRef(null);

  // Initialize with just a simple greeting message on component mount
  useEffect(() => {
    // Reset messages and show only a simple greeting
    setMessages([
      { role: 'model', text: `Hi! I'm ${agentName}. How can I help you today?` }
    ]);
    
    setModelName(prev => AVAILABLE_MODELS.find(m => m.toLowerCase() === String(prev || '').trim().toLowerCase()) || AVAILABLE_MODELS[0]);
  }, [agentName]);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages]);

  const sendHttpMessage = async (content) => {
    setLoading(true);
    try {
      const { data } = await axios.post(
        'http://localhost:5000/chat',
        { message: content }
      );
      const text = data?.response || '';
      setMessages(prev => {
        const updated = [...prev];
        const aiIndex = updated.length - 1;
        updated[aiIndex] = { role: 'model', text };
        return updated;
      });
    } catch (e) {
      setError(e?.response?.data?.response || e?.message || 'Request failed');
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async () => {
    setError('');
    const content = input.trim();
    if (!content) return;
    // Add user then placeholder assistant message
    setMessages(prev => [...prev, { role: 'user', text: content }, { role: 'model', text: '' }]);
    setInput('');
    await sendHttpMessage(content);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!loading) sendMessage();
    }
  };

  return (
    <div className="aaaaa-chat-wrapper">
      <div className="container">
        <div className="header">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 2l3 7h7l-5.5 4 2.5 7-6-4-6 4 2.5-7L2 9h7l3-7z" fill="#8aa6ff"/></svg>
          <h1>GenAI Chatbot — {agentName} ({agentGender})</h1>
        </div>
        <div className="notice" style={{ marginBottom: 8 }}>
          Backend handles model selection. Current preference: <code>{modelName}</code>
        </div>
        <div ref={scrollerRef} className="chat">
          {messages.length === 0 && (
            <div className="msg model">Hi! Ask me anything, I reply in real-time.</div>
          )}
          {messages.map((m, i) => (
            <div key={i} className={`msg ${m.role === 'user' ? 'user' : 'model'}`}>{m.text}</div>
          ))}
        </div>
        <div className="inputRow">
          <input
            type="text"
            placeholder="Type your message..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={loading}
          />
          <button onClick={sendMessage} disabled={loading}>
            {loading ? 'Sending…' : 'Send'}
          </button>
        </div>
        <div className="notice">
          Responses are served by the Flask backend at <code>/chat</code>.
          {error && <div style={{ color: '#ff9494', marginTop: 6 }}>{error}</div>}
        </div>
      </div>
    </div>
  );
};

export default AaaaaChat;