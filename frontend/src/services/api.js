import { api, getToken } from './auth';

// Commands Service
export const commandsService = {
    // Get all commands
    getCommands: async () => {
        try {
            const response = await api.get('/commands');
            return {
                success: true,
                commands: response.data.commands || []
            };
        } catch (error) {
            console.error('Failed to fetch commands:', error);
            return {
                success: false,
                message: error.response?.data?.error || 'Failed to fetch commands',
                commands: []
            };
        }
    },

    // Save commands
    saveCommands: async (commands) => {
        try {
            const response = await api.post('/commands', { commands });
            return {
                success: true,
                data: response.data
            };
        } catch (error) {
            console.error('Failed to save commands:', error);
            return {
                success: false,
                message: error.response?.data?.error || 'Failed to save commands'
            };
        }
    },

    // Create new command
    createCommand: async (commandData) => {
        try {
            // Get existing commands
            const existing = await commandsService.getCommands();
            if (!existing.success) {
                return existing;
            }

            const newCommand = {
                id: Date.now().toString(),
                ...commandData,
                status: 'stopped',
                pid: null,
                createdAt: new Date().toISOString(),
                createdBy: JSON.parse(localStorage.getItem('user'))?.username || 'system'
            };

            const updatedCommands = [...existing.commands, newCommand];
            return await commandsService.saveCommands(updatedCommands);
        } catch (error) {
            console.error('Failed to create command:', error);
            return {
                success: false,
                message: error.response?.data?.error || 'Failed to create command'
            };
        }
    },

    // Update command
    updateCommand: async (commandId, commandData) => {
        try {
            const existing = await commandsService.getCommands();
            if (!existing.success) {
                return existing;
            }

            const updatedCommands = existing.commands.map(cmd => 
                cmd.id === commandId 
                    ? { ...cmd, ...commandData, updatedAt: new Date().toISOString() }
                    : cmd
            );

            return await commandsService.saveCommands(updatedCommands);
        } catch (error) {
            console.error('Failed to update command:', error);
            return {
                success: false,
                message: error.response?.data?.error || 'Failed to update command'
            };
        }
    },

    // Delete command
    deleteCommand: async (commandId) => {
        try {
            const existing = await commandsService.getCommands();
            if (!existing.success) {
                return existing;
            }

            const updatedCommands = existing.commands.filter(cmd => cmd.id !== commandId);
            return await commandsService.saveCommands(updatedCommands);
        } catch (error) {
            console.error('Failed to delete command:', error);
            return {
                success: false,
                message: error.response?.data?.error || 'Failed to delete command'
            };
        }
    }
};

// Process Service
export const processService = {
    // Start process
    startProcess: async (processId, command) => {
        try {
            const response = await api.post(`/process/start/${processId}`, { command });
            return {
                success: true,
                data: response.data
            };
        } catch (error) {
            console.error('Failed to start process:', error);
            return {
                success: false,
                message: error.response?.data?.error || 'Failed to start process'
            };
        }
    },

    // Stop process
    stopProcess: async (processId) => {
        try {
            const response = await api.post(`/process/stop/${processId}`);
            return {
                success: true,
                data: response.data
            };
        } catch (error) {
            console.error('Failed to stop process:', error);
            return {
                success: false,
                message: error.response?.data?.error || 'Failed to stop process'
            };
        }
    },

    // Restart process
    restartProcess: async (processId) => {
        try {
            const response = await api.post(`/process/restart/${processId}`);
            return {
                success: true,
                data: response.data
            };
        } catch (error) {
            console.error('Failed to restart process:', error);
            return {
                success: false,
                message: error.response?.data?.error || 'Failed to restart process'
            };
        }
    },

    // Get process status
    getProcessStatus: async (processId) => {
        try {
            const response = await api.get(`/process/status/${processId}`);
            return {
                success: true,
                status: response.data
            };
        } catch (error) {
            console.error('Failed to get process status:', error);
            return {
                success: false,
                message: error.response?.data?.error || 'Failed to get process status'
            };
        }
    },

    // Get all processes
    getAllProcesses: async () => {
        try {
            const response = await api.get('/process/all');
            return {
                success: true,
                processes: response.data
            };
        } catch (error) {
            console.error('Failed to get processes:', error);
            return {
                success: false,
                message: error.response?.data?.error || 'Failed to get processes'
            };
        }
    },

    // Get process logs
    getProcessLogs: async (processId, limit = 100) => {
        try {
            const response = await api.get(`/process/logs/${processId}?limit=${limit}`);
            return {
                success: true,
                logs: response.data
            };
        } catch (error) {
            console.error('Failed to get process logs:', error);
            return {
                success: false,
                message: error.response?.data?.error || 'Failed to get process logs'
            };
        }
    },

    // Clear process logs
    clearProcessLogs: async (processId) => {
        try {
            const response = await api.delete(`/process/logs/${processId}`);
            return {
                success: true,
                data: response.data
            };
        } catch (error) {
            console.error('Failed to clear process logs:', error);
            return {
                success: false,
                message: error.response?.data?.error || 'Failed to clear process logs'
            };
        }
    }
};

