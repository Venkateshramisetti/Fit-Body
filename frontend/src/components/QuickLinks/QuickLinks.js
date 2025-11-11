import React from 'react';
import { Link } from 'react-router-dom';
import './QuickLinks.css';

const QuickLinks = () => {
  return (
    <div className="quick-links-section">
      <h3>Quick Links</h3>
      <div className="quick-links-grid">
        <Link to="/goals" className="quick-link-card">
          <div className="quick-link-icon">🎯</div>
          <div className="quick-link-text">Workout Goals</div>
        </Link>
        <Link to="/yoga" className="quick-link-card">
          <div className="quick-link-icon">🧘</div>
          <div className="quick-link-text">Yoga Sessions</div>
        </Link>
        <Link to="/meals" className="quick-link-card">
          <div className="quick-link-icon">🍎</div>
          <div className="quick-link-text">Meal Plans</div>
        </Link>
        <Link to="/notes" className="quick-link-card">
          <div className="quick-link-icon">📝</div>
          <div className="quick-link-text">Your Notes</div>
        </Link>
        <Link to="/profile" className="quick-link-card">
          <div className="quick-link-icon">👤</div>
          <div className="quick-link-text">Edit Profile</div>
        </Link>
      </div>
    </div>
  );
};

export default QuickLinks;