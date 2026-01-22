const express = require('express');
const { spawn, exec } = require('child_process');
const fs = require('fs').promises;
const path = require('path');

const app = express();
const PORT = 3001;

app.use(express.json());

// Store active processes
const processes = new Map();

// API to execute commands
app.post('/execute', async (req, res) => {
    const { command, id, workingDir } = req.body;
    
    try {
        // Execute command
        const process = spawn(command, {
            shell: true,
            cwd: workingDir || process.cwd(),
            detached: true
        });
        
        const pid = process.pid;
        
        // Store process reference
        processes.set(id, {
            process,
            pid,
            startTime: new Date(),
            logs: []
        });
        
        // Collect output
        process.stdout.on('data', (data) => {
            const log = {
                timestamp: new Date(),
                type: 'stdout',
                message: data.toString()
            };
            
            // Store log
            if (processes.has(id)) {
                processes.get(id).logs.push(log);
            }
            
            // Broadcast to WebSocket clients (implement as needed)
            broadcastLog(id, log);
        });
        
        process.stderr.on('data', (data) => {
            const log = {
                timestamp: new Date(),
                type: 'stderr',
                message: data.toString()
            };
            
            if (processes.has(id)) {
                processes.get(id).logs.push(log);
            }
            
            broadcastLog(id, log);
        });
        
        // Handle process exit
        process.on('exit', (code) => {
            console.log(`Process ${id} exited with code ${code}`);
            processes.delete(id);
        });
        
        res.json({ success: true, pid });
        
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Stop process
app.post('/stop/:id', (req, res) => {
    const { id } = req.params;
    
    if (processes.has(id)) {
        const { process } = processes.get(id);
        process.kill('SIGTERM');
        processes.delete(id);
        res.json({ success: true });
    } else {
        res.status(404).json({ success: false, error: 'Process not found' });
    }
});

// Get process status
app.get('/status/:id', (req, res) => {
    const { id } = req.params;
    
    if (processes.has(id)) {
        const proc = processes.get(id);
        res.json({
            running: true,
            pid: proc.pid,
            startTime: proc.startTime,
            logsCount: proc.logs.length
        });
    } else {
        res.json({ running: false });
    }
});

// Get logs
app.get('/logs/:id', (req, res) => {
    const { id } = req.params;
    
    if (processes.has(id)) {
        res.json(processes.get(id).logs);
    } else {
        res.json([]);
    }
});

// Get system info
app.get('/system-info', async (req, res) => {
    try {
        const [cpu, mem, disk] = await Promise.all([
            getCPUInfo(),
            getMemoryInfo(),
            getDiskInfo()
        ]);
        
        res.json({ cpu, memory: mem, disk });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

async function getCPUInfo() {
    return new Promise((resolve) => {
        exec('top -bn1 | grep "Cpu(s)"', (error, stdout) => {
            if (!error) {
                resolve(stdout.trim());
            } else {
                resolve('N/A');
            }
        });
    });
}

async function getMemoryInfo() {
    return new Promise((resolve) => {
        exec('free -m', (error, stdout) => {
            if (!error) {
                const lines = stdout.split('\n');
                const memLine = lines[1];
                resolve(memLine);
            } else {
                resolve('N/A');
            }
        });
    });
}

async function getDiskInfo() {
    return new Promise((resolve) => {
        exec('df -h /', (error, stdout) => {
            if (!error) {
                resolve(stdout.split('\n')[1]);
            } else {
                resolve('N/A');
            }
        });
    });
}

// WebSocket for real-time logs
const WebSocket = require('ws');
const wss = new WebSocket.Server({ port: 9090 });

const clients = new Map();

wss.on('connection', (ws) => {
    console.log('New WebSocket connection');
    
    ws.on('message', (message) => {
        const data = JSON.parse(message);
        
        if (data.type === 'subscribe') {
            clients.set(data.processId, ws);
        }
    });
    
    ws.on('close', () => {
        // Remove client from map
        for (const [key, client] of clients.entries()) {
            if (client === ws) {
                clients.delete(key);
                break;
            }
        }
    });
});

function broadcastLog(processId, log) {
    const client = clients.get(processId);
    if (client && client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify(log));
    }
}

app.listen(PORT, () => {
    console.log(`Worker server running on port ${PORT}`);
});