// Stats Service
export const statsService = {
    // Get system stats
    getStats: async () => {
        try {
            const response = await api.get('/stats');
            return {
                success: true,
                stats: response.data
            };
        } catch (error) {
            console.error('Failed to fetch stats:', error);
            return {
                success: false,
                message: error.response?.data?.error || 'Failed to fetch stats',
                stats: null
            };
        }
    },

    // Get process stats
    getProcessStats: async () => {
        try {
            const response = await api.get('/process/stats');
            return {
                success: true,
                stats: response.data
            };
        } catch (error) {
            console.error('Failed to fetch process stats:', error);
            return {
                success: false,
                message: error.response?.data?.error || 'Failed to fetch process stats',
                stats: null
            };
        }
    }
};

// User Service
export const userService = {
    // Get user profile
    getProfile: async () => {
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
    },

    // Update profile
    updateProfile: async (profileData) => {
        try {
            const response = await api.put('/profile', profileData);
            return {
                success: true,
                profile: response.data
            };
        } catch (error) {
            console.error('Failed to update profile:', error);
            return {
                success: false,
                message: error.response?.data?.error || 'Failed to update profile'
            };
        }
    },

    // Change password
    changePassword: async (currentPassword, newPassword) => {
        try {
            const response = await api.post('/change-password', {
                currentPassword,
                newPassword
            });
            return {
                success: true,
                data: response.data
            };
        } catch (error) {
            console.error('Failed to change password:', error);
            return {
                success: false,
                message: error.response?.data?.error || 'Failed to change password'
            };
        }
    }
};

// Settings Service
export const settingsService = {
    // Get settings
    getSettings: async () => {
        try {
            const response = await api.get('/settings');
            return {
                success: true,
                settings: response.data
            };
        } catch (error) {
            console.error('Failed to fetch settings:', error);
            return {
                success: false,
                message: error.response?.data?.error || 'Failed to fetch settings'
            };
        }
    },

    // Update settings
    updateSettings: async (settings) => {
        try {
            const response = await api.put('/settings', settings);
            return {
                success: true,
                settings: response.data
            };
        } catch (error) {
            console.error('Failed to update settings:', error);
            return {
                success: false,
                message: error.response?.data?.error || 'Failed to update settings'
            };
        }
    }
};

// WebSocket Service for real-time logs
export const websocketService = {
    // Create WebSocket connection for logs
    createLogConnection: (processId, onMessage, onError, onClose) => {
        const token = getToken();
        if (!token) {
            throw new Error('No authentication token available');
        }

        const ws = new WebSocket(`ws://localhost:8080?token=${token}`); // ✅ Fixed port

        ws.onopen = () => {
            // Subscribe to process logs
            ws.send(JSON.stringify({
                type: 'subscribe',
                processId
            }));
        };

        ws.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                onMessage(data);
            } catch (error) {
                console.error('Failed to parse WebSocket message:', error);
            }
        };

        ws.onerror = (error) => {
            console.error('WebSocket error:', error);
            if (onError) onError(error);
        };

        ws.onclose = (event) => {
            console.log('WebSocket closed:', event.code, event.reason);
            if (onClose) onClose(event);
        };

        // Return cleanup function
        return () => {
            if (ws.readyState === WebSocket.OPEN) {
                ws.send(JSON.stringify({
                    type: 'unsubscribe',
                    processId
                }));
                ws.close();
            }
        };
    },

    // Create WebSocket for process events
    createProcessEventConnection: (onEvent, onError, onClose) => {
        const token = getToken();
        if (!token) {
            throw new Error('No authentication token available');
        }

        const ws = new WebSocket(`ws://localhost:8080?token=${token}`); // ✅ Fixed port

        ws.onopen = () => {
            // Subscribe to all process events
            ws.send(JSON.stringify({
                type: 'subscribe_events'
            }));
        };

        ws.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                onEvent(data);
            } catch (error) {
                console.error('Failed to parse WebSocket event:', error);
            }
        };

        ws.onerror = (error) => {
            console.error('Process WebSocket error:', error);
            if (onError) onError(error);
        };

        ws.onclose = (event) => {
            console.log('Process WebSocket closed:', event.code, event.reason);
            if (onClose) onClose(event);
        };

        return () => {
            if (ws.readyState === WebSocket.OPEN) {
                ws.close();
            }
        };
    }
};

// Utility functions
export const apiUtils = {
    // Format error message
    formatError: (error) => {
        if (error.response) {
            return error.response.data.error || error.response.data.message || 'Request failed';
        } else if (error.request) {
            return 'No response from server. Please check your connection.';
        } else {
            return error.message || 'An unexpected error occurred';
        }
    },

    // Debounce function for API calls
    debounce: (func, wait) => {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },

    // Retry function for failed requests
    retry: async (fn, retries = 3, delay = 1000) => {
        try {
            return await fn();
        } catch (error) {
            if (retries === 0) throw error;
            await new Promise(resolve => setTimeout(resolve, delay));
            return await apiUtils.retry(fn, retries - 1, delay * 2);
        }
    }
};

// Export main API instance
export { api };
export default api;