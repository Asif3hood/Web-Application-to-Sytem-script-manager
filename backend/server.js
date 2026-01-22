const express = require('express');
const cors = require('cors');
const fs = require('fs').promises;
const path = require('path');
const { spawn } = require('child_process');
const WebSocket = require('ws');
const systeminformation = require('systeminformation');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// JWT Secret (from environment variable)
const JWT_SECRET = process.env.JWT_SECRET || 'your_fallback_secret_key_change_in_production';

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

const DATA_FILE = path.join(__dirname, 'data', 'commands.json');
const activeProcesses = new Map();

// Initialize data file
async function initializeData() {
    try {
        await fs.access(DATA_FILE);
        console.log('✅ Commands data file exists');
    } catch {
        await fs.writeFile(DATA_FILE, JSON.stringify({ commands: [] }, null, 2));
        console.log('📁 Created commands data file');
    }
}

// ✅ USER DATABASE WITH YOUR HASHED PASSWORD ✅
const users = [
    {
        id: 1,
        username: 'admin',
        password: '$2a$10$1xRvlt2mrRTxCzLhlfzqTeTIc7Jqj3ncKaEmwlyNXLlIXmYsIyCvq', // admin123
        role: 'admin',
        email: 'admin@server.com'
    },
    // Optional: Add more users
    // {
    //     id: 2,
    //     username: 'operator',
    //     password: '$2a$10$someOtherHashHere', // operator123
    //     role: 'operator',
    //     email: 'operator@server.com'
    // }
];

// Generate JWT token
const generateToken = (user) => {
    return jwt.sign(
        {
            id: user.id,
            username: user.username,
            role: user.role
        },
        JWT_SECRET,
        { expiresIn: '24h' }
    );
};

// Verify JWT token middleware
const verifyToken = (req, res, next) => {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Access denied. No token provided.' });
    }
    
    const token = authHeader.split(' ')[1];
    
    try {
        const verified = jwt.verify(token, JWT_SECRET);
        req.user = verified;
        next();
    } catch (error) {
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({ error: 'Token expired. Please login again.' });
        }
        return res.status(400).json({ error: 'Invalid token.' });
    }
};

// ==================== AUTH ENDPOINTS ====================

// Login endpoint
app.post('/api/login', async (req, res) => {
    const { username, password } = req.body;
    
    if (!username || !password) {
        return res.status(400).json({ 
            success: false, 
            message: 'Username and password are required' 
        });
    }
    
    // Find user
    const user = users.find(u => u.username === username);
    
    if (!user) {
        return res.status(401).json({ 
            success: false, 
            message: 'Invalid credentials' 
        });
    }
    
    try {
        // Verify password using bcrypt
        const isValidPassword = await bcrypt.compare(password, user.password);
        
        if (!isValidPassword) {
            return res.status(401).json({ 
                success: false, 
                message: 'Invalid credentials' 
            });
        }
        
        // Generate JWT token
        const token = generateToken(user);
        
        // Generate refresh token
        const refreshToken = jwt.sign(
            { id: user.id },
            JWT_SECRET + user.password,
            { expiresIn: '7d' }
        );
        
        res.json({
            success: true,
            token,
            refreshToken,
            user: {
                id: user.id,
                username: user.username,
                role: user.role,
                email: user.email
            }
        });
        
        console.log(`✅ User '${username}' logged in successfully`);
        
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Internal server error' 
        });
    }
});

// Refresh token endpoint
app.post('/api/refresh-token', (req, res) => {
    const { refreshToken } = req.body;
    
    if (!refreshToken) {
        return res.status(401).json({ error: 'Refresh token required' });
    }
    
    try {
        // Find user by decoding refresh token
        const decoded = jwt.decode(refreshToken);
        const user = users.find(u => u.id === decoded.id);
        
        if (!user) {
            return res.status(401).json({ error: 'Invalid refresh token' });
        }
        
        // Verify refresh token
        jwt.verify(refreshToken, JWT_SECRET + user.password);
        
        // Generate new access token
        const newToken = generateToken(user);
        
        res.json({
            success: true,
            token: newToken
        });
    } catch (error) {
        res.status(401).json({ error: 'Invalid refresh token' });
    }
});

