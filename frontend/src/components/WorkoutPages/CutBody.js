import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import './CutBody.css';

const CutBody = () => {
  const { currentUser } = useAuth();

  if (!currentUser) {
    return (
      <div className="workout-program-container cut-body">
        <h2>Cut Body</h2>
        <p>Please log in to access your cutting plan.</p>
      </div>
    );
  }

  // Auto-redirect authenticated users directly to the personalized cut plan
  return <Navigate to="/plan/cut" replace />;
};

export default CutBody;