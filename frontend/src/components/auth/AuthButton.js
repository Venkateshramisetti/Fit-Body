import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

const AuthButton = ({ children, onClick, className = '', ...props }) => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  const handleClick = (e) => {
    if (!currentUser) {
      // If user is not authenticated, redirect to login page
      e.preventDefault();
      e.stopPropagation();
      navigate('/login');
      return;
    }

    // If authenticated, call the original onClick handler
    if (onClick) {
      onClick(e);
    }
  };

  return (
    <button
      onClick={handleClick}
      className={`auth-button ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};

export default AuthButton;