// Get user profile
app.get('/api/profile', verifyToken, (req, res) => {
    const user = users.find(u => u.id === req.user.id);
    if (user) {
        res.json({
            username: user.username,
            role: user.role,
            email: user.email
        });
    } else {
        res.status(404).json({ error: 'User not found' });
    }
});

// Logout endpoint
app.post('/api/logout', verifyToken, (req, res) => {
    res.json({ success: true, message: 'Logged out successfully' });
});

// ==================== COMMANDS ENDPOINTS ====================

// Get all commands
app.get('/api/commands', verifyToken, async (req, res) => {
    try {
        const data = await fs.readFile(DATA_FILE, 'utf8');
        res.json(JSON.parse(data));
    } catch (error) {
        console.error('Failed to read commands:', error);
        res.status(500).json({ error: 'Failed to read commands' });
    }
});

// Save commands
app.post('/api/commands', verifyToken, async (req, res) => {
    try {
        const { commands } = req.body;
        
        if (!Array.isArray(commands)) {
            return res.status(400).json({ error: 'Commands must be an array' });
        }
        
        await fs.writeFile(DATA_FILE, JSON.stringify({ commands }, null, 2));
        res.json({ success: true, message: 'Commands saved successfully' });
        
        console.log(`✅ Commands saved by user '${req.user.username}'`);
        
    } catch (error) {
        console.error('Failed to save commands:', error);
        res.status(500).json({ error: 'Failed to save commands' });
    }
});

