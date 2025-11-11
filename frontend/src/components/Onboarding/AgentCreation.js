import React, { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../../contexts/AuthContext';
import axios from 'axios';
import './AgentCreation.css';

const AgentCreation = () => {
  const { user, updateUser } = useContext(AuthContext);
  const navigate = useNavigate();
  
  const [agentData, setAgentData] = useState({
    name: '',
    gender: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { name, gender } = agentData;

  const onChange = e => {
    setAgentData({ ...agentData, [e.target.name]: e.target.value });
  };

  const onSubmit = async e => {
    e.preventDefault();
    
    if (!name || !gender) {
      setError('Please provide both name and gender for your fitness agent');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Update user profile with agent information
      const token = localStorage.getItem('token');
      const config = {
        headers: {
          'Content-Type': 'application/json',
          'x-auth-token': token
        }
      };

      const res = await axios.put(
        `${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/users/profile`,
        { 
          agent: { name, gender },
          onboardingStep: 'agent_created'
        },
        config
      );

      // Update user context with the updated user data
      updateUser(res.data);
      
      // Automatically redirect to questionnaire/onboarding without requiring extra clicks
      navigate('/questionnaire', { replace: true });
    } catch (err) {
      setError(err.response?.data?.msg || 'Failed to create agent. Please try again.');
      console.error('Agent creation error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="agent-creation-container">
      <div className="agent-creation-card">
        <h2>Create Your Fitness Agent</h2>
        <p className="agent-intro">
          Your personal fitness agent will guide you through your fitness journey.
          Let's give them a name and identity!
        </p>
        
        {error && <div className="error-message">{error}</div>}
        
        <form onSubmit={onSubmit}>
          <div className="form-group">
            <label htmlFor="name">Agent Name</label>
            <input
              type="text"
              id="name"
              name="name"
              value={name}
              onChange={onChange}
              placeholder="e.g., Alex, Fitness Buddy"
              required
            />
          </div>
          
          <div className="form-group">
            <label>Agent Gender</label>
            <div className="gender-options">
              <div className={`gender-option ${gender === 'male' ? 'selected' : ''}`}>
                <input
                  type="radio"
                  id="male"
                  name="gender"
                  value="male"
                  checked={gender === 'male'}
                  onChange={onChange}
                />
                <label htmlFor="male">
                  <i className="fas fa-male"></i>
                  <span>Male</span>
                </label>
              </div>
              
              <div className={`gender-option ${gender === 'female' ? 'selected' : ''}`}>
                <input
                  type="radio"
                  id="female"
                  name="gender"
                  value="female"
                  checked={gender === 'female'}
                  onChange={onChange}
                />
                <label htmlFor="female">
                  <i className="fas fa-female"></i>
                  <span>Female</span>
                </label>
              </div>
              
              <div className={`gender-option ${gender === 'neutral' ? 'selected' : ''}`}>
                <input
                  type="radio"
                  id="neutral"
                  name="gender"
                  value="neutral"
                  checked={gender === 'neutral'}
                  onChange={onChange}
                />
                <label htmlFor="neutral">
                  <i className="fas fa-user"></i>
                  <span>Neutral</span>
                </label>
              </div>
            </div>
          </div>
          
          <button 
            type="submit" 
            className="create-agent-btn"
            disabled={loading}
          >
            {loading ? 'Creating...' : 'Create Agent & Continue'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AgentCreation;