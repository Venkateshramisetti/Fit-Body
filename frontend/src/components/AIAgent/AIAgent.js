import React, { useState, useRef, useEffect, useCallback } from 'react';
import './AIAgent.css';
import { 
  FaTimes, 
  FaMicrophone, 
  FaMicrophoneSlash, 
  FaVolumeUp, 
  FaVolumeMute, 
  FaPaperPlane,
  FaMars,
  FaVenus,
  FaExpandAlt,
  FaRobot,
  FaSync
} from 'react-icons/fa';
import axios from 'axios';
import { io } from 'socket.io-client';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useQuestionnaire } from '../../contexts/QuestionnaireContext';
// Removed questionnaire context for simplified reconfigure flow

// Disable all legacy connections and ensure unique agents per user
const ENABLE_OLD_AGENT_CHAT = false;

const AIAgent = ({ onAssist, onOpenGeminiChat }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [agentGender, setAgentGender] = useState('male');
  const [agentName, setAgentName] = useState('Alex');
  const [messages, setMessages] = useState([]);
  const [userInput, setUserInput] = useState('');
  const [isAssistantTyping, setIsAssistantTyping] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [isConfiguring, setIsConfiguring] = useState(false); // Changed to false by default
  const [configStep, setConfigStep] = useState(1); // 1: gender, 2: name
  const [isReconfiguring, setIsReconfiguring] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  
  const messagesEndRef = useRef(null);
  const recognitionRef = useRef(null);
  const socketRef = useRef(null);
  // Keep-alive flag to auto-restart recognition unless user explicitly stops
  const keepAliveRef = useRef(false);
  const { currentUser } = useAuth();
  const { startQuestionnaire } = useQuestionnaire();
  // Questionnaire disabled during reconfigure
  const navigate = useNavigate();
  const voicesRef = useRef([]);
  const messageInputRef = useRef(null);
  const chatWindowRef = useRef(null);
  const voiceSendScheduledRef = useRef(false);
  const lastVoiceTranscriptRef = useRef('');

  // Display name should be 'Your Agent' when user is not logged in
  const displayAgentName = currentUser ? agentName : 'Your Agent';

  // Enhanced TTS function with better voice selection (supports gender override)
  const speakText = useCallback((text, options = {}) => {
    // Do not speak if user is actively typing
    if (isAssistantTyping) return;
    if ('speechSynthesis' in window && !isMuted) {
      // Cancel any ongoing speech
      window.speechSynthesis.cancel();
      // Ensure speech engine is active
      try { window.speechSynthesis.resume(); } catch {}
      
      // Clean text for better speech (remove URLs, code blocks, etc.)
      const cleanText = text
        .replace(/https?:\/\/\S+/g, 'URL link')
        .replace(/```[\s\S]*?```/g, 'code snippet')
        .replace(/`([^`]+)`/g, '$1');
      
      const utterance = new SpeechSynthesisUtterance(cleanText);
      
      // Resolve gender: use override first, fallback to current agentGender
      const effectiveGender = (options && options.gender) ? options.gender : agentGender;
      
      // Optimize speech parameters
      utterance.rate = 1.0;
      utterance.pitch = effectiveGender === 'female' ? 1.1 : 0.9;
      utterance.volume = 1.0;
      utterance.lang = 'en-US';
      
      // Get available voices (cached) and select the best one
      const voices = voicesRef.current.length ? voicesRef.current : window.speechSynthesis.getVoices();
      
      // First try to find a high-quality voice
      let preferredVoice = voices.find(voice => {
        const voiceName = voice.name.toLowerCase();
        const isEnglish = (voice.lang || '').toLowerCase().startsWith('en');
        const isPreferred = voiceName.includes('neural') || 
                           voiceName.includes('premium') || 
                           voiceName.includes('enhanced');
        const matchesGender = effectiveGender === 'female' 
          ? voiceName.includes('female') || voiceName.includes('woman')
          : voiceName.includes('male') || voiceName.includes('man');
        return isPreferred && matchesGender && isEnglish;
      });
      
      // Fallback to any gender-matching voice
      if (!preferredVoice) {
        preferredVoice = voices.find(voice => {
          const voiceName = voice.name.toLowerCase();
          const isEnglish = (voice.lang || '').toLowerCase().startsWith('en');
          return isEnglish && (effectiveGender === 'female' 
            ? voiceName.includes('female') || voiceName.includes('woman')
            : voiceName.includes('male') || voiceName.includes('man'));
        });
      }
      
      // Final fallback to any available English voice
      if (!preferredVoice) {
        preferredVoice = voices.find(v => (v.lang || '').toLowerCase().startsWith('en')) || voices[0];
      }
      if (preferredVoice) utterance.voice = preferredVoice;
      
      // Add event listeners for better control
      utterance.onstart = () => console.log('TTS started');
      utterance.onend = () => console.log('TTS ended');
      utterance.onerror = (e) => console.error('TTS error:', e);
      
      // Speak the text
      window.speechSynthesis.speak(utterance);
    }
  }, [isMuted, agentGender, isAssistantTyping]);

  // Preload and cache voices so TTS works reliably
  useEffect(() => {
    if (!('speechSynthesis' in window)) return;
    const loadVoices = () => {
      const v = window.speechSynthesis.getVoices();
      if (v && v.length) {
        voicesRef.current = v;
      }
    };
    loadVoices();
    try {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    } catch {}
    return () => {
      try { window.speechSynthesis.onvoiceschanged = null; } catch {}
    };
  }, []);

  // Global wake listener hook: open agent and start listening when event fired
  useEffect(() => {
    const onWake = () => {
      setIsOpen(true);
      const greet = `Yes, I'm here. How can I help?`;
      setMessages(prev => [...prev, { text: greet, isUser: false, timestamp: new Date() }]);
      if (!isMuted) speakText(greet);
      // Force-start recognition on wake; handle already-started errors gracefully
      setTimeout(() => {
        try {
          if (recognitionRef.current) {
            keepAliveRef.current = true;
            try {
              recognitionRef.current.start();
            } catch (e) {
              const msg = String(e?.message || '').toLowerCase();
              if (!msg.includes('already')) {
                console.warn('Start on wake failed:', e);
              }
            }
            setIsListening(true);
            window.__aiAgentListening = true;
          }
        } catch {}
      }, 250);
    };
    window.addEventListener('ai-wake', onWake);
    return () => window.removeEventListener('ai-wake', onWake);
  }, [isMuted, speakText]);

  // Initialize speech recognition and keep handlers updated with latest deps
  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      
      // Create a new recognition instance only if it doesn't exist
      if (!recognitionRef.current) {
        recognitionRef.current = new SpeechRecognition();
        recognitionRef.current.continuous = true; // Keep recognition running continuously
        recognitionRef.current.interimResults = true;
        recognitionRef.current.lang = 'en-US';
      }

      // Always update these handlers to reflect the latest state and props
      recognitionRef.current.onerror = (event) => {
        console.log('Speech recognition error:', event.error);
        if (event.error === 'not-allowed') {
          keepAliveRef.current = false;
          window.__aiAgentListening = false;
          setUserInput('Microphone permission denied. Please type your message instead.');
        } else {
          // Attempt recovery if keep-alive is enabled
          if (keepAliveRef.current) {
            try {
              setTimeout(() => {
                try {
                  recognitionRef.current && recognitionRef.current.start();
                  setIsListening(true);
                  window.__aiAgentListening = true;
                } catch (e) {
                  console.warn('Auto-restart after error failed:', e?.message || e);
                  setIsListening(false);
                  window.__aiAgentListening = false;
                }
              }, 250);
            } catch {}
          }
        }
        // Reflect listening state
        if (!keepAliveRef.current) {
          setIsListening(false);
          window.__aiAgentListening = false;
        }
      };

      recognitionRef.current.onend = () => {
        console.log('Speech recognition ended');
        if (keepAliveRef.current) {
          try {
            setTimeout(() => {
              try {
                recognitionRef.current.start();
                setIsListening(true);
                window.__aiAgentListening = true;
              } catch (e) {
                console.error('Error auto-restarting recognition:', e);
                setIsListening(false);
                window.__aiAgentListening = false;
              }
            }, 250);
          } catch {}
        } else {
          setIsListening(false);
          window.__aiAgentListening = false;
        }
      };

      // Update onresult handler to reflect latest agentName/isMuted/speakText
      recognitionRef.current.onresult = (event) => {
        const lastResultIndex = event.results.length - 1;
        const isFinal = !!event.results[lastResultIndex].isFinal;
        const transcript = event.results[lastResultIndex][0].transcript;
        // Do NOT populate the text input with transcript; keep placeholder only
        lastVoiceTranscriptRef.current = transcript;
        const lower = transcript.toLowerCase().trim();
        
        // Wake phrase detection
        const wakePhrase = `hey ${agentName.toLowerCase()}`;
        const helloPhrase = `hello ${agentName.toLowerCase()}`;
        
        // Stop command detection
        const stopPhrase = `stop ${agentName.toLowerCase()}`;
        
        // Keyword-based navigation (match anywhere in a sentence)
        const goHomeCmd = /\bhome(?:\s*page)?\b/;
        const goToWorkoutCmd = /\bworkouts?\b|\bworkout\s*plan\b/;
        const goToProfileCmd = /\bmy\s*profile\b|\bprofile\b/;
        const goToContactCmd = /\bcontact\b/;
        const goToAboutCmd = /\babout\b/;
        const goToNotesCmd = /\bnotes?\b/;
        const goToYogaCmd = /\byoga\b/;
        const goToDietCmd = /\bdiet\b|\bmeals?\b/;
        
        if (lower.includes(wakePhrase) || lower.includes(helloPhrase)) {
          setIsOpen(true);
          const greet = `Yes, I'm here. How can I help?`;
          setMessages(prev => [...prev, { text: greet, isUser: false, timestamp: new Date() }]);
          if (!isMuted) speakText(greet);
        } else if (lower.includes(stopPhrase)) {
          const stopMsg = `Okay, I'll stop now.`;
          setMessages(prev => [...prev, { text: stopMsg, isUser: false, timestamp: new Date() }]);
          if (!isMuted) speakText(stopMsg);
          keepAliveRef.current = false;
          if (recognitionRef.current) {
            try { recognitionRef.current.stop(); } catch (error) { console.error('Error stopping recognition:', error); }
            setIsListening(false);
            window.__aiAgentListening = false;
          }
          setTimeout(() => setIsOpen(false), 2000);
        } else if (goHomeCmd.test(lower)) {
          const navMsg = `Taking you to the home page.`;
          setMessages(prev => [...prev, { text: navMsg, isUser: false, timestamp: new Date() }]);
          if (!isMuted) speakText(navMsg);
          setTimeout(() => navigate('/home'), 1200);
        } else if (goToWorkoutCmd.test(lower)) {
          const navMsg = `Opening your workout options.`;
          setMessages(prev => [...prev, { text: navMsg, isUser: false, timestamp: new Date() }]);
          if (!isMuted) speakText(navMsg);
          // Route to goals selection where users choose their plan
          setTimeout(() => navigate('/goals'), 1200);
        } else if (goToProfileCmd.test(lower)) {
          const navMsg = `Taking you to your profile.`;
          setMessages(prev => [...prev, { text: navMsg, isUser: false, timestamp: new Date() }]);
          if (!isMuted) speakText(navMsg);
          setTimeout(() => navigate('/profile'), 1200);
        } else if (goToContactCmd.test(lower)) {
          const navMsg = `Taking you to the contact page.`;
          setMessages(prev => [...prev, { text: navMsg, isUser: false, timestamp: new Date() }]);
          if (!isMuted) speakText(navMsg);
          setTimeout(() => navigate('/contact'), 1200);
        } else if (goToAboutCmd.test(lower)) {
          const navMsg = `Opening the about page.`;
          setMessages(prev => [...prev, { text: navMsg, isUser: false, timestamp: new Date() }]);
          if (!isMuted) speakText(navMsg);
          setTimeout(() => navigate('/about'), 1200);
        } else if (goToNotesCmd.test(lower)) {
          const navMsg = `Showing your notes.`;
          setMessages(prev => [...prev, { text: navMsg, isUser: false, timestamp: new Date() }]);
          if (!isMuted) speakText(navMsg);
          setTimeout(() => navigate('/notes'), 1200);
        } else if (goToYogaCmd.test(lower)) {
          const navMsg = `Opening yoga section.`;
          setMessages(prev => [...prev, { text: navMsg, isUser: false, timestamp: new Date() }]);
          if (!isMuted) speakText(navMsg);
          setTimeout(() => navigate('/yoga'), 1200);
        } else if (goToDietCmd.test(lower)) {
          const navMsg = `Showing your meals and diet.`;
          setMessages(prev => [...prev, { text: navMsg, isUser: false, timestamp: new Date() }]);
          if (!isMuted) speakText(navMsg);
          setTimeout(() => navigate('/meals'), 1200);
        } else if (isOpen) {
          if (isListening) {
            // Only act on final result once
            if (isFinal) {
              const cleaned = transcript.trim();
              // Put transcript in input for visibility
              setUserInput(cleaned);
              // Temporarily stop recognition; it will auto-restart via onend if keepAlive is enabled
              try { recognitionRef.current && recognitionRef.current.stop(); } catch {}
              setIsListening(false);
              // Auto-send once if not configuring and we have text
              const shouldAutoSend = cleaned.length >= 2;
              if (shouldAutoSend && !isConfiguring && !voiceSendScheduledRef.current) {
                voiceSendScheduledRef.current = true;
                try {
                  handleSendMessage(cleaned);
                } catch (err) {
                  console.error('Error auto-sending voice input:', err);
                } finally {
                  setTimeout(() => { voiceSendScheduledRef.current = false; }, 400);
                }
              }
            }
          }
        }
      };
      
      // Cleanup function
      return () => {
        if (recognitionRef.current) {
          keepAliveRef.current = false;
          if (isListening) {
            try {
              recognitionRef.current.stop();
            } catch (error) {
              console.error('Error stopping recognition on cleanup:', error);
            }
          }
        }
      };
    }
  }, [agentName, isMuted, speakText, navigate, isListening, isConfiguring]);

  // Load saved configuration (prefer backend if available, fallback to localStorage)
