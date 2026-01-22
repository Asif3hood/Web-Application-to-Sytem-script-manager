import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { login as authLogin } from '../services/auth';
import './../styles/hacker-theme.css';

const Login = ({ onLogin }) => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        
        try {
            const result = await authLogin(username, password);
            
            if (result.success) {
                onLogin(result.user);
                navigate('/dashboard');
            } else {
                setError(result.message || 'Invalid credentials');
            }
        } catch (err) {
            setError(err.response?.data?.message || 'Connection failed. Check if backend is running.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="hacker-theme d-flex align-items-center justify-content-center min-vh-100">
            <div className="terminal-bg p-5" style={{ width: '400px' }}>
                <div className="text-center mb-4">
                    <h1 className="glow-text">SYSTEM CONTROL v2.0</h1>
                    <div className="scan-line"></div>
                    <p className="terminal-text mt-2">Secure JWT Authentication</p>
                </div>
                
                <form onSubmit={handleSubmit}>
                    <div className="mb-3">
                        <label className="form-label terminal-text">USERNAME</label>
                        <input
                            type="text"
                            className="form-control terminal-input"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            required
                            disabled={loading}
                            autoFocus
                        />
                    </div>
                    
                    <div className="mb-4">
                        <label className="form-label terminal-text">PASSWORD</label>
                        <input
                            type="password"
                            className="form-control terminal-input"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            disabled={loading}
                        />
                    </div>
                    
                    {error && (
                        <div className="alert terminal-bg border-danger mb-3" role="alert">
                            <span className="text-danger">⚠️ {error}</span>
                        </div>
                    )}
                    
                    <button 
                        type="submit" 
                        className="btn btn-terminal w-100"
                        disabled={loading}
                    >
                        {loading ? (
                            <>
                                <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                                AUTHENTICATING...
                            </>
                        ) : (
                            'ACCESS SYSTEM'
                        )}
                    </button>
                </form>
                
                <div className="mt-4 text-center">
                    <div className="terminal-text mb-2">
                        <small>Default Credentials:</small>
                    </div>
                    <div className="terminal-text">
                        <code className="bg-dark p-1">admin</code> / <code className="bg-dark p-1">admin123</code>
                    </div>
                    <div className="mt-2">
                        <small className="text-muted">JWT Token Authentication Enabled</small>
                    </div>
                </div>
                
                {/* Connection Status */}
                <div className="mt-3 text-center">
                    <small className="text-warning">
                        Backend: {process.env.REACT_APP_API_URL || 'http://localhost:5000'}
                    </small>
                </div>
            </div>
        </div>
    );
};

export default Login;