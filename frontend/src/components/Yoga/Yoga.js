import React, { useState, useMemo } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Link } from 'react-router-dom';
import './Yoga.css';
import AIAgent from '../AIAgent/AIAgent';


const Yoga = () => {
  const { currentUser } = useAuth();

  // AI chatbot assistance handler
  const handleChatbotAssist = (message) => {
    console.log('Chatbot assistance in yoga:', message);
    // Additional logic can be added here based on chatbot responses
  };

  // Explore and cover state
  const [selectedCategory, setSelectedCategory] = useState(null);

  const yogaOptions = useMemo(() => [
    { key: 'balanced', title: 'Balanced Flow', desc: 'Gentle mix of breath, mobility, and strength' },
    { key: 'flexibility', title: 'Flexibility Focus', desc: 'Stretching sequences for hips, hamstrings, spine' },
    { key: 'strength', title: 'Strength Builder', desc: 'Core and full-body holds with control' },
    { key: 'mindfulness', title: 'Mindfulness & Breathwork', desc: 'Relaxation, pranayama, calm focus' },
    { key: 'back-care', title: 'Back Care & Mobility', desc: 'Soft back-friendly movement and release' },
    { key: 'morning', title: 'Morning Energy', desc: 'Energizing start of day' },
    { key: 'sleep', title: 'Sleep Support', desc: 'Wind down for better sleep' },
    { key: 'prenatal', title: 'Prenatal', desc: 'Safe routines for pregnancy' },
    { key: 'senior', title: 'Senior-Friendly', desc: 'Low-impact, joint-friendly' }
  ], []);





  if (!currentUser) {
    // Redirect to login if user is not authenticated
    return (
      <div className="yoga-container">
        <h2>Yoga Sessions</h2>
        <p>Please log in to access yoga sessions.</p>
        <div className="login-prompt">
          <Link to="/login" className="login-btn">Login</Link>
          <Link to="/signup" className="signup-btn">Sign Up</Link>
        </div>
      </div>
    );
  }

  // Sample yoga sessions data
  const yogaSessions = [
    {
      id: 1,
      title: 'Morning Yoga Flow',
      duration: '20 min',
      level: 'Beginner',
      description: 'Start your day with this gentle morning flow to wake up your body and mind.',
      image: 'https://images.unsplash.com/photo-1599926600979-3a7e10334bd6?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 2,
      title: 'Stress Relief Yoga',
      duration: '30 min',
      level: 'All Levels',
      description: 'Release tension and stress with this calming yoga practice focused on deep breathing and gentle stretches.',
      image: 'https://images.unsplash.com/photo-1530281700549-e82e7bf110d6?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 3,
      title: 'Strength & Flexibility',
      duration: '45 min',
      level: 'Intermediate',
      description: 'Build strength and improve flexibility with this dynamic yoga session.',
      image: 'https://images.unsplash.com/photo-1534430480872-3498386e7856?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 4,
      title: 'Evening Wind Down',
      duration: '25 min',
      level: 'Beginner',
      description: 'Prepare your body for sleep with this relaxing evening yoga practice.',
      image: 'https://images.unsplash.com/photo-1528164344705-47542687000d?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'
    }
  ];

  const handleStartSession = (sessionId) => {
    // In a real application, this would start the selected yoga session
    console.log(`Starting yoga session with ID: ${sessionId}`);
    // For now, we'll just show an alert
    alert(`Starting yoga session: ${yogaSessions.find(s => s.id === sessionId).title}`);
  };

  return (
    <div className="yoga-container">
      <h2>Yoga Sessions</h2>
      <p className="yoga-description">
        Explore our collection of yoga sessions designed to improve flexibility, balance, and mental wellbeing.
        Choose a session that matches your fitness level and goals.
      </p>

      {/* Explore Yoga */}
      <div className="explore-panel">
        <div className="explore-header">
          <div className="explore-title">Explore Yoga</div>
          {selectedCategory && (
            <button className="link-btn" onClick={() => setSelectedCategory(null)}>Change Category</button>
          )}
        </div>
        {!selectedCategory ? (
          <div className="explore-grid">
            {yogaOptions.map(opt => (
              <div
                key={opt.key}
                role="button"
                className="explore-card"
                onClick={() => setSelectedCategory(opt.key)}
              >
                <div className="explore-card-title">{opt.title}</div>
                <div className="explore-card-desc">{opt.desc}</div>
              </div>
            ))}
          </div>
        ) : (
          <div className="selected-info">
            <ul className="selected-list">
              <li>Breathing + warm-up (5 min)</li>
              <li>Core flow (10 min)</li>
              <li>Balance + flexibility (10 min)</li>
              <li>Cool down (5 min)</li>
            </ul>
          </div>
        )}
      </div>



      {/* Back to Profile button */}
      <div className="back-to-profile">
        <Link to="/home" className="back-btn">Back to Home</Link>
      </div>

      {/* AI Chatbot integration */}
      <AIAgent onAssist={handleChatbotAssist} />
    </div>
  );
};

export default Yoga;