// Reset chat history on every login but preserve name and gender
useEffect(() => {
  // Reset messages on component mount (every login)
  setMessages([]);
  
  // Check if we should open chatbot immediately after signup
  const openChatbotImmediately = localStorage.getItem('openChatbotImmediately') === 'true';
  if (openChatbotImmediately) {
    setIsOpen(true);
    localStorage.removeItem('openChatbotImmediately');
    // Start with configuration mode
    setIsConfiguring(true);
    setConfigStep(1);
    return;
  }
  
  // Load mute preference from localStorage
  const savedMuteState = localStorage.getItem('aiAgentMuted');
  if (savedMuteState !== null) {
    setIsMuted(savedMuteState === 'true');
  }
  
  const savedGender = localStorage.getItem('aiAgentGender');
  const savedName = localStorage.getItem('aiAgentName');
  const savedConfigured = localStorage.getItem('aiAgentConfigured');

  // If logged in and backend has agent config, use it
  if (currentUser?.aiAgent?.name && currentUser?.aiAgent?.gender) {
    setAgentGender(currentUser.aiAgent.gender);
    setAgentName(currentUser.aiAgent.name);
    setIsConfiguring(false);

    // Store in localStorage for future use
    localStorage.setItem('aiAgentGender', currentUser.aiAgent.gender);
    localStorage.setItem('aiAgentName', currentUser.aiAgent.name);
    localStorage.setItem('aiAgentConfigured', 'true');
    return;
  }

  // Else fallback to localStorage config
  if (savedConfigured === 'true' && savedGender && savedName) {
    setAgentGender(savedGender);
    setAgentName(savedName);
    setIsConfiguring(false);
  }
  
  // Don't load chat history - reset for every login
}, [currentUser, isConfiguring]);

