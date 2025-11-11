import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import './RecompositionBody.css';

const RecompositionBody = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  if (!currentUser) {
    return (
      <div className="workout-program-container recomposition">
        <h2>Recomposition</h2>
        <p>Please log in to access your recomposition plan.</p>
      </div>
    );
  }

  return (
    <div className="workout-program-container recomposition" style={{ padding: '2rem' }}>
      <h2>Recomposition</h2>
      <p>Achieve muscle gain and fat loss simultaneously with a personalized plan.</p>
      <button
        className="workout-program-button recomposition-button"
        onClick={() => navigate('/plan/recomposition')}
      >
        Start Personalized Recomposition Plan
      </button>
    </div>
  );
};

export default RecompositionBody;