import axios from 'axios';

// Use environment variable or default
const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';
console.log('API URL:', API_URL);

// ==================== TOKEN MANAGEMENT ====================

// Get token from localStorage
export const getToken = () => {
    const token = localStorage.getItem('token');
    console.log('Retrieved token:', token ? token.substring(0, 20) + '...' : 'No token');
    return token;
};

// Set token in localStorage
export const setToken = (token) => {
    console.log('Setting token:', token.substring(0, 20) + '...');
    localStorage.setItem('token', token);
};

// Get refresh token
export const getRefreshToken = () => {
    return localStorage.getItem('refreshToken');
};

// Set refresh token
export const setRefreshToken = (refreshToken) => {
    localStorage.setItem('refreshToken', refreshToken);
};

// Get user from localStorage
export const getUser = () => {
    const userStr = localStorage.getItem('user');
    if (userStr) {
        try {
            return JSON.parse(userStr);
        } catch (error) {
            console.error('Failed to parse user from localStorage:', error);
            return null;
        }
    }
    return null;
};

// Set user in localStorage
export const setUser = (user) => {
    localStorage.setItem('user', JSON.stringify(user));
};

// ==================== AUTHENTICATION FUNCTIONS ====================

// Login function
export const login = async (username, password) => {
    console.log('Login attempt for user:', username);
    console.log('API endpoint:', `${API_URL}/api/login`);
    
    try {
        const response = await axios.post(`${API_URL}/api/login`, {
            username,
            password
        }, {
            timeout: 10000,
            headers: {
                'Content-Type': 'application/json'
            }
        });
        
        console.log('Login response:', response.data);
        
        if (response.data.success) {
            setToken(response.data.token);
            if (response.data.refreshToken) {
                setRefreshToken(response.data.refreshToken);
            }
            setUser(response.data.user);
            
            console.log('Login successful, token saved');
            
            return {
                success: true,
                user: response.data.user
            };
        } else {
            console.log('Login failed:', response.data.message);
            return {
                success: false,
                message: response.data.message || 'Login failed'
            };
        }
    } catch (error) {
        console.error('Login error details:', {
            message: error.message,
            code: error.code,
            response: error.response?.data,
            status: error.response?.status,
            url: error.config?.url
        });
        
        let message = 'Connection failed';
        
        if (error.response) {
            // Server responded with error
            if (error.response.status === 401) {
                message = 'Invalid username or password';
            } else if (error.response.status === 404) {
                message = 'Login endpoint not found. Check backend is running.';
            } else if (error.response.status === 500) {
                message = 'Server error. Please try again.';
            } else {
                message = error.response.data?.message || `Server error: ${error.response.status}`;
            }
        } else if (error.code === 'ECONNREFUSED') {
            message = 'Cannot connect to server. Make sure backend is running on port 5000.';
        } else if (error.code === 'ETIMEDOUT' || error.code === 'ECONNABORTED') {
            message = 'Connection timeout. Server might be busy or not responding.';
        } else if (error.request) {
            // Request made but no response
            message = 'No response from server. Please check if backend is running.';
        } else {
            message = error.message || 'An unexpected error occurred';
        }
        
        return {
            success: false,
            message
        };
    }
};

// Logout function
export const logout = () => {
    console.log('Logging out...');
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    
    // Redirect to login page
    window.location.href = '/login';
};

// Check if user is authenticated
export const isAuthenticated = () => {
    const token = getToken();
    if (!token) {
        console.log('No token found, user not authenticated');
        return false;
    }
    
    try {
        // Decode JWT token to check expiry
        const payload = JSON.parse(atob(token.split('.')[1]));
        const isExpired = payload.exp * 1000 < Date.now();
        
        if (isExpired) {
            console.log('Token expired, user not authenticated');
            localStorage.removeItem('token');
            localStorage.removeItem('refreshToken');
            localStorage.removeItem('user');
            return false;
        }
        
        console.log('User authenticated, token valid');
        return true;
    } catch (error) {
        console.error('Failed to decode token:', error);
        return false;
    }
};

// Get current user
export const getCurrentUser = () => {
    return getUser();
};

// Check user permissions
export const hasPermission = (requiredRole) => {
    const user = getUser();
    if (!user) return false;
    
    // Role hierarchy: admin > operator > viewer
    const roleHierarchy = {
        viewer: 1,
        operator: 2,
        admin: 3
    };
    
    const userRoleLevel = roleHierarchy[user.role] || 0;
    const requiredRoleLevel = roleHierarchy[requiredRole] || 0;
    
    return userRoleLevel >= requiredRoleLevel;
};

