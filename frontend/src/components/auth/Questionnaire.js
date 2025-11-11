import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import axios from 'axios';
import '../../styles/auth.css';

const Questionnaire = () => {
    const navigate = useNavigate();
    const { currentUser, setupAgent } = useAuth();
    const [questions, setQuestions] = useState([]);
    const [answers, setAnswers] = useState([]);
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Redirect if user is not logged in
    useEffect(() => {
        if (!currentUser) {
            navigate('/login');
        } else if (currentUser.aiAgent?.isActive && !currentUser.isFirstLogin) {
            // If agent is already set up, redirect to home
            navigate('/');
        }
    }, [currentUser, navigate]);

    // Fetch questions for onboarding
    useEffect(() => {
        const fetchQuestions = async () => {
            try {
                const res = await axios.get('/api/questions');
                setQuestions(res.data);
                // Initialize answers array
                setAnswers(res.data.map(q => ({ 
                    questionId: q._id, 
                    answer: q.type === 'multiple_choice' ? '' : q.type === 'boolean' ? false : ''
                })));
                setIsLoading(false);
            } catch (err) {
                console.error('Error fetching questions:', err);
                setError('Failed to load questions. Please try again.');
                setIsLoading(false);
            }
        };

        if (currentUser) {
            fetchQuestions();
        }
    }, [currentUser]);

    const handleAnswerChange = (answer) => {
        const updatedAnswers = [...answers];
        updatedAnswers[currentQuestionIndex].answer = answer;
        setAnswers(updatedAnswers);
    };

    const handleNextQuestion = () => {
        if (currentQuestionIndex < questions.length - 1) {
            setCurrentQuestionIndex(currentQuestionIndex + 1);
        } else {
            handleSubmit();
        }
    };

    const handlePrevQuestion = () => {
        if (currentQuestionIndex > 0) {
            setCurrentQuestionIndex(currentQuestionIndex - 1);
        }
    };

    const handleSubmit = async () => {
        setIsSubmitting(true);
        setError('');

        try {
            // Get agent details from localStorage
            const agentName = localStorage.getItem('aiAgentName');
            const agentGender = localStorage.getItem('aiAgentGender');
            
            const result = await setupAgent(
                { 
                    name: agentName, 
                    gender: agentGender, 
                    isActive: true 
                },
                answers
            );

            if (result.success) {
                // Generate workout plan immediately after saving onboarding answers
                try {
                    const genRes = await axios.post('/api/plans/generate');
                    if (genRes?.data?.plan) {
                        // Persist plan for the Agent to announce
                        localStorage.setItem('latestWorkoutPlan', JSON.stringify(genRes.data.plan));
                        localStorage.removeItem('aiPlanAnnouncedId');
                        // Signal the Agent to open and announce the plan
                        localStorage.setItem('openAgentForPlan', 'true');
                    }
                } catch (planErr) {
                    console.error('Plan generation failed after questionnaire:', planErr);
                }
                navigate('/goals');
            } else {
                setError(result.error || 'Failed to save your preferences');
            }
        } catch (err) {
            console.error('Setup error:', err);
            setError('An unexpected error occurred. Please try again.');
        } finally {
            setIsSubmitting(false);
        }
    };

    if (isLoading) {
        return <div className="loading">Loading...</div>;
    }

    // Render questions
    const currentQuestion = questions[currentQuestionIndex];
    
    return (
        <div className="auth-container">
            <div className="auth-wrapper">
                <div className="auth-form">
                    <div className="auth-header">
                        <h2>Fitness Questionnaire</h2>
                        <p>Help us understand your fitness goals ({currentQuestionIndex + 1}/{questions.length})</p>
                    </div>
                    
                    {error && (
                        <div className="error-message">
                            <p>{error}</p>
                        </div>
                    )}
                    
                    {currentQuestion && (
                        <div className="question-container">
                            <h3>{currentQuestion.text}</h3>
                            
                            {currentQuestion.type === 'multiple_choice' && (
                                <div className="options-container">
                                    {currentQuestion.options.map((option, index) => (
                                        <label key={index} className={`option ${answers[currentQuestionIndex].answer === option ? 'selected' : ''}`}>
                                            <input
                                                type="radio"
                                                name={`question_${currentQuestionIndex}`}
                                                value={option}
                                                checked={answers[currentQuestionIndex].answer === option}
                                                onChange={() => handleAnswerChange(option)}
                                            />
                                            <span>{option}</span>
                                        </label>
                                    ))}
                                </div>
                            )}
                            
                            {currentQuestion.type === 'boolean' && (
                                <div className="boolean-container">
                                    <label className={`option ${answers[currentQuestionIndex].answer === true ? 'selected' : ''}`}>
                                        <input
                                            type="radio"
                                            name={`question_${currentQuestionIndex}`}
                                            checked={answers[currentQuestionIndex].answer === true}
                                            onChange={() => handleAnswerChange(true)}
                                        />
                                        <span>Yes</span>
                                    </label>
                                    <label className={`option ${answers[currentQuestionIndex].answer === false ? 'selected' : ''}`}>
                                        <input
                                            type="radio"
                                            name={`question_${currentQuestionIndex}`}
                                            checked={answers[currentQuestionIndex].answer === false}
                                            onChange={() => handleAnswerChange(false)}
                                        />
                                        <span>No</span>
                                    </label>
                                </div>
                            )}
                            
                            {currentQuestion.type === 'text' && (
                                <textarea
                                    value={answers[currentQuestionIndex].answer}
                                    onChange={(e) => handleAnswerChange(e.target.value)}
                                    placeholder="Enter your answer"
                                    rows={4}
                                    className="questionnaire-input"
                                />
                            )}
                            
                            {currentQuestion.type === 'numeric' && (
                                <input
                                    type="number"
                                    value={answers[currentQuestionIndex].answer}
                                    onChange={(e) => handleAnswerChange(Number(e.target.value))}
                                    placeholder="Enter a number"
                                    className="questionnaire-input"
                                />
                            )}
                        </div>
                    )}
                    
                    <div className="navigation-buttons">
                        <button 
                            onClick={handlePrevQuestion} 
                            disabled={currentQuestionIndex === 0}
                            className="prev-button nav-button"
                        >
                            Previous
                        </button>
                        
                        <button 
                            onClick={handleNextQuestion}
                            disabled={isSubmitting}
                            className="next-button nav-button"
                        >
                            {currentQuestionIndex === questions.length - 1 ? 'Submit' : 'Next'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Questionnaire;
