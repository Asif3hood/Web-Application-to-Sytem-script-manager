import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import './styles/hacker-theme.css';

const App = () => {
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        checkAuth();
    }, []);

    const checkAuth = () => {
        const token = localStorage.getItem('token');
        const storedUser = localStorage.getItem('user');
        
        if (token && storedUser) {
            setIsAuthenticated(true);
            setUser(JSON.parse(storedUser));
        }
        setLoading(false);
    };

    const handleLogin = (userData) => {
        setIsAuthenticated(true);
        setUser(userData);
    };

    const handleLogout = () => {
        setIsAuthenticated(false);
        setUser(null);
        localStorage.removeItem('token');
        localStorage.removeItem('user');
    };

    if (loading) {
        return (
            <div className="hacker-theme d-flex align-items-center justify-content-center min-vh-100">
                <div className="text-center">
                    <div className="spinner-border text-success mb-3" role="status">
                        <span className="visually-hidden">Loading...</span>
                    </div>
                    <div className="terminal-text">INITIALIZING SYSTEM...</div>
                </div>
            </div>
        );
    }

    return (
        <Router>
            <div className="hacker-theme">
                <Routes>
                    <Route 
                        path="/login" 
                        element={
                            !isAuthenticated ? 
                            <Login onLogin={handleLogin} /> : 
                            <Navigate to="/dashboard" />
                        } 
                    />
                    <Route 
                        path="/dashboard/*" 
                        element={
                            isAuthenticated ? 
                            <Dashboard user={user} onLogout={handleLogout} /> : 
                            <Navigate to="/login" />
                        } 
                    />
                    <Route 
                        path="/" 
                        element={
                            <Navigate to={isAuthenticated ? "/dashboard" : "/login"} />
                        } 
                    />
                </Routes>
            </div>
        </Router>
    );
};

export default App;