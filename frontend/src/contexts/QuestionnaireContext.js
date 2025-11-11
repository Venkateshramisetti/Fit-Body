import React, { createContext, useContext, useEffect, useState } from 'react';
import axios from 'axios';

// Create context
const QuestionnaireContext = createContext();

// Custom hook to use the context
export const useQuestionnaire = () => {
  const context = useContext(QuestionnaireContext);
  if (!context) {
    throw new Error('useQuestionnaire must be used within a QuestionnaireProvider');
  }
  return context;
};

// Provider component
export const QuestionnaireProvider = ({ children }) => {
  const [isActive, setIsActive] = useState(false);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [responses, setResponses] = useState({});

  // Questions are provided by backend; local samples removed to avoid confusion

  const [questions, setQuestions] = useState([]);

  // Expose setter on window for legacy integration in Questionnaire.js
  useEffect(() => {
    window.questionnaireContext = {
      setQuestions
    };
  }, []);

  // Start the questionnaire
  const startQuestionnaire = () => {
    setIsActive(true);
    setCurrentQuestionIndex(0);
    setResponses({});
  };

  // Save a response
  const saveResponse = (questionId, value) => {
    setResponses(prev => ({
      ...prev,
      [questionId]: value
    }));
  };

  // Navigate to next question
  const nextQuestion = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    }
  };

  // Navigate to previous question
  const prevQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
    }
  };

  // Submit the questionnaire
  const submitQuestionnaire = async () => {
    try {
      // Get token from localStorage
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('No authentication token found');
      }
      
      // Prepare answers array expected by backend using valid question IDs only
      const validIds = new Set(questions.map(q => q.id));
      const answers = Object.entries(responses)
        .filter(([questionId]) => validIds.has(questionId))
        .map(([questionId, answer]) => ({ questionId, answer }));

      // Send answers to backend
      const response = await axios.post('/api/auth/questionnaire', 
        { answers },
        { headers: { 'x-auth-token': token } }
      );
      
      console.log('Questionnaire submitted successfully:', response.data);
      return { success: true, responses };
    } catch (error) {
      console.error('Error submitting questionnaire:', error);
      return { success: false, error: error.message };
    }
  };

  // Close the questionnaire
  const closeQuestionnaire = () => {
    setIsActive(false);
    setCurrentQuestionIndex(0);
    setResponses({});
  };

  const value = {
    isActive,
    questions,
    setQuestions,
    currentQuestionIndex,
    currentQuestion: questions[currentQuestionIndex],
    responses,
    startQuestionnaire,
    saveResponse,
    nextQuestion,
    prevQuestion,
    submitQuestionnaire,
    closeQuestionnaire
  };

  return (
    <QuestionnaireContext.Provider value={value}>
      {children}
    </QuestionnaireContext.Provider>
  );
};