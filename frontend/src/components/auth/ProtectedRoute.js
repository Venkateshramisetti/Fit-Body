import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

const ProtectedRoute = ({ children }) => {
    const { currentUser, isLoading } = useAuth();

    // If still loading authentication status, show nothing or a loading indicator
    if (isLoading) {
        return null;
    }

    // If user is not authenticated, redirect to login page
    if (!currentUser) {
        return <Navigate to="/login" replace />;
    }

    // If user is authenticated, render the protected content
    return children;
};

export default ProtectedRoute;