// ==================== AXIOS INSTANCE CONFIGURATION ====================

// Create axios instance with base configuration
export const api = axios.create({
    baseURL: `${API_URL}/api`,
    timeout: 15000,
    headers: {
        'Content-Type': 'application/json'
    }
});

// Request interceptor to add token
api.interceptors.request.use(
    (config) => {
        const token = getToken();
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
            console.log(`Adding token to ${config.method.toUpperCase()} ${config.url}`);
        } else {
            console.warn(`No token found for ${config.method.toUpperCase()} ${config.url}`);
        }
        return config;
    },
    (error) => {
        console.error('Request interceptor error:', error);
        return Promise.reject(error);
    }
);

// Response interceptor to handle errors and token refresh
api.interceptors.response.use(
    (response) => {
        console.log(`API Response ${response.status}: ${response.config.url}`);
        return response;
    },
    async (error) => {
        const originalRequest = error.config;
        
        console.error('API Error:', {
            url: originalRequest?.url,
            method: originalRequest?.method,
            status: error.response?.status,
            message: error.response?.data?.error || error.response?.data?.message,
            error: error.message
        });
        
        // If token expired (401) and not already retrying
        if (error.response?.status === 401 && !originalRequest._retry) {
            originalRequest._retry = true;
            
            console.log('Token expired, attempting refresh...');
            
            try {
                const refreshToken = getRefreshToken();
                if (!refreshToken) {
                    console.log('No refresh token available, logging out');
                    logout();
                    return Promise.reject(error);
                }
                
                // Try to refresh token
                const response = await axios.post(`${API_URL}/api/refresh-token`, {
                    refreshToken
                });
                
                if (response.data.success) {
                    // Update tokens
                    setToken(response.data.token);
                    
                    // Retry original request
                    originalRequest.headers.Authorization = `Bearer ${response.data.token}`;
                    console.log('Token refreshed, retrying request');
                    return api(originalRequest);
                } else {
                    console.log('Token refresh failed');
                    logout();
                }
            } catch (refreshError) {
                console.error('Token refresh error:', refreshError);
                logout();
            }
        }
        
        // Handle other errors
        if (error.response?.status === 403) {
            console.error('Access denied. Insufficient permissions.');
        } else if (error.response?.status === 429) {
            console.error('Too many requests. Please try again later.');
        } else if (error.response?.status >= 500) {
            console.error('Server error. Please try again later.');
        }
        
        return Promise.reject(error);
    }
);

// ==================== TOKEN REFRESH MANAGEMENT ====================

let refreshInterval = null;

// Start automatic token refresh
export const startTokenRefresh = () => {
    if (refreshInterval) {
        clearInterval(refreshInterval);
    }
    
    // Refresh token 5 minutes before expiry
    refreshInterval = setInterval(async () => {
        if (!isAuthenticated()) {
            console.log('User not authenticated, stopping token refresh');
            stopTokenRefresh();
            return;
        }
        
        try {
            const refreshToken = getRefreshToken();
            if (!refreshToken) {
                console.log('No refresh token available');
                logout();
                return;
            }
            
            console.log('Refreshing token...');
            const response = await axios.post(`${API_URL}/api/refresh-token`, {
                refreshToken
            });
            
            if (response.data.success) {
                setToken(response.data.token);
                console.log('Token refreshed successfully');
            } else {
                console.log('Token refresh failed');
                logout();
            }
        } catch (error) {
            console.error('Token refresh failed:', error);
            logout();
        }
    }, 5 * 60 * 1000); // Check every 5 minutes
    
    console.log('Token refresh started');
};

// Stop token refresh
export const stopTokenRefresh = () => {
    if (refreshInterval) {
        clearInterval(refreshInterval);
        refreshInterval = null;
        console.log('Token refresh stopped');
    }
};

// ==================== USER PROFILE FUNCTIONS ====================

// Get user profile
export const getProfile = async () => {
    try {
        const response = await api.get('/profile');
        return {
            success: true,
            profile: response.data
        };
    } catch (error) {
        console.error('Failed to fetch profile:', error);
        return {
            success: false,
            message: error.response?.data?.error || 'Failed to fetch profile'
        };
    }
};

