import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Link } from 'react-router-dom';
// QuickLinks removed per request
import './Profile.css';
import AIAgent from '../AIAgent/AIAgent';
import GeminiChat from '../ChatBot/GeminiChat';
import axios from 'axios';
import { FaEdit, FaSave, FaTimes, FaRobot } from 'react-icons/fa';
import BMICalculator from './BMICalculator';

const Profile = () => {
  const { currentUser } = useAuth();
  const [userDetails, setUserDetails] = useState(null);
  const [questionnaireAnswers, setQuestionnaireAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [weightEntries, setWeightEntries] = useState([]);
  const [bmi, setBmi] = useState(null);
  const [profileMessage, setProfileMessage] = useState('');
  const [editMode, setEditMode] = useState(false);
  const [editedDetails, setEditedDetails] = useState({});
  const [editedAnswers, setEditedAnswers] = useState({});
  const [isMaximizedChatbox, setIsMaximizedChatbox] = useState(false);

  // AI chatbot assistance handler
  const handleChatbotAssist = (message) => {
    console.log('Chatbot assistance in profile:', message);
    // Additional logic can be added here based on chatbot responses
  };

  // Navigation function to switch between minimized and maximized modes
  const toggleChatboxMode = () => {
    setIsMaximizedChatbox(!isMaximizedChatbox);
  };

  // Function to open GeminiChat in maximized mode
  const openGeminiChat = () => {
    setIsMaximizedChatbox(true);
  };
  
  // Ensure agent creation only happens once during signup
  useEffect(() => {
    // Remove agent creation option from profile page
    localStorage.setItem('aiAgentConfigured', 'true');
  }, []);

  // Fetch user details and questionnaire answers
  const fetchUserDetails = async () => {
    if (!currentUser) return;
    
    try {
      setLoading(true);
      const baseUrl = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
      const res = await axios.get(`${baseUrl}/users/${currentUser.uid}/profile`, {
        headers: {
          'x-auth-token': localStorage.getItem('token')
        }
      });
      
      // Make sure to get answers from the questions endpoint too
      const questionsRes = await axios.get(`${baseUrl}/questions/user-answers`, {
        headers: {
          'x-auth-token': localStorage.getItem('token')
        }
      });
      
      const { user, weightEntries: entriesFromApi, bmi: bmiFromApi } = res.data;
      const answers = questionsRes.data.answers || {};
      
      // Store that agent is configured
      localStorage.setItem('aiAgentConfigured', 'true');
      
      // Set user details
      const userDetailsData = {
        username: user.name || (currentUser.email ? currentUser.email.split('@')[0] : 'Guest'),
        email: user.email || currentUser.email || 'user@example.com',
        joinDate: user.createdAt ? new Date(user.createdAt).toLocaleDateString() : new Date().toLocaleDateString(),
        lastActive: new Date().toLocaleString(),
        weight: user.weight || '',
        height: user.height || '',
        bodyFat: user.bodyFat || '',
        age: user.age || '',
        gender: user.gender || '',
        pronouns: user.pronouns || 'they/them'
      };
      
      setUserDetails(userDetailsData);
      setEditedDetails(userDetailsData);
      
      // Process questionnaire answers from backend
      const formattedAnswers = {};
      
      // Map backend answers to frontend display fields
      if (answers) {
        Object.entries(answers).forEach(([key, value]) => {
          formattedAnswers[key] = value || '';
        });
      }
      
      // Ensure all expected fields exist with fallbacks
      const answerFields = [
        'fitnessGoal', 'experienceLevel', 'activityLevel', 'preferredWorkoutTime',
        'equipment', 'sleepHours', 'steps', 'dietaryPreference', 'water', 'injuries',
        'bodyFat', 'heartRate', 'trainingDays', 'trainingSplit', 'focusAreas',
        'allergies', 'healthConditions', 'targetWeight', 'targetDate'
      ];
      
      answerFields.forEach(field => {
        if (!formattedAnswers[field]) {
          formattedAnswers[field] = '';
        }
      });
      
      setQuestionnaireAnswers(formattedAnswers);
      setEditedAnswers(formattedAnswers);

      // Weight entries
      const sortedEntries = Array.isArray(entriesFromApi)
        ? [...entriesFromApi].sort((a, b) => new Date(a.date) - new Date(b.date))
        : [];
      setWeightEntries(sortedEntries);

      // BMI: prefer backend value; fallback to local calculation
      if (typeof bmiFromApi === 'number') {
        setBmi(Number(bmiFromApi.toFixed(1)));
      } else {
        const heightCm = user.height;
        const latestWeight = (sortedEntries.length > 0 ? sortedEntries[sortedEntries.length - 1].weightKg : user.weight);
        if (heightCm && latestWeight) {
          const hM = Number(heightCm) / 100;
          const bmiCalc = latestWeight / (hM * hM);
          setBmi(Number(bmiCalc.toFixed(1)));
        }
      }

      // Trend removed from UI; no longer computing 30-day change
    } catch (error) {
      console.error('Error fetching user details:', error);
      // Fallback to default data if API call fails
      setUserDetails({
        username: currentUser.email ? currentUser.email.split('@')[0] : 'Guest',
        email: currentUser.email || 'user@example.com',
        joinDate: new Date().toLocaleDateString(),
        lastActive: new Date().toLocaleString(),
        weight: 75,
        height: 180,
        bodyFat: 18.5,
        age: 28,
        gender: 'Male',
        pronouns: 'they/them'
      });
      
      setQuestionnaireAnswers({
        fitnessGoal: 'Lose weight',
        experienceLevel: 'Intermediate',
        workoutFrequency: '4-5 days/week',
        dietaryPreference: 'Normal diet',
        allergies: 'None',
        healthConditions: 'None',
        targetWeight: '70kg',
        targetDate: '6 months'
      });
    } finally {
      setLoading(false);
    }
  };

  // Handle input changes for user details
  const handleDetailChange = (field, value) => {
    setEditedDetails(prev => ({ ...prev, [field]: value }));
  };

  // Handle input changes for questionnaire answers
  const handleAnswerChange = (field, value) => {
    setEditedAnswers(prev => ({ ...prev, [field]: value }));
  };

  // User preferences to highlight
  const IMPORTANT_ANSWER_KEYS = [
    'Fitness Goal',
    'Experience Level',
    'Preferred Workout Time',
    'Dietary Preference',
    'Injuries / Limitations',
    'Training Days per Week'
  ];

  // BMI helpers
  const getBmiCategory = (val) => {
    if (!val || isNaN(val)) return 'Unknown';
    if (val < 18.5) return 'Underweight';
    if (val < 25) return 'Normal';
    if (val < 30) return 'Overweight';
    return 'Obese';
  };

  const BMI_SCALE_MIN = 12;
  const BMI_SCALE_MAX = 40;

  const bmiPosPercent = (() => {
    if (!bmi || isNaN(bmi)) return 0;
    const clamped = Math.max(BMI_SCALE_MIN, Math.min(BMI_SCALE_MAX, Number(bmi)));
    return ((clamped - BMI_SCALE_MIN) / (BMI_SCALE_MAX - BMI_SCALE_MIN)) * 100;
  })();

  const bmiCategory = getBmiCategory(Number(bmi));

  // Build precise category stops for the BMI scale background
  const toPercent = (threshold) => ((threshold - BMI_SCALE_MIN) / (BMI_SCALE_MAX - BMI_SCALE_MIN)) * 100;
  const underEnd = toPercent(18.5);
  const normalEnd = toPercent(25);
  const overweightEnd = toPercent(30);
  const gradientBackground = `linear-gradient(to right,
    #3498db 0%,
    #3498db ${underEnd}%,
    #38a169 ${underEnd}%,
    #38a169 ${normalEnd}%,
    #ecc94b ${normalEnd}%,
    #ecc94b ${overweightEnd}%,
    #e53e3e ${overweightEnd}%,
    #e53e3e 100%
  )`;

  // Sports energy calculation (100 kcal)
  const weightForCalc = Number(userDetails?.weight) || 70;
  const kcalPerMinute = (MET, weightKg) => (MET * 3.5 * weightKg) / 200;
  const minutesToBurn100 = (MET) => Math.ceil(100 / Math.max(0.001, kcalPerMinute(MET, weightForCalc)));

  const SPORTS_MET = [
    { name: 'Running (8 km/h)', MET: 8.3 },
    { name: 'Cycling (moderate)', MET: 7.5 },
    { name: 'Swimming (moderate)', MET: 6.0 },
    { name: 'Jump Rope', MET: 12.3 },
    { name: 'Soccer', MET: 7.0 },
    { name: 'Basketball', MET: 6.5 },
    { name: 'Tennis', MET: 7.3 },
    { name: 'Walking (brisk)', MET: 4.3 },
    { name: 'Yoga', MET: 3.0 },
    { name: 'HIIT (moderate)', MET: 8.0 }
  ];

  // Save edited profile
  const saveProfile = async () => {
    try {
      setProfileMessage('');
      
      // Update user details and answers in a single request
      const baseUrl = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
      const response = await axios.put(`${baseUrl}/users/${currentUser.uid}/profile`, {
        userDetails: editedDetails,
        answers: editedAnswers
      }, {
        headers: { 'x-auth-token': localStorage.getItem('token') }
      });
      
      // Update local state with response data
      if (response.data && response.data.user) {
        setUserDetails({
          ...userDetails,
          ...editedDetails,
          ...response.data.user
        });
        
        // Update questionnaire answers from response if available
        if (response.data.answers) {
          setQuestionnaireAnswers({
            ...questionnaireAnswers,
            ...editedAnswers,
            ...response.data.answers
          });
        } else {
          setQuestionnaireAnswers({
            ...questionnaireAnswers,
            ...editedAnswers
          });
        }
      } else {
        // Fallback to edited values if response doesn't contain updated data
        setUserDetails({
          ...userDetails,
          ...editedDetails
        });
        setQuestionnaireAnswers({
          ...questionnaireAnswers,
          ...editedAnswers
        });
      }
      
      setEditMode(false);
      setProfileMessage('Profile updated successfully');
      
      // Clear message after 3 seconds
      setTimeout(() => {
        setProfileMessage('');
      }, 3000);
    } catch (error) {
      console.error('Error updating profile:', error);
      setProfileMessage('Failed to update profile');
      
      // Clear error message after 3 seconds
      setTimeout(() => {
        setProfileMessage('');
      }, 3000);
    }
  };

  useEffect(() => {
    fetchUserDetails();
  }, [currentUser]);

  if (!currentUser) {
    return (
      <div className="profile-container">
        <h2>User Profile</h2>
        <p>Please log in to view your profile.</p>
        <div className="login-prompt">
          <Link to="/login" className="login-btn">Login</Link>
          <Link to="/signup" className="signup-btn">Sign Up</Link>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="profile-container">
        <div className="loading-spinner">Loading your profile...</div>
      </div>
    );
  }

  return (
    <div className="profile-container">
      <h2>Your Fitness Profile</h2>
      
      {/* User Profile Card */}
      <div className="profile-card">
        <div className="profile-header">
          <div className="profile-avatar">
            <div className="avatar-icon">👤</div>
          </div>
          <div className="profile-info">
            <h3>{userDetails.username}</h3>
            <p>{userDetails.email}</p>
            <div className="profile-meta">
              <span className="meta-item">Joined: {userDetails.joinDate}</span>
              <span className="meta-item">Last Active: {userDetails.lastActive}</span>
            </div>
          </div>
          <div className="profile-actions">
            {!editMode ? (
              <>
                <button className="edit-profile-btn" onClick={() => {
                  // Reset edited details to current values before entering edit mode
                  setEditedDetails({...userDetails});
                  setEditedAnswers({...questionnaireAnswers});
                  setEditMode(true);
                }}>
                  <FaEdit /> Edit Profile
                </button>
                <button className="open-chatbot-btn" onClick={openGeminiChat}>
                  <FaRobot /> Open Chatbot
                </button>
              </>
            ) : (
              <div className="edit-actions">
                <button className="save-profile-btn" onClick={saveProfile}>
                  <FaSave /> Save
                </button>
                <button className="cancel-edit-btn" onClick={() => {
                  // Reset any changes when canceling
                  setEditMode(false);
                  setProfileMessage('');
                }}>
                  <FaTimes /> Cancel
                </button>
              </div>
            )}
          </div>
        </div>
        {profileMessage && <div className="profile-message">{profileMessage}</div>}
      </div>

      {/* Requested Two-Section Grid: Answers + BMI */}
      <div className="user-details-grid">
        {/* User Preferences (Editable) */}
        <div className="questionnaire-answers-card">
          <h3>Your Preferences</h3>
          <div className="answers-list">
            {Object.entries({
              'Fitness Goal': { key: 'fitnessGoal', value: questionnaireAnswers.fitnessGoal },
              'Experience Level': { key: 'experienceLevel', value: questionnaireAnswers.experienceLevel },
              'Preferred Workout Time': { key: 'preferredWorkoutTime', value: questionnaireAnswers.preferredWorkoutTime },
              'Dietary Preference': { key: 'dietaryPreference', value: questionnaireAnswers.dietaryPreference },
              'Injuries / Limitations': { key: 'injuries', value: questionnaireAnswers.injuries },
              'Training Days per Week': { key: 'trainingDays', value: questionnaireAnswers.trainingDays }
            })
              .filter(([label]) => IMPORTANT_ANSWER_KEYS.includes(label))
              .filter(([, item]) => item.type === 'details' || (item.value !== undefined && item.value !== null && String(item.value).trim() !== ''))
              .map(([label, item]) => (
                <div key={label} className="answer-item">
                  <span className="answer-label">{label}:</span>
                  {editMode ? (
                    item.type === 'details' ? (
                      <input
                        type="number"
                        className="edit-input"
                        value={editedDetails[item.key] || ''}
                        onChange={(e) => handleDetailChange(item.key, e.target.value)}
                      />
                    ) : (
                      <input
                        type="text"
                        className="edit-input"
                        value={editedAnswers[item.key] || ''}
                        onChange={(e) => handleAnswerChange(item.key, e.target.value)}
                      />
                    )
                  ) : (
                    <span className="answer-value">{item.value}</span>
                  )}
                </div>
              ))}
            {Object.values({
              fitnessGoal: questionnaireAnswers.fitnessGoal,
              experienceLevel: questionnaireAnswers.experienceLevel,
              preferredWorkoutTime: questionnaireAnswers.preferredWorkoutTime,
              dietaryPreference: questionnaireAnswers.dietaryPreference,
              injuries: questionnaireAnswers.injuries,
              trainingDays: questionnaireAnswers.trainingDays
            }).every(v => !v || String(v).trim() === '') && (
              <div className="answer-item">
                <span className="answer-label">No answers available</span>
                <span className="answer-value">Complete onboarding to see insights.</span>
              </div>
            )}
          </div>
        </div>

        {/* BMI Scale */}
        <div className="user-details-card bmi-card">
          <BMICalculator defaultHeightCm={userDetails?.height} defaultWeightKg={userDetails?.weight} />
        </div>
      </div>

      {/* Removed sections: Personal Information, Your Answers, Past Sessions */}

      {/* BMI and Weight Trend removed per request: no Body Metrics or Weight History */}

      {/* Removed duplicate BMI and sports sections; placed near profile card */}

      {/* Quick Links removed per request */}

      {/* AI Chatbot integration */}
      <AIAgent onAssist={handleChatbotAssist} onOpenGeminiChat={openGeminiChat} />

      {/* Maximized Chatbox Container */}
      {isMaximizedChatbox && (
        <div className="maximized-chatbox-container">
          <div className="maximized-chatbox-header">
            <h3>AI Assistant</h3>
            <button 
              className="minimize-chatbox-btn"
              onClick={toggleChatboxMode}
              title="Minimize"
            >
              <FaTimes />
            </button>
          </div>
          <div className="maximized-chatbox-content">
            <GeminiChat />
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;
