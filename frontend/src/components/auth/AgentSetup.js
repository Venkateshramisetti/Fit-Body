import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { FaMars, FaVenus } from 'react-icons/fa';

const AgentSetup = () => {
    const navigate = useNavigate();
    const { currentUser, createAgent } = useAuth();
    const [agentName, setAgentName] = useState('');
    const [agentGender, setAgentGender] = useState('female');
    const [error, setError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showGreeting, setShowGreeting] = useState(false);
    const [greetingMessage, setGreetingMessage] = useState('');

    // Redirect if user is not logged in
    useEffect(() => {
        if (!currentUser) {
            navigate('/login');
        } else if (currentUser.aiAgent?.isActive && !currentUser.isFirstLogin) {
            // If agent is already set up, redirect to home
            navigate('/');
        }
    }, [currentUser, navigate]);

    const handleAgentDetailsSubmit = async (e) => {
        e.preventDefault();
        if (!agentName.trim()) {
            setError('Please provide a name for your agent');
            return;
        }

        setIsSubmitting(true);
        setError('');

        try {
            // Call the API to create the agent using the context function
            const result = await createAgent(agentName, agentGender);
            
            if (!result.success) {
                throw new Error(result.error || 'Failed to create agent');
            }
            
            // Save to local storage for immediate use
            localStorage.setItem('aiAgentGender', agentGender);
            localStorage.setItem('aiAgentName', agentName);
            localStorage.setItem('aiAgentConfigured', 'true');
            
            // Show greeting briefly before redirecting
            setGreetingMessage(`I'm your personal fitness assistant. Let's get to know you better!`);
            setShowGreeting(true);
            
            // If API call is successful, navigate directly to onboarding questions after a short delay
            setTimeout(() => {
                navigate('/questionnaire', { replace: true });
            }, 2000);
        } catch (err) {
            console.error('Setup error:', err);
            setError(err.message || 'Failed to create agent. Please try again.');
            setIsSubmitting(false);
        }
    };

    return (
        <div className="flex items-center justify-center min-h-screen bg-gray-50 relative">
            {/* Blurred background - home page */}
            <div className="absolute inset-0 bg-cover bg-center blur-sm opacity-30 z-0" 
                 style={{ backgroundImage: "url('/assets/landing-bg.jpg')" }}>
            </div>
            
            <div className="w-full max-w-md p-8 mx-auto bg-white rounded-lg shadow-md z-10">
                {!showGreeting ? (
                    <>
                        <div className="text-center mb-6">
                            <h2 className="text-3xl font-bold text-gray-800">Set Up Your Fitness Assistant</h2>
                            <p className="text-gray-600 mt-2">Customize your AI fitness assistant to help you achieve your goals</p>
                        </div>
                        
                        {error && (
                            <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
                                <p>{error}</p>
                            </div>
                        )}
                        
                        <form onSubmit={handleAgentDetailsSubmit} className="space-y-6">
                            <div className="space-y-2">
                                <label className="block text-sm font-medium text-gray-700">Assistant Gender</label>
                                <div className="grid grid-cols-2 gap-4">
                                    <button
                                        type="button"
                                        className={`flex flex-col items-center justify-center p-4 border rounded-lg transition-colors duration-200 ${
                                            agentGender === 'male' 
                                            ? 'bg-blue-100 border-blue-500 text-blue-700' 
                                            : 'border-gray-300 text-gray-700 hover:bg-gray-50'
                                        }`}
                                        onClick={() => setAgentGender('male')}
                                    >
                                        <div className={`p-3 rounded-full mb-2 ${agentGender === 'male' ? 'bg-blue-200' : 'bg-gray-200'}`}>
                                            <FaMars size={24} className={agentGender === 'male' ? 'text-blue-600' : 'text-gray-600'} />
                                        </div>
                                        <span className="font-medium">Male Assistant</span>
                                    </button>
                                    <button
                                        type="button"
                                        className={`flex flex-col items-center justify-center p-4 border rounded-lg transition-colors duration-200 ${
                                            agentGender === 'female' 
                                            ? 'bg-pink-100 border-pink-500 text-pink-700' 
                                            : 'border-gray-300 text-gray-700 hover:bg-gray-50'
                                        }`}
                                        onClick={() => setAgentGender('female')}
                                    >
                                        <div className={`p-3 rounded-full mb-2 ${agentGender === 'female' ? 'bg-pink-200' : 'bg-gray-200'}`}>
                                            <FaVenus size={24} className={agentGender === 'female' ? 'text-pink-600' : 'text-gray-600'} />
                                        </div>
                                        <span className="font-medium">Female Assistant</span>
                                    </button>
                                </div>
                            </div>
                            
                            <div className="space-y-2">
                                <label htmlFor="agentName" className="block text-sm font-medium text-gray-700">Assistant Name</label>
                                <input
                                    type="text"
                                    id="agentName"
                                    value={agentName}
                                    onChange={(e) => setAgentName(e.target.value)}
                                    placeholder={agentGender === 'male' ? 'e.g., Alex, Mike, David' : 'e.g., Sophia, Emma, Sarah'}
                                    className="block w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                                    required
                                />
                            </div>
                            
                            <button 
                                type="submit" 
                                disabled={isSubmitting || !agentName.trim()} 
                                className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors duration-200 ease-in-out"
                            >
                                {isSubmitting && !showGreeting ? 'Setting up...' : 'Create Assistant'}
                            </button>
                        </form>
                    </>
                ) : (
                    <div className="text-center py-8">
                        <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-blue-100 flex items-center justify-center">
                            {agentGender === 'male' ? (
                                <FaMars size={40} className="text-blue-600" />
                            ) : (
                                <FaVenus size={40} className="text-pink-600" />
                            )}
                        </div>
                        <h2 className="text-2xl font-bold text-gray-800 mb-4">
                            {agentName}
                        </h2>
                        <p className="text-lg text-gray-700 mb-6">
                            {greetingMessage}
                        </p>
                        <div>
                            <p className="text-sm text-gray-500">Redirecting to onboarding questions...</p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AgentSetup;