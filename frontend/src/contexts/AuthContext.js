import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

// Configure axios base URL only when not ending with '/api'; else use proxy
const apiBase = process.env.REACT_APP_API_URL;
if (apiBase && !apiBase.endsWith('/api')) {
  axios.defaults.baseURL = apiBase;
}

export const AuthContext = createContext();

export const useAuth = () => {
    return useContext(AuthContext);
};

export const AuthProvider = ({ children }) => {
    const [currentUser, setCurrentUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        // Check if token exists in localStorage
        const token = localStorage.getItem('token');
        if (token) {
            // Set token in axios headers
            axios.defaults.headers.common['x-auth-token'] = token;
            // Validate token and get user data from server
            validateToken(token);
        } else {
            setIsLoading(false);
        }
    }, []);

    // Validate token and get user data
    const validateToken = async (token) => {
        try {
            const res = await axios.get('/api/auth/me');
            setCurrentUser({
                token,
                id: res.data.id,
                name: res.data.name,
                email: res.data.email,
                isFirstLogin: res.data.isFirstLogin,
                profile: res.data.profile,
                aiAgent: res.data.aiAgent
            });
        } catch (error) {
            console.error('Token validation failed:', error);
            // Remove invalid token
            localStorage.removeItem('token');
            delete axios.defaults.headers.common['x-auth-token'];
            setCurrentUser(null);
        } finally {
            setIsLoading(false);
        }
    };

    // Register function
    const register = async (name, email, password) => {
        try {
            const res = await axios.post('/api/auth/register', {
                name,
                email,
                password
            });
            
            const { token, user } = res.data;
            localStorage.setItem('token', token);
            axios.defaults.headers.common['x-auth-token'] = token;
            // Store complete user data
            setCurrentUser({
                token,
                id: user.id,
                name: user.name,
                email: user.email,
                isFirstLogin: user.isFirstLogin,
                profile: user.profile,
                aiAgent: user.aiAgent
            });
            return { success: true };
        } catch (error) {
            console.error('Registration error:', error);
            return { success: false, error: error.response?.data?.message || 'Registration failed' };
        }
    };

    // Login function (username + password)
    const login = async (name, password) => {
        try {
            const res = await axios.post('/api/auth/login', {
                name,
                password
            });
            
            const { token, user } = res.data;
            localStorage.setItem('token', token);
            // Set flag to clear chatbot history on login
            localStorage.setItem('userJustLoggedIn', 'true');
            axios.defaults.headers.common['x-auth-token'] = token;
            // Store complete user data
            setCurrentUser({
                token,
                id: user.id,
                name: user.name,
                email: user.email,
                isFirstLogin: user.isFirstLogin,
                profile: user.profile,
                aiAgent: user.aiAgent
            });
            return { success: true };
        } catch (error) {
            console.error('Login error:', error);
            return { success: false, error: error.response?.data?.message || 'Login failed' };
        }
    };

    // Logout function (deactivate agent and clear state)
    const logout = async () => {
        try {
            // Attempt to deactivate agent server-side
            const token = localStorage.getItem('token');
            if (token) {
                axios.defaults.headers.common['x-auth-token'] = token;
                await axios.put('/api/auth/profile', { aiAgent: { isActive: false } });
            }
        } catch (err) {
            // Non-blocking: ignore any server errors during logout
            console.warn('Agent deactivation during logout failed:', err?.response?.data || err?.message);
        } finally {
            // Clear client tokens and agent local config
            localStorage.removeItem('token');
            localStorage.removeItem('aiAgentGender');
            localStorage.removeItem('aiAgentName');
            localStorage.removeItem('aiAgentConfigured');
            delete axios.defaults.headers.common['x-auth-token'];
            setCurrentUser(null);
        }
    };

    // Mark questionnaire as completed for current user
    const markQuestionnaireCompleted = () => {
        setCurrentUser(prev => prev ? { ...prev, isFirstLogin: false } : prev);
    };
    
    // Setup agent details and save onboarding answers
    const setupAgent = async (aiAgent, answers) => {
        try {
            const res = await axios.post('/api/auth/setup-agent', {
                aiAgent,
                answers
            });
            
            // Update current user with new data
            setCurrentUser(prev => prev ? { 
                ...prev, 
                aiAgent: res.data.user.aiAgent,
                isFirstLogin: false
            } : prev);
            
            return { success: true };
        } catch (error) {
            console.error('Agent setup error:', error);
            return { success: false, error: error.response?.data?.message || 'Agent setup failed' };
        }
    };

    // Create agent function - redirect to setup-agent to avoid backend create-agent issue
    const createAgent = async (name, gender) => {
        try {
            const res = await axios.post('/api/auth/setup-agent', {
                aiAgent: {
                    name,
                    gender
                }
            });

            // If backend returns a fresh token, store and apply it
            if (res.data?.token) {
                localStorage.setItem('token', res.data.token);
                axios.defaults.headers.common['x-auth-token'] = res.data.token;
            }
            
            // Update current user with new agent data from response
            if (res.data && res.data.user) {
                setCurrentUser(prev => prev ? { 
                    ...prev,
                    token: res.data.token || prev.token,
                    aiAgent: res.data.user.aiAgent,
                    isFirstLogin: res.data.user.isFirstLogin
                } : {
                    token: res.data.token,
                    id: res.data.user.id,
                    name: res.data.user.name,
                    email: res.data.user.email,
                    isFirstLogin: res.data.user.isFirstLogin,
                    profile: res.data.user.profile,
                    aiAgent: res.data.user.aiAgent
                });
            }
            
            return { success: true };
        } catch (error) {
            console.error('Agent creation error:', error);
            return { 
                success: false, 
                error: error.response?.data?.message || 'Failed to create agent. Please try again.' 
            };
        }
    };

    const value = {
        currentUser,
        isLoading,
        register,
        login,
        logout,
        markQuestionnaireCompleted,
        setupAgent,
        createAgent
    };

    return (
        <AuthContext.Provider value={value}>
            {!isLoading && children}
        </AuthContext.Provider>
    );
};