// Only greet once after onboarding submission
useEffect(() => {
  const shouldGreet = localStorage.getItem('greetAfterOnboarding') === 'true';
  if (shouldGreet) {
    const greetText = currentUser?.name ? `Hey, ${currentUser.name}` : 'Hey';
    setMessages(prev => [...prev, { text: greetText, isUser: false, timestamp: new Date() }]);
    const genderOverride = localStorage.getItem('aiAgentGender') || agentGender || currentUser?.aiAgent?.gender;
    if (!isMuted) speakText(greetText, { gender: genderOverride });
    localStorage.removeItem('greetAfterOnboarding');
  }
}, [currentUser, agentGender, isMuted]);

// Clear chat history on login but preserve agent details
useEffect(() => {
  const loginEvent = localStorage.getItem('userJustLoggedIn');
  if (loginEvent === 'true') {
    // Clear chat history without greeting
    setMessages([]);
    localStorage.removeItem('userJustLoggedIn');
  }
}, [agentName, agentGender]);

  // Auto-open configuration on first-time setup when user is authenticated or after signup
  useEffect(() => {
    const isConfigured = localStorage.getItem('aiAgentConfigured') === 'true' || !!currentUser?.aiAgent?.name;
    const isNewSignup = localStorage.getItem('newSignup') === 'true';
    
    // Only prompt for agent setup on first signup, not on subsequent logins
    if ((currentUser && isConfiguring && !isConfigured && !isOpen && !localStorage.getItem('aiAgentName')) || isNewSignup) {
      const timer = setTimeout(() => {
        setIsOpen(true);
        // Clear the newSignup flag after opening
        if (isNewSignup) {
          localStorage.removeItem('newSignup');
        }
      }, 600);
      return () => clearTimeout(timer);
    }
  }, [currentUser, isConfiguring, isOpen]);

  // Scroll to bottom when messages change and save to localStorage
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    
    // Save messages to localStorage for persistence across interfaces
    if (messages.length > 0) {
      localStorage.setItem('aiChatHistory', JSON.stringify(messages));
    }
  }, [messages]);
  
  // Clear chat history on login but preserve agent details
  useEffect(() => {
    const loginEvent = localStorage.getItem('userJustLoggedIn');
    if (loginEvent === 'true') {
      // Clear chat history without greeting
      setMessages([]);
      // Remove the login flag
      localStorage.removeItem('userJustLoggedIn');
    }
  }, [agentName, agentGender]);

  // Initialize Socket.IO when chat opens and configuration is done
  useEffect(() => {
    if (!ENABLE_OLD_AGENT_CHAT) {
      return;
    }
    if (isOpen && !isConfiguring && currentUser?.token && !socketRef.current) {
      const backendUrl = process.env.REACT_APP_WS_URL || 'http://localhost:5001';
      const token = currentUser.token || localStorage.getItem('token');
      try {
        socketRef.current = io(backendUrl, {
          auth: { token },
          transports: ['websocket']
        });

        socketRef.current.on('connect', () => {
          // Optionally notify connection
          setMessages(prev => [...prev, { text: `${agentName} connected. Ask me anything!`, isUser: false, timestamp: new Date() }]);
        });

        socketRef.current.on('chat_response', (payload) => {
          const text = payload?.content || payload?.response || 'I am here to help with your fitness journey!';
          setIsAssistantTyping(false);
          setMessages(prev => {
            const last = prev[prev.length - 1];
            if (last && last.isUser === false && last.streaming === true) {
              const updated = [...prev];
              updated[updated.length - 1] = {
                ...last,
                text: text,
                streaming: false,
                timestamp: new Date()
              };
              return updated;
            }
            return [...prev, { text, isUser: false, timestamp: new Date() }];
          });
          if (!isMuted) speakText(text);
          if (onAssist) onAssist(text);
        });

        // Stream partial tokens as they arrive
        socketRef.current.on('chat_stream', (payload) => {
          const chunk = payload?.content || '';
          if (!chunk) return;
          
          // Store complete message for TTS when stream ends
          if (payload.isLastChunk) {
            setMessages(prev => {
              const last = prev[prev.length - 1];
              if (last && last.isUser === false && last.streaming === true) {
                const completeText = (last.text || '') + chunk;
                const updated = [...prev];
                updated[updated.length - 1] = {
                  ...last,
                  text: completeText,
                  streaming: false,
                  timestamp: new Date()
                };
                
                // Speak the complete message when stream ends
                if (!isMuted) speakText(completeText);
                
                return updated;
              }
              const newText = chunk;
              if (!isMuted) speakText(newText);
              return [...prev, { text: newText, isUser: false, timestamp: new Date(), streaming: false }];
            });
          } else {
            // Regular streaming update without speaking
            setMessages(prev => {
              const last = prev[prev.length - 1];
              if (last && last.isUser === false && last.streaming === true) {
                const updated = [...prev];
                updated[updated.length - 1] = {
                  ...last,
                  text: (last.text || '') + chunk,
                  streaming: true,
                  timestamp: new Date()
                };
                return updated;
              }
              return [...prev, { text: chunk, isUser: false, timestamp: new Date(), streaming: true }];
            });
          }
        });

        socketRef.current.on('error', (err) => {
          setIsAssistantTyping(false);
          setMessages(prev => [...prev, { text: err?.message || 'Connection error. Please try again.', isUser: false, timestamp: new Date() }]);
        });

        socketRef.current.on('connect_error', (err) => {
          setIsAssistantTyping(false);
          setMessages(prev => [...prev, { text: `Connection failed: ${err.message}`, isUser: false, timestamp: new Date() }]);
        });
      } catch (e) {
        setMessages(prev => [...prev, { text: 'Unable to initialize real-time chat. Falling back to HTTP.', isUser: false, timestamp: new Date() }]);
      }
    }

    // Cleanup when chat closes
    return () => {
      if (!ENABLE_OLD_AGENT_CHAT) return;
      if (!isOpen && socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, [isOpen, isConfiguring, currentUser, agentName, isMuted, onAssist, speakText]);

  // Handle configuration steps
  const handleConfigSubmit = () => {
    if (configStep === 1) {
      // Gender selected, move to name selection
      setConfigStep(2);
      setMessages(prev => [...prev, { 
        text: "Great! Now, what would you like to call me?", 
        isUser: false, 
        timestamp: new Date() 
      }]);
    } else if (configStep === 2) {
      // Name entered, complete agent configuration
      if (agentName.trim().length < 2) {
        // Show error for invalid name
        setMessages(prev => [...prev, { 
          text: "Please enter a valid name with at least 2 characters.", 
          isUser: false, 
          timestamp: new Date() 
        }]);
        return;
      }
      
      // Save configuration with consistent naming
      localStorage.setItem('aiAgentGender', agentGender);
      localStorage.setItem('aiAgentName', agentName);
      localStorage.setItem('aiAgentConfigured', 'true');
      
      // For backward compatibility
      localStorage.setItem('agentGender', agentGender);
      localStorage.setItem('agentName', agentName);
      localStorage.setItem('agentConfigured', 'true');
      
      // Update backend config; trigger onboarding only for first-time setup
      if (currentUser?.token) {
        const token = currentUser.token;
        axios.put('/api/chatbot/agent', {
          gender: agentGender,
          name: agentName
        }, {
          headers: { 'x-auth-token': token }
        }).then(res => {
          try {
            const redirectToOnboarding = !!res?.data?.redirectToOnboarding;
            if (redirectToOnboarding) {
              // Close chat then start onboarding questionnaire overlay
              setIsOpen(false);
              setTimeout(() => {
                startQuestionnaire();
              }, 600);
            }
          } catch (e) {
            console.warn('Error handling onboarding redirect flag:', e?.message || e);
          }
        }).catch(err => console.error('Failed to update agent config:', err));
      }

      const confirmMsg = 'Assistant settings updated.';
      setMessages(prev => [...prev, { text: confirmMsg, isUser: false, timestamp: new Date() }]);

      // Finish configuration without onboarding flow
      setIsConfiguring(false);
      setIsReconfiguring(false);
    }
  };
  
  // Reset agent configuration if needed
  // Removed old reset function (unused)

  // Open embedded external chatbot (aaaaa) inside app
  const openExternalChat = useCallback(() => {
    try {
      // If onOpenGeminiChat prop is provided, use it instead of navigation
      if (onOpenGeminiChat) {
        onOpenGeminiChat();
        setIsOpen(false);
      } else {
        // Fallback to navigation if prop is not provided
        navigate('/GeminiChat');
        setIsOpen(false);
      }
    } catch (e) {
      console.warn('Failed to open external chat:', e?.message || e);
    }
  }, [navigate, onOpenGeminiChat]);

  // Format a workout plan into a concise chat-friendly summary
  const formatPlanForAnnouncement = useCallback((planObj) => {
    try {
      if (!planObj) return 'Your personalized workout plan is ready.';
      const goal = planObj.goalType ? `Goal: ${planObj.goalType}. ` : '';
      const days = Array.isArray(planObj.workoutPlan) ? planObj.workoutPlan : [];
      let lines = [];
      if (days.length > 0) {
        for (const day of days) {
          const dayName = day.day || 'Day';
          const exs = Array.isArray(day.exercises) ? day.exercises : [];
          const parts = exs.map((ex) => {
            const name = ex.name || ex.exerciseName || 'Exercise';
            const sets = ex.sets != null ? ex.sets : (ex.recommendedSets || '-');
            const reps = ex.reps != null ? ex.reps : (ex.recommendedReps || '-');
            return `${name} ${sets}x${reps}`;
          });
          if (parts.length) lines.push(`- ${dayName}: ${parts.join(', ')}`);
        }
      } else if (Array.isArray(planObj.exercises)) {
        // Fallback: older schema with flat exercises list
        const grouped = {};
        for (const ex of planObj.exercises) {
          const day = ex.day || 'Day';
          const name = ex.exerciseName || ex.name || 'Exercise';
          const sets = ex.sets != null ? ex.sets : (ex.recommendedSets || '-');
          const reps = ex.reps != null ? ex.reps : (ex.recommendedReps || '-');
          grouped[day] = grouped[day] || [];
          grouped[day].push(`${name} ${sets}x${reps}`);
        }
        for (const day of Object.keys(grouped)) {
          lines.push(`- ${day}: ${grouped[day].join(', ')}`);
        }
      }
      const header = `${goal}Here’s your weekly split and day-wise exercises:`;
      return [header, ...lines].join('\n');
    } catch (e) {
      console.warn('Failed to format plan for announcement:', e);
      return 'Your personalized workout plan is ready.';
    }
  }, []);

  // Announce plan in chat if saved in localStorage; optionally open agent
  useEffect(() => {
    const maybeAnnouncePlan = () => {
      try {
        const planJson = localStorage.getItem('latestWorkoutPlan');
        const openFlag = localStorage.getItem('openAgentForPlan') === 'true';
        if (!planJson) return;
        const planObj = JSON.parse(planJson);
        const planId = planObj._id || planObj.id || `${planObj.weekNumber || ''}-${planObj.goalType || ''}`;
        const announcedId = localStorage.getItem('aiPlanAnnouncedId');
        if (announcedId && announcedId === String(planId)) return;
        if (openFlag) setIsOpen(true);
        if (!isConfiguring) {
          const summary = formatPlanForAnnouncement(planObj);
          setMessages(prev => [...prev, { text: summary, isUser: false, timestamp: new Date() }]);
          if (!isMuted) speakText(summary);
          localStorage.setItem('aiPlanAnnouncedId', String(planId));
          localStorage.removeItem('openAgentForPlan');
        }
      } catch (e) {
        console.warn('Error announcing plan:', e);
      }
    };

    // Run once on mount/open state change
    maybeAnnouncePlan();

    // Listen for storage updates (plan saved by other components)
    const onStorage = (e) => {
      if (e.key === 'latestWorkoutPlan' || e.key === 'openAgentForPlan') {
        maybeAnnouncePlan();
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [isConfiguring, isMuted, speakText, formatPlanForAnnouncement]);

  // Close chat when clicking outside the chat window
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!isOpen) return;
      const chatEl = chatWindowRef.current;
      if (!chatEl) return;
      const clickedInsideChat = chatEl.contains(e.target);
      const clickedAgentIcon = e.target.closest?.('.ai-agent-icon');
      const clickedExpandBtn = e.target.closest?.('.expand-chat-btn');
      if (!clickedInsideChat && !clickedAgentIcon && !clickedExpandBtn) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const handleSendMessage = async (overrideText) => {
    // Stop any ongoing TTS when sending a message
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    // Remove the "Voice is recording..." placeholder if present
    let messageToSend = typeof overrideText === 'string' ? overrideText : userInput;
    if (messageToSend.includes('🎤 Voice is recording...')) {
      messageToSend = messageToSend.replace('🎤 Voice is recording...', '').trim();
    }
    
    if (!messageToSend.trim()) return;
    
    // Create a new message object
    const newMessage = {
      text: messageToSend,
      isUser: true,
      timestamp: new Date()
    };
  
    // Only add the message if it wasn't already added by voice input
  setMessages(prev => {
    const last = prev.length ? prev[prev.length - 1] : null;
    if (!last || last.isUser === false || last.text !== messageToSend) {
      return [...prev, newMessage];
    }
    return prev;
  });
    
    const inputValue = messageToSend.trim();
    setUserInput('');
    setIsAssistantTyping(true);
    
    // Always stop recognition when sending a message
    let wasListening = isListening;
    if (recognitionRef.current && isListening) {
      try {
        recognitionRef.current.stop();
        setIsListening(false);
      } catch (error) {
        console.error('Error stopping recognition before sending message:', error);
      }
    }
  
    // If configuring, handle configuration steps
    if (isConfiguring) {
      if (configStep === 2) {
        setAgentName(inputValue);
        handleConfigSubmit();
      } else {
        await sendViaHttp(newMessage.text);
      }
      
      // Restart recognition if it was previously active
      if (wasListening) {
        setTimeout(() => {
          try {
            if (recognitionRef.current && !isListening) {
              recognitionRef.current.start();
              setIsListening(true);
            }
          } catch (error) {
            console.error('Error restarting recognition after configuration:', error);
          }
        }, 300);
      }
      return;
    }
  
    await sendViaHttp(newMessage.text);
  
    // Do not auto-restart voice recognition after sending
  };

  const sendViaHttp = async (messageText) => {
    try {
      const flaskUrl = process.env.REACT_APP_FLASK_URL || 'http://localhost:5000';
      const response = await axios.post(`${flaskUrl}/chat`, {
        message: messageText
      });
      setTimeout(() => {
        setIsAssistantTyping(false);
        const text = response.data?.response || "I'm here to help with your fitness journey! Could you tell me more about what you're looking for?";
        setMessages(prev => [...prev, { text, isUser: false, timestamp: new Date() }]);
        if (!isMuted) speakText(text);
        if (onAssist) onAssist(text);
        // Do not auto-start voice recognition after response
      }, 300);
    } catch (error) {
      console.error('Error sending message:', error);
      setTimeout(() => {
        setIsAssistantTyping(false);
        const fallback = "I'm having trouble connecting right now, but I'm still here to help! What fitness goals are you working on?";
        setMessages(prev => [...prev, { text: fallback, isUser: false, timestamp: new Date() }]);
        if (!isMuted) speakText(fallback);
        // Do not auto-start voice recognition after error
      }, 300);
    }
  };

  // speakText moved above and memoized

  const startListening = () => {
    if (recognitionRef.current && !isListening) {
      try {
        // Ensure the chat is visible and ready
        setIsOpen(true);
        // Clear any existing text in the input field before starting recognition
        setUserInput('🎤 Voice is recording...');
        keepAliveRef.current = true;
        recognitionRef.current.start();
        setIsListening(true);
        window.__aiAgentListening = true;
        voiceSendScheduledRef.current = false;
        
        // Add notification message for recording state
        setMessages(prev => [...prev, { 
          text: `🎤 Listening for commands. Try 'home page', 'workouts', or 'profile'.`, 
          isUser: false, 
          timestamp: new Date(),
          isSystemMessage: true
        }]);
        
        console.log("Voice input activated via mic button");
      } catch (error) {
        console.error("Error starting voice recognition:", error);
        // Show fallback message if speech recognition fails
        setUserInput('Voice recognition not available. Please type your message.');
        
        // If already started, stop and restart
        const msg = String(error?.message || '').toLowerCase();
        if (msg.includes('already started')) {
          try {
            recognitionRef.current.stop();
            setTimeout(() => {
              // Clear any existing text before restarting
              setIsOpen(true);
              setUserInput('🎤 Voice is recording...');
              keepAliveRef.current = true;
              recognitionRef.current.start();
              setIsListening(true);
              window.__aiAgentListening = true;
              voiceSendScheduledRef.current = false;
              setMessages(prev => [...prev, { 
                text: `🎤 Listening for commands. Try 'home page', 'workouts', or 'profile'.`, 
                isUser: false, 
                timestamp: new Date(),
                isSystemMessage: true
              }]);
              
              console.log("Voice input restarted after already-started error");
            }, 150);
          } catch (e) {
            console.error("Error restarting voice recognition:", e);
            setUserInput('Voice recognition not available. Please type your message.');
            window.__aiAgentListening = false;
            setIsListening(false);
          }
        }
      }
    }
  };

  const stopListening = () => {
    if (recognitionRef.current && isListening) {
      try {
        keepAliveRef.current = false;
        recognitionRef.current.stop();
        setIsListening(false);
        window.__aiAgentListening = false;
        
        // Show a notification that voice is deactivated
        setMessages(prev => [...prev, { 
          text: `Voice recognition deactivated.`, 
          isUser: false, 
          timestamp: new Date(),
          isSystemMessage: true
        }]);
        console.log("Voice recognition stopped");
      } catch (error) {
        console.error("Error stopping voice recognition:", error);
        // Force the state to reflect that it's not listening
        setIsListening(false);
        window.__aiAgentListening = false;
      }
    }
  };

  const resetConfiguration = () => {
    setIsReconfiguring(true);
    setIsConfiguring(true);
    setConfigStep(1);
    setMessages([]);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (isConfiguring && configStep === 2) {
        handleConfigSubmit();
      } else if (!isConfiguring) {
        handleSendMessage();
      }
    }
  };

  // Refresh chat: clear current messages and show a fresh greeting
  const refreshChat = () => {
    try {
      // Stop any ongoing speech
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      setIsAssistantTyping(false);
      // Do not auto-greet on refresh; just clear chat
      setMessages([]);
    } catch (e) {
      console.warn('Failed to refresh chat:', e?.message || e);
    }
  };

  return (
    <div className={`ai-agent-container ${isExpanded ? 'expanded' : ''}`}>
      {/* AI Agent Icon */}
      <button 
        className="ai-agent-icon"
        onClick={() => {
          if (isOpen) {
            setIsOpen(false);
          } else {
            setIsOpen(true);
          }
        }}
        aria-label="Open AI Assistant"
      >
        <FaRobot className="robot-icon" />
      </button>
      
      {isOpen && (
        <button 
          className="expand-chat-btn"
          onClick={() => setIsExpanded(!isExpanded)}
          aria-label="Expand chat"
        >
          <FaExpandAlt />
        </button>
      )}

      {/* Chat Window */}
      {isOpen && (
        <div ref={chatWindowRef} className="ai-chat-window open">
          {/* Header */}
          <div className="ai-chat-header">
            <div className="ai-agent-info">
              <div className={`ai-avatar ${agentGender}`}>
                {agentGender === 'male' ? <FaMars /> : <FaVenus />}
              </div>
              <div className="ai-details">
                <h4>{isConfiguring ? 'AI Setup' : displayAgentName}</h4>
                <span>{isConfiguring ? 'Let\'s get started' : `${agentGender} AI Assistant`}</span>
              </div>
            </div>
            <div className="ai-controls">
              <button 
                className="control-btn"
                onClick={openExternalChat}
                title="Open Chatbot"
              >
                <FaRobot />
              </button>
              <button 
                className="control-btn"
                onClick={refreshChat}
                title="Refresh Chat"
              >
                <FaSync />
              </button>
              <button 
                className="control-btn"
                onClick={() => {
                  const newMuteState = !isMuted;
                  setIsMuted(newMuteState);
                  
                  if (newMuteState) {
                    // Cancel any ongoing speech when muted
                    window.speechSynthesis.cancel();
                    
                    // Add system message about muting
                    setMessages(prev => [...prev, { 
                      text: `Voice output is now muted.`, 
                      isUser: false, 
                      timestamp: new Date(),
                      isSystemMessage: true
                    }]);
                  } else {
                    // Add system message about unmuting and speak a confirmation
                    const confirmMessage = `Voice output is now active.`;
                    setMessages(prev => [...prev, { 
                      text: confirmMessage, 
                      isUser: false, 
                      timestamp: new Date(),
                      isSystemMessage: true
                    }]);
                    
                    // Speak the confirmation message using configured gender
                    setTimeout(() => {
                      const genderOverride = localStorage.getItem('aiAgentGender') || agentGender;
                      if (!isMuted) speakText(confirmMessage, { gender: genderOverride });
                    }, 300);
                  }
                  
                  // Save mute preference to localStorage
                  localStorage.setItem('aiAgentMuted', newMuteState.toString());
                }}
                title={isMuted ? 'Unmute' : 'Mute'}
              >
                {isMuted ? <FaVolumeMute /> : <FaVolumeUp />}
              </button>
              <button 
                className="control-btn"
                onClick={() => {
                  setIsOpen(false);
                }}
                title="Close"
              >
                <FaTimes />
              </button>
            </div>
          </div>

          {/* Locked state when user is not authenticated */}
          {!currentUser && (
            <div className="ai-config-container">
              <div className="config-step">
                <h3>Agent Locked</h3>
                <p>Get a user account to use this Agent.</p>
                <div className="gender-selection">
                  <button
                    className="config-submit-btn"
                    onClick={() => { setIsOpen(false); navigate('/signup'); }}
                  >
                    Sign Up
                  </button>
                  <button
                    className="config-submit-btn"
                    onClick={() => { setIsOpen(false); navigate('/login'); }}
                  >
                    Login
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Agent configuration UI */}
          {currentUser && isConfiguring && (
            <div className="ai-config-container">
              {configStep === 1 && (
                <div className="config-step">
                  <h3>Choose Assistant Gender</h3>
                  <div className="gender-selection">
                    <button 
                      className={`gender-btn ${agentGender === 'male' ? 'selected' : ''}`}
                      onClick={() => setAgentGender('male')}
                    >
                      <FaMars className="gender-icon" />
                      <span>Male</span>
                    </button>
                    <button 
                      className={`gender-btn ${agentGender === 'female' ? 'selected' : ''}`}
                      onClick={() => setAgentGender('female')}
                    >
                      <FaVenus className="gender-icon" />
                      <span>Female</span>
                    </button>
                  </div>
                  <button className="config-submit-btn" onClick={handleConfigSubmit}>
                    Continue
                  </button>
                </div>
              )}
              
              {configStep === 2 && (
                <div className="config-step">
                  <h3>Name Your Assistant</h3>
                  <p>What would you like to call me?</p>
                  <div>
                    <input
                      type="text"
                      value={agentName}
                      onChange={(e) => setAgentName(e.target.value)}
                      placeholder="Enter a name..."
                      className="name-input"
                    />
                    <button 
                      onClick={() => {
                        console.log("Setup button clicked");
                        setIsConfiguring(false);
                        handleConfigSubmit();
                      }} 
                      className="config-submit-btn"
                    >
                      Complete Setup
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Configuration Phase - Redirect to agent setup if not configured */}
          {/* Simplified configuration: no onboarding questions during reconfigure */}

          {/* Chat Messages */}
          {currentUser && !isConfiguring && (
            <>
              <div className="ai-messages-container">
                {messages.map((message, index) => (
                  <div 
                    key={index} 
                    className={`message ${message.isUser ? 'user' : 'ai'}`}
                  >
                    <div className="message-content">
                      {message.text}{message.streaming ? ' ▋' : ''}
                    </div>
                    <div className="message-time">
                      {message.timestamp instanceof Date 
                        ? message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                        : new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                ))}
                
                {isAssistantTyping && (
                  <div className="message ai">
                    <div className="message-content typing">
                      <div className="typing-indicator">
                        <span></span>
                        <span></span>
                        <span></span>
                      </div>
                    </div>
                  </div>
                )}
                
                <div ref={messagesEndRef} />
              </div>

              {/* Input Area */}
              <div className="ai-input-container">
                <div className="input-wrapper">
                  <textarea
                    ref={messageInputRef}
                    value={userInput}
                    onChange={(e) => {
                      setUserInput(e.target.value);
                      // Auto-grow height without showing scrollbar
                      if (messageInputRef.current) {
                        messageInputRef.current.style.height = 'auto';
                        const h = Math.min(messageInputRef.current.scrollHeight, 140);
                        messageInputRef.current.style.height = h + 'px';
                      }
                      if ('speechSynthesis' in window) {
                        window.speechSynthesis.cancel();
                      }
                    }}
                    onFocus={() => {
                      if ('speechSynthesis' in window) {
                        window.speechSynthesis.cancel();
                      }
                      if (isListening) {
                        stopListening();
                      }
                      if (messageInputRef.current) {
                        messageInputRef.current.style.height = 'auto';
                        const h = Math.min(messageInputRef.current.scrollHeight, 140);
                        messageInputRef.current.style.height = h + 'px';
                      }
                    }}
                    onKeyPress={handleKeyPress}
                    placeholder="Ask me about workouts, nutrition, or fitness goals..."
                    className="message-input"
                    rows="1"
                  />
                  <div className="input-controls">
                    <button
                      className={`voice-btn ${isListening ? 'listening' : ''}`}
                      onClick={isListening ? stopListening : startListening}
                      title={isListening ? 'Stop listening' : 'Voice input'}
                    >
                      {isListening ? <FaMicrophoneSlash /> : <FaMicrophone />}
                    </button>
                    <button
                      className="send-btn"
                      onClick={() => handleSendMessage()}
                      disabled={isListening || !userInput.trim()}
                      title="Send message"
                    >
                      <FaPaperPlane />
                    </button>
                  </div>
                </div>
                <button 
                  className="reset-config-btn"
                  onClick={resetConfiguration}
                  title="Reconfigure AI Assistant"
                >
                  Reconfigure Assistant
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default AIAgent;