// Update profile
export const updateProfile = async (profileData) => {
    try {
        const response = await api.put('/profile', profileData);
        if (response.data.success) {
            // Update user in localStorage
            const currentUser = getUser();
            setUser({ ...currentUser, ...profileData });
        }
        return response.data;
    } catch (error) {
        console.error('Failed to update profile:', error);
        return {
            success: false,
            message: error.response?.data?.error || 'Failed to update profile'
        };
    }
};

// Change password
export const changePassword = async (currentPassword, newPassword) => {
    try {
        const response = await api.post('/change-password', {
            currentPassword,
            newPassword
        });
        return response.data;
    } catch (error) {
        console.error('Failed to change password:', error);
        return {
            success: false,
            message: error.response?.data?.error || 'Failed to change password'
        };
    }
};

// ==================== SESSION MANAGEMENT ====================

// Check session validity
export const checkSession = async () => {
    try {
        await api.get('/session-check');
        return true;
    } catch (error) {
        console.error('Session check failed:', error);
        return false;
    }
};

// ==================== ACTIVITY TRACKING ====================

let activityTimeout = null;
const SESSION_TIMEOUT = 30 * 60 * 1000; // 30 minutes

// Start activity tracking
export const startActivityTracking = () => {
    console.log('Starting activity tracking');
    
    // Reset activity timeout on user activity
    const resetActivityTimer = () => {
        if (activityTimeout) {
            clearTimeout(activityTimeout);
        }
        
        activityTimeout = setTimeout(() => {
            console.log('Session timeout due to inactivity');
            logout();
        }, SESSION_TIMEOUT);
    };
    
    // Track user activity
    const events = ['click', 'keypress', 'mousemove', 'scroll', 'touchstart'];
    events.forEach(event => {
        document.addEventListener(event, resetActivityTimer, { passive: true });
    });
    
    // Initialize timer
    resetActivityTimer();
};

// Stop activity tracking
export const stopActivityTracking = () => {
    console.log('Stopping activity tracking');
    
    if (activityTimeout) {
        clearTimeout(activityTimeout);
        activityTimeout = null;
    }
    
    const events = ['click', 'keypress', 'mousemove', 'scroll', 'touchstart'];
    events.forEach(event => {
        document.removeEventListener(event, startActivityTracking);
    });
};

// ==================== WEBSOCKET AUTHENTICATION ====================

// Create authenticated WebSocket connection
export const createAuthenticatedWebSocket = (processId) => {
    const token = getToken();
    if (!token) {
        throw new Error('No authentication token available');
    }
    
    console.log('Creating WebSocket connection for process:', processId);
    
    const ws = new WebSocket(`ws://localhost:8080?token=${token}&processId=${processId}`);
    
    // Add authentication handshake
    ws.onopen = () => {
        console.log('WebSocket connected, sending authentication');
        ws.send(JSON.stringify({
            type: 'authenticate',
            token,
            processId
        }));
    };
    
    ws.onerror = (error) => {
        console.error('WebSocket error:', error);
    };
    
    ws.onclose = (event) => {
        console.log('WebSocket closed:', event.code, event.reason);
    };
    
    return ws;
};

// ==================== INITIALIZATION ====================

// Initialize auth system
export const initializeAuth = () => {
    console.log('Initializing authentication system...');
    
    if (isAuthenticated()) {
        console.log('User is authenticated, starting token refresh');
        startTokenRefresh();
        startActivityTracking();
    } else {
        console.log('User is not authenticated');
    }
    
    // Listen for storage events (for multiple tabs)
    window.addEventListener('storage', (event) => {
        if (event.key === 'token' && !event.newValue) {
            // Token was cleared in another tab
            console.log('Token cleared in another tab, logging out');
            logout();
        }
    });
};

// ==================== DEBUG UTILITIES ====================

// Debug function to check auth state
export const debugAuthState = () => {
    const state = {
        hasToken: !!getToken(),
        token: getToken() ? getToken().substring(0, 20) + '...' : null,
        hasRefreshToken: !!getRefreshToken(),
        user: getUser(),
        isAuthenticated: isAuthenticated(),
        apiUrl: API_URL
    };
    
    console.log('Auth Debug State:', state);
    return state;
};

// Test API connection
export const testAPIConnection = async () => {
    try {
        const response = await axios.get(`${API_URL}/health`, { timeout: 5000 });
        return {
            success: true,
            status: response.status,
            data: response.data
        };
    } catch (error) {
        return {
            success: false,
            message: error.message,
            status: error.response?.status
        };
    }
};

// Export default api instance
export default api;