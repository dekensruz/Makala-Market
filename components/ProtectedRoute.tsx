
import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

const ProtectedRoute: React.FC<{ children: React.ReactElement }> = ({ children }) => {
    const { session, loading } = useAuth();
    
    if (loading) {
        // You can add a loading spinner here
        return <div className="flex justify-center items-center h-screen"><p>Chargement...</p></div>;
    }

    if (!session) {
        return <Navigate to="/login" replace />;
    }

    return children;
};

export default ProtectedRoute;
