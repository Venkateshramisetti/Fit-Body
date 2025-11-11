import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuestionnaire } from '../../contexts/QuestionnaireContext';
import { useAuth } from '../../contexts/AuthContext';
import './Questionnaire.css';
import axios from 'axios';

const Questionnaire = () => {
  const { 
    isActive, 
    currentQuestion, 
    currentQuestionIndex, 
    questions, 
    responses, 
    saveResponse, 
    nextQuestion, 
    prevQuestion, 
    closeQuestionnaire,
    setQuestions 
  } = useQuestionnaire();
  
  const [inputValue, setInputValue] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [slideDirection, setSlideDirection] = useState('next'); // 'next' or 'prev'
  const [isLoadingQuestions, setIsLoadingQuestions] = useState(true);
  const [isListening, setIsListening] = useState(false);
const [isSpeaking, setIsSpeaking] = useState(false);
const ttsUtteranceRef = useRef(null);
  const recognitionRef = useRef(null);
  const navigate = useNavigate();
  const { markQuestionnaireCompleted } = useAuth();

  // (moved below) Fetch questions when active and list empty

  const fetchQuestionsFromBackend = useCallback(async () => {
    try {
      setIsLoadingQuestions(true);
      const response = await axios.get('/api/questions');
      const backendQuestions = response.data;
      
      // Format questions to match expected structure
      const formattedQuestions = backendQuestions.map(question => ({
        id: question._id,
        question: question.text,
        type: question.type,
        options: question.options || [],
        required: question.required !== undefined ? question.required : true,
        order: question.order || 0,
        placeholder: question.placeholder || ''
      }));
      // Sort questions by order
      formattedQuestions.sort((a, b) => a.order - b.order);

      // Remove body fat percentage and gender questions from onboarding
      const filtered = formattedQuestions.filter(q => {
        const text = (q.question || '').toLowerCase();
        const isBodyFat = text.includes('body fat percentage') || text.includes('body fat');
        const isGender = text.includes('gender');
        return !isBodyFat && !isGender;
      });

      // Keep original layout and order, just without the filtered questions
      setQuestions(filtered);
    } catch (error) {
      console.error('Error fetching questions:', error);
      // If API call fails, we'll continue with existing questions (could be mock data)
    } finally {
      setIsLoadingQuestions(false);
    }
  }, [setQuestions]);

  // Fetch questions from backend when component mounts and isActive
  useEffect(() => {
    if (isActive && questions.length === 0) {
      fetchQuestionsFromBackend();
    } else if (isActive) {
      setIsLoadingQuestions(false);
    }
  }, [isActive, questions.length, fetchQuestionsFromBackend]);

  // Set input value when current question changes
  useEffect(() => {
    if (currentQuestion) {
      const existingResponse = responses[currentQuestion.id] || '';
      setInputValue(existingResponse);
    }
  }, [currentQuestion, responses]);

  // Initialize speech recognition for questionnaire answers (inside component)
  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setInputValue(transcript);
        if (currentQuestion) saveResponse(currentQuestion.id, transcript);
        setIsListening(false);
      };

      recognitionRef.current.onerror = () => setIsListening(false);
      recognitionRef.current.onend = () => setIsListening(false);
    }
  }, [currentQuestion, saveResponse]);

  const startListening = () => {
    if (recognitionRef.current && !isListening) {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      setIsListening(true);
      recognitionRef.current.start();
    }
  };

  const stopListening = () => {
    if (recognitionRef.current && isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
  };

  // old speakQuestion removed to avoid duplication

  const speakQuestion = useCallback(() => {
    if (!('speechSynthesis' in window)) return;
    const questionText = currentQuestion?.question;
    if (!questionText) return;
  
    // Do not speak if an answer already exists
    if (inputValue && inputValue.trim() !== '') return;
  
    // Ensure any ongoing speech is stopped before starting a new one
    window.speechSynthesis.cancel();
  
    const utterance = new SpeechSynthesisUtterance(questionText);
    const gender = localStorage.getItem('aiAgentGender') || 'female';
    utterance.rate = 0.95;
    utterance.pitch = gender === 'female' ? 1.2 : 0.8;
  
    const voices = window.speechSynthesis.getVoices();
    const femaleCandidates = ['zira', 'female', 'woman', 'sara', 'serena', 'victoria'];
    const maleCandidates = ['david', 'mark', 'male', 'man', 'alex'];
    const candidates = gender === 'female' ? femaleCandidates : maleCandidates;
    let selected = null;
    for (const c of candidates) {
      selected = voices.find(v => (v.name || '').toLowerCase().includes(c));
      if (selected) break;
    }
    if (!selected) selected = voices.find(v => (v.name || '').toLowerCase().includes('microsoft'));
    if (selected) utterance.voice = selected;
  
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => {
      setIsSpeaking(false);
      // Auto-start voice listening after the question is read if no answer
      if (!inputValue || inputValue.trim() === '') {
        startListening();
      }
    };
    utterance.onerror = () => setIsSpeaking(false);
  
    ttsUtteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  }, [currentQuestion?.question, inputValue]);

  // Read question aloud when it changes
  useEffect(() => {
    if (isActive && currentQuestion) {
      speakQuestion();
    }
  }, [isActive, currentQuestionIndex, currentQuestion, speakQuestion]);

  // Stop reading and listening once the user provides an answer
  useEffect(() => {
    if (inputValue && inputValue.trim() !== '') {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      stopListening();
    }
  }, [inputValue]);

  // Cleanup on unmount to avoid lingering speech/listening
  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      setIsListening(false);
      setIsSpeaking(false);
    };
  }, []);

  // Handle input change
  const handleInputChange = (e) => {
    const value = e.target.value;
    setInputValue(value);
    // Save response immediately to allow navigating back
    if (currentQuestion) {
      saveResponse(currentQuestion.id, value);
    }
  };

  // Handle key down event for keyboard navigation
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleNext();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      handleNext();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      handlePrev();
    }
  };

  // Handle next button click
  const handleNext = () => {
    if (!currentQuestion) return;
    const isSelect = currentQuestion.type === 'select';
    const required = currentQuestion.required !== undefined ? currentQuestion.required : true;
    if (inputValue.trim() || (isSelect && inputValue !== '') || !required) {
      // Save the current response
      saveResponse(currentQuestion.id, inputValue);
      
      if (currentQuestionIndex < questions.length - 1) {
        setSlideDirection('next');
        // Add a small delay for the animation to start
        setTimeout(() => {
          nextQuestion();
        }, 300);
      } else {
        handleSubmit();
      }
    }
  };

  // Handle previous button click
  const handlePrev = () => {
    if (currentQuestionIndex > 0) {
      setSlideDirection('prev');
      // Add a small delay for the animation to start
      setTimeout(() => {
        prevQuestion();
      }, 300);
    }
  };

  // Handle submit with backend integration
  const handleSubmit = async (e) => {
    if (e && typeof e.preventDefault === 'function') {
      e.preventDefault();
    }
    setIsSubmitting(true);
    try {
      // First, save the current response
      saveResponse(currentQuestion.id, inputValue);
      
      // Prepare answers for backend submission using real question IDs only
      const validIds = new Set(questions.map(q => q.id));
      const combined = { ...responses, [currentQuestion.id]: inputValue };
      const answers = Object.entries(combined)
        .filter(([questionId]) => validIds.has(questionId))
        .map(([questionId, answer]) => ({ questionId, answer }));
      
      // Get token from localStorage
      const token = localStorage.getItem('token');
      if (!token) {
        console.error('No authentication token found');
        setIsSubmitting(false);
        return;
      }
      
      // Send answers to backend API
      const response = await axios.post('/api/auth/questionnaire', { answers }, {
        headers: { 'x-auth-token': token, 'Content-Type': 'application/json' }
      });
      
      if (response.data.success) {
        // Show success message and redirect to goal-specific page
        setTimeout(() => {
          // Mark questionnaire as completed for the current user
          markQuestionnaireCompleted();
          closeQuestionnaire();
          
          // Get agent details for personalized experience
          const agentName = localStorage.getItem('aiAgentName') || 'Your Assistant';
          const agentGender = localStorage.getItem('aiAgentGender') || 'female';
          
          // Save personal details to user profile
          const personalDetails = {
            name: localStorage.getItem('aiAgentName'),
            gender: localStorage.getItem('aiAgentGender'),
            lastUpdated: new Date().toISOString()
          };
          localStorage.setItem('personalDetails', JSON.stringify(personalDetails));
          
          // Save questionnaire answers to localStorage for profile display
          localStorage.setItem('questionnaireAnswers', JSON.stringify(combined));
          
          // Immediately generate workout plan based on saved answers
          (async () => {
            try {
              const gen = await axios.post('/api/plans/generate', {}, {
                headers: { 'x-auth-token': token, 'Content-Type': 'application/json' }
              });
              if (gen?.data?.plan) {
                // Persist plan and signal agent to announce
                localStorage.setItem('latestWorkoutPlan', JSON.stringify(gen.data.plan));
                localStorage.removeItem('aiPlanAnnouncedId');
                // Gate agent greeting only after onboarding submission
                localStorage.setItem('greetAfterOnboarding', 'true');
                // Open agent to announce plan if needed
                localStorage.setItem('openAgentForPlan', 'true');
              }
            } catch (e) {
              console.error('Failed to generate workout plan after questionnaire:', e);
            }
          })();
          
          // Redirect to home page after questionnaire
          navigate('/home');
        }, 1500);
      } else {
        console.error('Submission failed:', response.data.error);
      }
    } catch (error) {
      console.error('Error during submission:', error);
    } finally {
      setIsLoadingQuestions(false);
      setIsSubmitting(false);
    }
  };

  // Render different input types
  const renderInput = () => {
    if (!currentQuestion) return null;

    switch (currentQuestion.type) {
      case 'select':
        return (
          <select
            value={inputValue}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            className="questionnaire-select"
          >
            <option value="">Select an option</option>
            {currentQuestion.options.map((option, index) => (
              <option key={index} value={option}>
                {option}
              </option>
            ))}
          </select>
        );
        
      case 'number':
        return (
          <input
            type="number"
            value={inputValue}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder="Enter a number"
            className="questionnaire-input"
            min="0"
          />
        );
        
      case 'text':
      default:
        return (
          <input
            type="text"
            value={inputValue}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder={currentQuestion.placeholder || "Enter your answer"}
            className="questionnaire-input"
          />
        );
    }
  };

  if (!isActive) return null;

  return (
    <div className="questionnaire-overlay">
      <div 
        className={`questionnaire-container ${slideDirection}`}
        key={currentQuestionIndex}
      >
        <div className="questionnaire-header">
          <h2>Your Fitness Profile</h2>
          <span className="question-number">
            {currentQuestionIndex + 1} of {questions.length}
          </span>
        </div>
        
        <div className="questionnaire-progress">
          <div 
            className="progress-bar" 
            style={{ width: `${((currentQuestionIndex + 1) / questions.length) * 100}%` }}
          />
        </div>
        
        <div className="questionnaire-content">
          {isLoadingQuestions ? (
            <div className="loading-message">
              <p>Loading questions...</p>
            </div>
          ) : isSubmitting ? (
            <div className="submitting-message">
              <p>Saving your preferences...</p>
            </div>
          ) : (
            <>
              {currentQuestion ? (
                <>
                  <h3 className="question-text">{currentQuestion.question}</h3>
                  {renderInput()}
                  <div className="voice-controls" style={{ marginTop: '12px' }}>
                    <button onClick={isListening ? stopListening : startListening} className="nav-button">
                      {isListening ? 'Stop Voice' : 'Answer by Voice'}
                    </button>
                  </div>
                </>
              ) : (
                <div className="loading-message">
                  <p>No questions available right now.</p>
                </div>
              )}
            </>
          )}
        </div>
        
        <div className="questionnaire-navigation">
          <button
            onClick={handlePrev}
            disabled={currentQuestionIndex === 0 || isSubmitting || isLoadingQuestions}
            className="nav-button prev-button"
            onMouseEnter={(e) => {
              if (!e.currentTarget.disabled) {
                e.currentTarget.classList.add('hovered');
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.classList.remove('hovered');
            }}
          >
            Back
          </button>
          
          <button
            onClick={handleNext}
            disabled={(() => {
              if (!currentQuestion) return true;
              if (isSubmitting || isLoadingQuestions) return true;
              const required = currentQuestion.required !== undefined ? currentQuestion.required : true;
              const isSelect = currentQuestion.type === 'select';
              const hasValue = isSelect ? inputValue !== '' : inputValue.trim() !== '';
              return required && !hasValue;
            })()}
            className="nav-button next-button"
            onMouseEnter={(e) => {
              if (!e.currentTarget.disabled) {
                e.currentTarget.classList.add('hovered');
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.classList.remove('hovered');
            }}
          >
            {currentQuestionIndex < questions.length - 1 ? 'Next' : 'Submit'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Questionnaire;