// ==================== PROCESS MANAGEMENT ENDPOINTS ====================
// Start process endpoint
app.post('/api/process/start/:id', verifyToken, async (req, res) => {
    const { id } = req.params;
    const { command } = req.body;
    
    console.log(`Starting process ${id} with command: ${command}`);
    
    try {
        const data = JSON.parse(await fs.readFile(DATA_FILE, 'utf8'));
        const commandIndex = data.commands.findIndex(cmd => cmd.id == id);
        
        if (commandIndex === -1) {
            return res.status(404).json({ error: 'Command not found' });
        }
        
        // Mock process start - in production, you would spawn actual process
        const mockPid = Math.floor(Math.random() * 10000) + 1000;
        
        // Update command status
        data.commands[commandIndex].status = 'running';
        data.commands[commandIndex].pid = mockPid;
        data.commands[commandIndex].startedAt = new Date().toISOString();
        data.commands[commandIndex].startedBy = req.user.username;
        
        await fs.writeFile(DATA_FILE, JSON.stringify(data, null, 2));
        
        // Add to active processes
        activeProcesses.set(id, {
            pid: mockPid,
            command: command,
            startedAt: new Date(),
            startedBy: req.user.username
        });
        
        res.json({ 
            success: true, 
            pid: mockPid,
            message: 'Process started successfully'
        });
        
        console.log(`Process ${id} started with PID ${mockPid}`);
        
    } catch (error) {
        console.error('Failed to start process:', error);
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});

// Stop process endpoint
app.post('/api/process/stop/:id', verifyToken, async (req, res) => {
    const { id } = req.params;
    
    console.log(`Stopping process ${id}`);
    
    try {
        const data = JSON.parse(await fs.readFile(DATA_FILE, 'utf8'));
        const commandIndex = data.commands.findIndex(cmd => cmd.id == id);
        
        if (commandIndex === -1) {
            return res.status(404).json({ error: 'Command not found' });
        }
        
        // Remove from active processes
        activeProcesses.delete(id);
        
        // Update command status
        data.commands[commandIndex].status = 'stopped';
        data.commands[commandIndex].pid = null;
        data.commands[commandIndex].stoppedAt = new Date().toISOString();
        data.commands[commandIndex].stoppedBy = req.user.username;
        
        await fs.writeFile(DATA_FILE, JSON.stringify(data, null, 2));
        
        res.json({ 
            success: true, 
            message: 'Process stopped successfully'
        });
        
        console.log(`Process ${id} stopped`);
        
    } catch (error) {
        console.error('Failed to stop process:', error);
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});

// Restart process endpoint
app.post('/api/process/restart/:id', verifyToken, async (req, res) => {
    const { id } = req.params;
    const { command } = req.body;
    
    console.log(`Restarting process ${id}`);
    
    try {
        // First stop if running
        if (activeProcesses.has(id)) {
            activeProcesses.delete(id);
        }
        
        const data = JSON.parse(await fs.readFile(DATA_FILE, 'utf8'));
        const commandIndex = data.commands.findIndex(cmd => cmd.id == id);
        
        if (commandIndex === -1) {
            return res.status(404).json({ error: 'Command not found' });
        }
        
        const cmd = data.commands[commandIndex];
        const mockPid = Math.floor(Math.random() * 10000) + 1000;
        
        // Update command status
        data.commands[commandIndex].status = 'running';
        data.commands[commandIndex].pid = mockPid;
        data.commands[commandIndex].startedAt = new Date().toISOString();
        data.commands[commandIndex].startedBy = req.user.username;
        data.commands[commandIndex].restartCount = (cmd.restartCount || 0) + 1;
        
        await fs.writeFile(DATA_FILE, JSON.stringify(data, null, 2));
        
        // Add to active processes
        activeProcesses.set(id, {
            pid: mockPid,
            command: cmd.command,
            startedAt: new Date(),
            startedBy: req.user.username,
            restartCount: (cmd.restartCount || 0) + 1
        });
        
        res.json({ 
            success: true, 
            pid: mockPid,
            message: 'Process restarted successfully'
        });
        
        console.log(`Process ${id} restarted with PID ${mockPid}`);
        
    } catch (error) {
        console.error('Failed to restart process:', error);
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});


// Get process status endpoint
app.get('/api/process/status/:id', verifyToken, async (req, res) => {
    const { id } = req.params;
    
    try {
        const data = JSON.parse(await fs.readFile(DATA_FILE, 'utf8'));
        const command = data.commands.find(cmd => cmd.id == id);
        
        if (!command) {
            return res.status(404).json({ error: 'Command not found' });
        }
        
        const isRunning = activeProcesses.has(id);
        const processInfo = activeProcesses.get(id);
        
        res.json({
            id,
            name: command.name,
            command: command.command,
            status: isRunning ? 'running' : 'stopped',
            pid: isRunning ? processInfo.pid : null,
            startedAt: command.startedAt,
            startedBy: command.startedBy,
            stoppedAt: command.stoppedAt,
            stoppedBy: command.stoppedBy,
            restartCount: command.restartCount || 0,
            uptime: isRunning ? Date.now() - new Date(command.startedAt).getTime() : 0
        });
        
    } catch (error) {
        console.error('Failed to get process status:', error);
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});


// Get all processes endpoint
app.get('/api/process/all', verifyToken, async (req, res) => {
    try {
        const data = JSON.parse(await fs.readFile(DATA_FILE, 'utf8'));
        
        const processes = data.commands.map(command => {
            const isRunning = activeProcesses.has(command.id);
            const processInfo = activeProcesses.get(command.id);
            
            return {
                id: command.id,
                name: command.name,
                command: command.command,
                description: command.description,
                status: isRunning ? 'running' : 'stopped',
                pid: isRunning ? processInfo.pid : command.pid,
                startedAt: command.startedAt,
                startedBy: command.startedBy,
                stoppedAt: command.stoppedAt,
                stoppedBy: command.stoppedBy,
                createdAt: command.createdAt,
                createdBy: command.createdBy,
                restartCount: command.restartCount || 0
            };
        });
        
        res.json(processes);
        
    } catch (error) {
        console.error('Failed to get processes:', error);
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});
// Get process logs endpoint (mock for now)
app.get('/api/process/logs/:id', verifyToken, async (req, res) => {
    const { id } = req.params;
    const { limit = 50 } = req.query;
    
    try {
        const isRunning = activeProcesses.has(id);
        
        if (!isRunning) {
            return res.json([]);
        }
        
        // Generate mock logs
        const mockLogs = [
            {
                type: 'system',
                message: `Process ${id} started`,
                timestamp: new Date(Date.now() - 30000).toISOString()
            },
            {
                type: 'stdout',
                message: 'Initializing server...',
                timestamp: new Date(Date.now() - 25000).toISOString()
            },
            {
                type: 'stdout',
                message: 'Server listening on port 3000',
                timestamp: new Date(Date.now() - 20000).toISOString()
            },
            {
                type: 'stdout',
                message: 'Database connection established',
                timestamp: new Date(Date.now() - 15000).toISOString()
            },
            {
                type: 'stdout',
                message: 'All systems operational',
                timestamp: new Date(Date.now() - 10000).toISOString()
            },
            {
                type: 'system',
                message: 'Process running normally',
                timestamp: new Date(Date.now() - 5000).toISOString()
            }
        ];
        
        res.json(mockLogs.slice(0, limit));
        
    } catch (error) {
        console.error('Failed to get process logs:', error);
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});
// ==================== SYSTEM STATS ENDPOINTS ====================

// Get system statistics
app.get('/api/stats', verifyToken, async (req, res) => {
    try {
        const [cpu, mem, processes, fsSize, network] = await Promise.all([
            systeminformation.cpu(),
            systeminformation.mem(),
            systeminformation.processes(),
            systeminformation.fsSize(),
            systeminformation.networkStats()
        ]);
        
        const stats = {
            cpu: {
                manufacturer: cpu.manufacturer,
                brand: cpu.brand,
                speed: cpu.speed,
                cores: cpu.cores,
                physicalCores: cpu.physicalCores,
                load: processes.list.length
            },
            memory: {
                total: (mem.total / 1024 / 1024 / 1024).toFixed(2),
                used: (mem.used / 1024 / 1024 / 1024).toFixed(2),
                free: (mem.free / 1024 / 1024 / 1024).toFixed(2),
                usage: ((mem.used / mem.total) * 100).toFixed(2)
            },
            disk: fsSize.map(fs => ({
                fs: fs.fs,
                type: fs.type,
                size: (fs.size / 1024 / 1024 / 1024).toFixed(2),
                used: (fs.used / 1024 / 1024 / 1024).toFixed(2),
                usage: ((fs.used / fs.size) * 100).toFixed(2)
            })),
            system: {
                platform: process.platform,
                arch: process.arch,
                nodeVersion: process.version,
                uptime: process.uptime(),
                activeProcesses: activeProcesses.size
            },
            network: network[0] ? {
                rx_bytes: network[0].rx_bytes,
                tx_bytes: network[0].tx_bytes,
                rx_sec: network[0].rx_sec,
                tx_sec: network[0].tx_sec
            } : null,
            timestamp: new Date().toISOString()
        };
        
        res.json(stats);
    } catch (error) {
        console.error('Failed to fetch system stats:', error);
        res.status(500).json({ 
            success: false, 
            error: error.message,
            stats: {
                cpu: { usage: 0, cores: 0, load: 0 },
                memory: { total: 0, used: 0, free: 0, usage: 0 },
                system: { activeProcesses: activeProcesses.size },
                timestamp: new Date().toISOString()
            }
        });
    }
});

// Get active processes info
app.get('/api/process/stats', verifyToken, (req, res) => {
    const activeProcessesInfo = Array.from(activeProcesses.entries()).map(([id, data]) => ({
        id,
        pid: data.pid,
        command: data.command,
        startedBy: data.startedBy,
        startTime: data.startTime,
        uptime: Date.now() - new Date(data.startTime).getTime()
    }));
    
    res.json({
        activeProcesses: activeProcessesInfo,
        count: activeProcesses.size,
        timestamp: new Date().toISOString()
    });
});

// ==================== HELPER FUNCTIONS ====================

// Update process status in file
async function updateProcessStatus(id, status, exitCode = null) {
    try {
        const data = JSON.parse(await fs.readFile(DATA_FILE, 'utf8'));
        const commandIndex = data.commands.findIndex(cmd => cmd.id == id);
        
        if (commandIndex !== -1) {
            data.commands[commandIndex].status = status;
            data.commands[commandIndex].stoppedAt = new Date().toISOString();
            if (exitCode !== null) {
                data.commands[commandIndex].exitCode = exitCode;
            }
            
            await fs.writeFile(DATA_FILE, JSON.stringify(data, null, 2));
        }
    } catch (error) {
        console.error('Failed to update process status:', error);
    }
}

// ==================== WEBSOCKET SERVER ====================

// WebSocket server for real-time communication
const wss = new WebSocket.Server({ port: 9090 });
const logSubscribers = new Map();
const processSubscribers = new Set();

// WebSocket authentication middleware
const authenticateWebSocket = (token) => {
    try {
        if (!token) {
            throw new Error('No token provided');
        }
        return jwt.verify(token, JWT_SECRET);
    } catch (error) {
        throw new Error('Invalid token');
    }
};

// Broadcast log to subscribers
const broadcastLog = (processId, logData) => {
    if (logSubscribers.has(processId)) {
        const message = JSON.stringify({
            type: 'log',
            processId,
            data: {
                ...logData,
                timestamp: new Date().toISOString()
            }
        });
        
        for (const subscriber of logSubscribers.get(processId)) {
            if (subscriber.readyState === WebSocket.OPEN) {
                subscriber.send(message);
            }
        }
    }
};

// Broadcast process event to all subscribers
const broadcastProcessEvent = (eventType, eventData) => {
    const message = JSON.stringify({
        type: 'process_event',
        event: eventType,
        data: {
            ...eventData,
            timestamp: new Date().toISOString()
        }
    });
    
    for (const subscriber of processSubscribers) {
        if (subscriber.readyState === WebSocket.OPEN) {
            subscriber.send(message);
        }
    }
};

// WebSocket connection handler
wss.on('connection', (ws, req) => {
    console.log('🔌 New WebSocket connection from:', req.socket.remoteAddress);
    
    // Extract token from query string
    const url = new URL(req.url, `ws://${req.headers.host}`);
    const token = url.searchParams.get('token');
    
    try {
        // Authenticate
        const decoded = authenticateWebSocket(token);
        ws.user = decoded;
        
        // Send welcome message
        ws.send(JSON.stringify({
            type: 'connected',
            user: decoded.username,
            timestamp: new Date().toISOString()
        }));
        
        console.log(`✅ WebSocket authenticated for user '${decoded.username}'`);
        
        // Set up heartbeat
        let isAlive = true;
        const heartbeatInterval = setInterval(() => {
            if (!isAlive) {
                ws.terminate();
                clearInterval(heartbeatInterval);
                return;
            }
            
            isAlive = false;
            ws.ping();
        }, 30000); // 30 seconds
        
        ws.on('pong', () => {
            isAlive = true;
        });
        
        // Handle messages
        ws.on('message', (data) => {
            try {
                const message = JSON.parse(data);
                
                switch (message.type) {
                    case 'subscribe_logs':
                        const { processId } = message;
                        if (!logSubscribers.has(processId)) {
                            logSubscribers.set(processId, new Set());
                        }
                        logSubscribers.get(processId).add(ws);
                        
                        ws.send(JSON.stringify({
                            type: 'subscribed_logs',
                            processId,
                            timestamp: new Date().toISOString()
                        }));
                        
                        console.log(`📡 User '${decoded.username}' subscribed to logs for process ${processId}`);
                        break;
                        
                    case 'unsubscribe_logs':
                        const { processId: unsubProcessId } = message;
                        if (logSubscribers.has(unsubProcessId)) {
                            logSubscribers.get(unsubProcessId).delete(ws);
                        }
                        break;
                        
                    case 'subscribe_events':
                        processSubscribers.add(ws);
                        ws.send(JSON.stringify({
                            type: 'subscribed_events',
                            timestamp: new Date().toISOString()
                        }));
                        console.log(`📡 User '${decoded.username}' subscribed to process events`);
                        break;
                        
                    case 'unsubscribe_events':
                        processSubscribers.delete(ws);
                        break;
                        
                    case 'ping':
                        ws.send(JSON.stringify({ 
                            type: 'pong', 
                            timestamp: Date.now() 
                        }));
                        break;
                        
                    default:
                        console.warn('Unknown WebSocket message type:', message.type);
                }
            } catch (error) {
                console.error('Failed to process WebSocket message:', error);
                ws.send(JSON.stringify({
                    type: 'error',
                    message: 'Invalid message format'
                }));
            }
        });
        
        // Handle errors
        ws.on('error', (error) => {
            console.error('WebSocket error:', error);
            clearInterval(heartbeatInterval);
        });
        
        // Handle close
        ws.on('close', (code, reason) => {
            console.log(`🔌 WebSocket closed: ${code} - ${reason}`);
            clearInterval(heartbeatInterval);
            
            // Clean up subscriptions
            for (const [processId, subscribers] of logSubscribers.entries()) {
                subscribers.delete(ws);
            }
            processSubscribers.delete(ws);
        });
        
    } catch (error) {
        console.error('WebSocket authentication failed:', error.message);
        ws.close(1008, error.message);
    }
});

// WebSocket server error handling
wss.on('error', (error) => {
    console.error('WebSocket server error:', error);
});

// ==================== HEALTH CHECK ====================

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({
        status: 'healthy',
        service: 'server-management-api',
        version: '2.0.0',
        timestamp: new Date().toISOString(),
        activeProcesses: activeProcesses.size,
        websocketConnections: wss.clients.size,
        uptime: process.uptime()
    });
});

// ==================== ERROR HANDLING ====================

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        error: 'Endpoint not found'
    });
});

