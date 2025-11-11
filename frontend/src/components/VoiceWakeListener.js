import { useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';

// Lightweight global wake-word listener that runs after login and
// activates the AI Agent when the user greets it by name.
// No UI, no buttons.
const VoiceWakeListener = () => {
  const { currentUser } = useAuth();
  const recognitionRef = useRef(null);
  const isRunningRef = useRef(false);

  useEffect(() => {
    // Initialize and start the wake listener
    try {
      if ('webkitSpeechRecognition' in window) {
        recognitionRef.current = new window.webkitSpeechRecognition();
        recognitionRef.current.lang = 'en-US';
        recognitionRef.current.continuous = true;
        recognitionRef.current.interimResults = true;

        recognitionRef.current.onresult = (event) => {
          let transcript = '';
          for (let i = event.resultIndex; i < event.results.length; i++) {
            transcript += event.results[i][0].transcript;
          }
          const lower = transcript.toLowerCase();

          const wakePhrases = ['hey alex', 'hey alix', 'hi alex', 'hello alex', 'ok alex', 'okay alex'];
          const greeted = wakePhrases.some(p => lower.includes(p));

          if (greeted) {
            // Stop wake listener and signal the agent
            try { recognitionRef.current.stop(); } catch {}
            isRunningRef.current = false;
            window.dispatchEvent(new Event('ai-wake'));
          }
        };

        recognitionRef.current.onend = () => {
          // Restart only if agent is not currently listening
          if (!window.__aiAgentListening) {
            try {
              setTimeout(() => {
                try {
                  recognitionRef.current && recognitionRef.current.start();
                  isRunningRef.current = true;
                } catch {}
              }, 300);
            } catch {}
          } else {
            isRunningRef.current = false;
          }
        };

        recognitionRef.current.onerror = (event) => {
          console.warn('Wake listener error:', event.error);
          if (event.error !== 'not-allowed') {
            // Attempt restart if agent isn't listening
            if (!window.__aiAgentListening) {
              try {
                setTimeout(() => {
                  try {
                    recognitionRef.current && recognitionRef.current.start();
                    isRunningRef.current = true;
                  } catch {}
                }, 300);
              } catch {}
            }
          } else {
            isRunningRef.current = false;
          }
        };

        // Start only if agent is not listening
        if (!window.__aiAgentListening) {
          try {
            recognitionRef.current.start();
            isRunningRef.current = true;
          } catch {}
        }
      }
    } catch (error) {
      console.error('Error initializing wake listener:', error);
    }

    return () => {
      try {
        recognitionRef.current && recognitionRef.current.stop();
      } catch {}
      isRunningRef.current = false;
    };
  }, []);

  return null; // No UI
};

export default VoiceWakeListener;