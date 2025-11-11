import React from 'react';
import { useNavigate } from 'react-router-dom';
import './LandingPage.css';

const LandingPage = () => {
  const navigate = useNavigate();

  const handleContinueClick = () => {
    navigate('/login');
  };

  return (
    <section className="landing-page">
      <div className="landing-content">
        <h1>Transform Your Fitness Journey with AI</h1>
        <p>Experience personalized workout plans, nutrition guidance, and real-time feedback powered by cutting-edge artificial intelligence.</p>
        <button className="continue-button" onClick={handleContinueClick}>
          Continue to Next <span className="arrow-icon">→</span>
        </button>
      </div>
    </section>
  );
};

export default LandingPage;