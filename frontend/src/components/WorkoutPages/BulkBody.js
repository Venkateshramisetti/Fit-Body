import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import './BulkBody.css';

const BulkBody = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  if (!currentUser) {
    return (
      <div className="workout-program-container bulk-body">
        <h2>Bulk Body</h2>
        <p>Please log in to access your bulking plan.</p>
      </div>
    );
  }

  return (
    <div className="workout-program-container bulk-body red-gradient" style={{ padding: '2rem' }}>
      <button 
        className="back-button" 
        onClick={() => navigate(-1)}
        style={{ 
          position: 'absolute', 
          top: '1rem', 
          left: '1rem', 
          background: 'var(--dark-red)', 
          color: 'white',
          border: 'none',
          padding: '0.5rem 1rem',
          borderRadius: '4px',
          cursor: 'pointer'
        }}
      >
        ← Back
      </button>
      
      <h2 style={{ color: 'white', marginTop: '2rem' }}>Bulk Body</h2>
      <p style={{ color: 'white' }}>Build muscle mass and strength with a personalized plan tailored to your profile.</p>
      <button
        className="workout-program-button bulk-button"
        onClick={() => navigate('/plan/bulk')}
        style={{ 
          background: 'var(--primary-red)', 
          color: 'white',
          border: 'none',
          padding: '0.75rem 1.5rem',
          borderRadius: '4px',
          marginTop: '1rem',
          cursor: 'pointer',
          fontWeight: 'bold'
        }}
      >
        Start Personalized Bulking Plan
      </button>
    </div>
  );
};

export default BulkBody;