// Global error handler
app.use((err, req, res, next) => {
    console.error('Unhandled error:', err);
    res.status(500).json({
        success: false,
        error: 'Internal server error',
        message: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
});

// ==================== SERVER STARTUP ====================

// Initialize and start server
async function startServer() {
    try {
        await initializeData();
        
        app.listen(PORT, () => {
            console.log(`
╔════════════════════════════════════════════════════╗
║                                                    ║
║    🚀 SERVER MANAGEMENT PORTAL v2.0                ║
║              Hacker Edition                        ║
║                                                    ║
╠════════════════════════════════════════════════════╣
║                                                    ║
║    ✅ Backend API: http://localhost:${PORT}         ${PORT < 1000 ? ' ' : ''}║
║    ✅ WebSocket: ws://localhost:9090               ║
║                                                    ║
║    👤 Login: admin / admin123                      ║
║                                                    ║
║    📊 Health: http://localhost:${PORT}/health       ${PORT < 1000 ? ' ' : ''}║
║                                                    ║
╚════════════════════════════════════════════════════╝
            `);
            console.log('🔧 Server initialized successfully');
            console.log(`📁 Data file: ${DATA_FILE}`);
            console.log(`🔐 JWT authentication: ${JWT_SECRET ? 'Enabled' : 'Not configured'}`);
            console.log(`👥 Registered users: ${users.length}`);
        });
        
    } catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }
}

// Handle graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM received, shutting down gracefully...');
    
    // Kill all active processes
    for (const [id, processData] of activeProcesses) {
        try {
            processData.process.kill('SIGTERM');
            console.log(`Killed process ${id} (PID: ${processData.pid})`);
        } catch (error) {
            console.error(`Failed to kill process ${id}:`, error);
        }
    }
    
    // Close WebSocket server
    wss.close(() => {
        console.log('WebSocket server closed');
        process.exit(0);
    });
});

// Start the server
startServer();