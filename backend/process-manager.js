const { spawn, exec } = require('child_process');
const fs = require('fs').promises;
const path = require('path');
const os = require('os');
const EventEmitter = require('events');
const systeminformation = require('systeminformation');

class ProcessManager extends EventEmitter {
    constructor() {
        super();
        this.processes = new Map(); // Map of processId -> process data
        this.logs = new Map(); // Map of processId -> logs array
        this.stats = {
            totalStarted: 0,
            totalStopped: 0,
            totalErrors: 0,
            activeProcesses: 0
        };
        
        // Auto cleanup interval
        this.cleanupInterval = setInterval(() => this.cleanup(), 60000); // Cleanup every minute
    }

    /**
     * Start a new process
     * @param {string} id - Unique process identifier
     * @param {string} command - Command to execute
     * @param {Object} options - Process options
     * @returns {Promise<Object>} Process information
     */
    async startProcess(id, command, options = {}) {
        const {
            cwd = process.cwd(),
            env = process.env,
            shell = true,
            detached = true,
            timeout = 0,
            maxLogSize = 1000,
            user = 'system'
        } = options;

        // Check if process already exists
        if (this.processes.has(id)) {
            const existing = this.processes.get(id);
            if (existing.running) {
                throw new Error(`Process ${id} is already running with PID ${existing.pid}`);
            }
        }

        try {
            // Create process
            const process = spawn(command, {
                shell,
                cwd,
                env,
                detached
            });

            const pid = process.pid;
            const startTime = new Date();

            // Initialize process data
            const processData = {
                id,
                pid,
                command,
                process,
                startTime,
                cwd,
                user,
                running: true,
                exitCode: null,
                error: null,
                logs: [],
                stats: {
                    cpuUsage: 0,
                    memoryUsage: 0,
                    startCount: 0,
                    totalUptime: 0
                },
                options
            };

            // Store process
            this.processes.set(id, processData);
            this.logs.set(id, []);
            
            // Update stats
            this.stats.totalStarted++;
            this.stats.activeProcesses++;

            // Set up event listeners
            this.setupProcessListeners(id, process);

            // Monitor process resources
            this.monitorProcessResources(id, pid);

            // Handle timeout if specified
            if (timeout > 0) {
                processData.timeout = setTimeout(() => {
                    this.stopProcess(id, 'TIMEOUT');
                }, timeout);
            }

            // Emit start event
            this.emit('process_started', {
                id,
                pid,
                command,
                startTime,
                user
            });

            // Log start
            this.addLog(id, {
                type: 'system',
                message: `Process started with PID ${pid}`,
                timestamp: startTime
            });

            return {
                success: true,
                pid,
                startTime,
                id
            };

        } catch (error) {
            this.stats.totalErrors++;
            this.emit('process_error', {
                id,
                error: error.message,
                timestamp: new Date()
            });
            
            throw error;
        }
    }

    /**
     * Stop a process
     * @param {string} id - Process identifier
     * @param {string} signal - Signal to send (SIGTERM, SIGKILL)
     * @returns {Promise<Object>} Stop result
     */
    async stopProcess(id, signal = 'SIGTERM') {
        if (!this.processes.has(id)) {
            throw new Error(`Process ${id} not found`);
        }

        const processData = this.processes.get(id);
        
        if (!processData.running) {
            throw new Error(`Process ${id} is not running`);
        }

        try {
            // Clear timeout if exists
            if (processData.timeout) {
                clearTimeout(processData.timeout);
            }

            // Kill process
            const killed = processData.process.kill(signal);
            
            if (!killed) {
                // Force kill if SIGTERM didn't work
                if (signal !== 'SIGKILL') {
                    return this.stopProcess(id, 'SIGKILL');
                }
                throw new Error(`Failed to kill process ${id}`);
            }

            // Wait for process to exit
            await new Promise((resolve) => {
                const timeout = setTimeout(() => {
                    resolve(false);
                }, 5000);

                processData.process.once('exit', () => {
                    clearTimeout(timeout);
                    resolve(true);
                });
            });

            // Update process data
            processData.running = false;
            processData.endTime = new Date();
            processData.stoppedBy = 'user';
            processData.stopSignal = signal;

            // Calculate uptime
            const uptime = processData.endTime - processData.startTime;
            processData.stats.totalUptime += uptime;

            // Update stats
            this.stats.totalStopped++;
            this.stats.activeProcesses--;

            // Emit stop event
            this.emit('process_stopped', {
                id,
                pid: processData.pid,
                exitCode: processData.exitCode,
                signal,
                uptime,
                timestamp: processData.endTime
            });

            // Log stop
            this.addLog(id, {
                type: 'system',
                message: `Process stopped with signal ${signal}`,
                timestamp: processData.endTime
            });

            return {
                success: true,
                pid: processData.pid,
                exitCode: processData.exitCode,
                uptime
            };

        } catch (error) {
            this.stats.totalErrors++;
            this.emit('process_error', {
                id,
                error: error.message,
                timestamp: new Date()
            });
            
            throw error;
        }
    }

    /**
     * Restart a process
     * @param {string} id - Process identifier
     * @returns {Promise<Object>} Restart result
     */
    async restartProcess(id) {
        const processData = this.processes.get(id);
        if (!processData) {
            throw new Error(`Process ${id} not found`);
        }

        try {
            // Stop if running
            if (processData.running) {
                await this.stopProcess(id);
            }

            // Start again
            const result = await this.startProcess(
                id,
                processData.command,
                processData.options
            );

            // Increment start count
            processData.stats.startCount++;

            return result;

        } catch (error) {
            throw error;
        }
    }

    /**
     * Get process status
     * @param {string} id - Process identifier
     * @returns {Object} Process status
     */
    getProcessStatus(id) {
        if (!this.processes.has(id)) {
            return { exists: false };
        }

        const processData = this.processes.get(id);
        
        const status = {
            exists: true,
            id,
            pid: processData.pid,
            running: processData.running,
            command: processData.command,
            startTime: processData.startTime,
            endTime: processData.endTime,
            exitCode: processData.exitCode,
            error: processData.error,
            cwd: processData.cwd,
            user: processData.user,
            stats: { ...processData.stats },
            options: processData.options
        };

        // Calculate uptime if running
        if (processData.running) {
            status.uptime = Date.now() - processData.startTime;
        } else if (processData.endTime) {
            status.uptime = processData.endTime - processData.startTime;
        }

        // Add recent logs
        status.recentLogs = this.getLogs(id, 10);

        return status;
    }

    /**
     * Get all processes
     * @returns {Array} List of all processes
     */
    getAllProcesses() {
        const processes = [];
        
        for (const [id, processData] of this.processes) {
            processes.push(this.getProcessStatus(id));
        }
        
        return processes;
    }

    /**
     * Get running processes
     * @returns {Array} List of running processes
     */
    getRunningProcesses() {
        return this.getAllProcesses().filter(p => p.running);
    }

    /**
     * Get process logs
     * @param {string} id - Process identifier
     * @param {number} limit - Maximum number of logs to return
     * @returns {Array} Process logs
     */
    getLogs(id, limit = 100) {
        if (!this.logs.has(id)) {
            return [];
        }
        
        const logs = this.logs.get(id);
        return limit ? logs.slice(-limit) : [...logs];
    }

    /**
     * Clear process logs
     * @param {string} id - Process identifier
     */
    clearLogs(id) {
        if (this.logs.has(id)) {
            this.logs.set(id, []);
        }
    }

    /**
     * Get system-wide statistics
     * @returns {Object} Statistics
     */
    getStatistics() {
        return {
            ...this.stats,
            timestamp: new Date(),
            system: {
                loadavg: os.loadavg(),
                freemem: os.freemem(),
                totalmem: os.totalmem(),
                uptime: os.uptime(),
                cpus: os.cpus().length
            }
        };
    }

    /**
     * Setup process event listeners
     * @param {string} id - Process identifier
     * @param {ChildProcess} process - Child process
     */
    setupProcessListeners(id, process) {
        const processData = this.processes.get(id);

        // Standard output
        process.stdout.on('data', (data) => {
            const message = data.toString();
            this.addLog(id, {
                type: 'stdout',
                message: message.trim(),
                timestamp: new Date()
            });
            
            this.emit('process_output', {
                id,
                type: 'stdout',
                message,
                timestamp: new Date()
            });
        });

        // Standard error
        process.stderr.on('data', (data) => {
            const message = data.toString();
            this.addLog(id, {
                type: 'stderr',
                message: message.trim(),
                timestamp: new Date()
            });
            
            this.emit('process_output', {
                id,
                type: 'stderr',
                message,
                timestamp: new Date()
            });
        });

        // Process exit
        process.on('exit', (code, signal) => {
            processData.running = false;
            processData.exitCode = code;
            processData.endTime = new Date();
            processData.stopSignal = signal;

            // Calculate uptime
            const uptime = processData.endTime - processData.startTime;
            processData.stats.totalUptime += uptime;

            // Update stats
            this.stats.totalStopped++;
            this.stats.activeProcesses--;

            // Add exit log
            this.addLog(id, {
                type: 'system',
                message: `Process exited with code ${code} (signal: ${signal || 'none'})`,
                timestamp: processData.endTime
            });

            // Emit exit event
            this.emit('process_exit', {
                id,
                pid: processData.pid,
                code,
                signal,
                uptime,
                timestamp: processData.endTime
            });
        });

        // Process error
        process.on('error', (error) => {
            processData.error = error.message;
            processData.running = false;
            
            this.addLog(id, {
                type: 'error',
                message: `Process error: ${error.message}`,
                timestamp: new Date()
            });

            this.emit('process_error', {
                id,
                pid: processData.pid,
                error: error.message,
                timestamp: new Date()
            });
        });
    }

    /**
     * Monitor process resource usage
     * @param {string} id - Process identifier
     * @param {number} pid - Process ID
     */
    async monitorProcessResources(id, pid) {
        const interval = setInterval(async () => {
            const processData = this.processes.get(id);
            
            if (!processData || !processData.running) {
                clearInterval(interval);
                return;
            }

            try {
                // Get process stats using systeminformation or ps
                const stats = await this.getProcessStats(pid);
                
                if (stats) {
                    processData.stats.cpuUsage = stats.cpu;
                    processData.stats.memoryUsage = stats.memory;
                    
                    // Emit stats update
                    this.emit('process_stats', {
                        id,
                        pid,
                        cpu: stats.cpu,
                        memory: stats.memory,
                        timestamp: new Date()
                    });
                }
            } catch (error) {
                // Silently fail - process might have exited
            }
        }, 2000); // Update every 2 seconds

        // Store interval for cleanup
        processData.monitorInterval = interval;
    }

    /**
     * Get process statistics using systeminformation
     * @param {number} pid - Process ID
     * @returns {Promise<Object>} Process stats
     */
    async getProcessStats(pid) {
        try {
            const processes = await systeminformation.processes();
            const proc = processes.list.find(p => p.pid === pid);
            
            if (proc) {
                return {
                    cpu: proc.cpu,
                    memory: proc.mem,
                    command: proc.command,
                    started: proc.started
                };
            }
        } catch (error) {
            // Fallback to ps command
            try {
                const stats = await this.getProcessStatsPs(pid);
                return stats;
            } catch (psError) {
                console.error('Failed to get process stats:', psError);
                return null;
            }
        }
    }

    /**
     * Get process statistics using ps command
     * @param {number} pid - Process ID
     * @returns {Promise<Object>} Process stats
     */
    getProcessStatsPs(pid) {
        return new Promise((resolve, reject) => {
            exec(`ps -p ${pid} -o %cpu,%mem,comm`, (error, stdout) => {
                if (error) {
                    reject(error);
                    return;
                }

                const lines = stdout.trim().split('\n');
                if (lines.length > 1) {
                    const values = lines[1].trim().split(/\s+/);
                    resolve({
                        cpu: parseFloat(values[0]),
                        memory: parseFloat(values[1]),
                        command: values[2]
                    });
                } else {
                    reject(new Error('Process not found'));
                }
            });
        });
    }

    /**
     * Add log to process
     * @param {string} id - Process identifier
     * @param {Object} logEntry - Log entry
     */
    addLog(id, logEntry) {
        if (!this.logs.has(id)) {
            this.logs.set(id, []);
        }

        const logs = this.logs.get(id);
        logs.push(logEntry);

        // Limit log size
        const maxLogSize = this.processes.get(id)?.options?.maxLogSize || 1000;
        if (logs.length > maxLogSize) {
            logs.splice(0, logs.length - maxLogSize);
        }

        // Emit log event for real-time updates
        this.emit('process_log', {
            id,
            ...logEntry
        });
    }

    /**
     * Clean up old processes and logs
     */
    async cleanup() {
        const now = Date.now();
        const MAX_LOG_AGE = 24 * 60 * 60 * 1000; // 24 hours
        const MAX_PROCESS_AGE = 7 * 24 * 60 * 60 * 1000; // 7 days

        // Clean up old logs
        for (const [id, logs] of this.logs) {
            const recentLogs = logs.filter(log => 
                now - new Date(log.timestamp).getTime() < MAX_LOG_AGE
            );
            
            if (recentLogs.length !== logs.length) {
                this.logs.set(id, recentLogs);
            }
        }

        // Clean up old stopped processes
        for (const [id, processData] of this.processes) {
            if (!processData.running && processData.endTime) {
                const age = now - new Date(processData.endTime).getTime();
                if (age > MAX_PROCESS_AGE) {
                    // Clear monitor interval
                    if (processData.monitorInterval) {
                        clearInterval(processData.monitorInterval);
                    }
                    
                    // Clear timeout
                    if (processData.timeout) {
                        clearTimeout(processData.timeout);
                    }
                    
                    // Remove from maps
                    this.processes.delete(id);
                    this.logs.delete(id);
                }
            }
        }
    }

    /**
     * Gracefully shutdown all processes
     */
    async shutdown() {
        console.log('Shutting down ProcessManager...');
        
        // Clear cleanup interval
        if (this.cleanupInterval) {
            clearInterval(this.cleanupInterval);
        }

        // Stop all running processes
        const runningProcesses = this.getRunningProcesses();
        const stopPromises = runningProcesses.map(proc =>
            this.stopProcess(proc.id).catch(error => {
                console.error(`Failed to stop process ${proc.id}:`, error);
            })
        );

        await Promise.allSettled(stopPromises);
        
        // Clear all intervals
        for (const processData of this.processes.values()) {
            if (processData.monitorInterval) {
                clearInterval(processData.monitorInterval);
            }
            if (processData.timeout) {
                clearTimeout(processData.timeout);
            }
        }

        console.log('ProcessManager shutdown complete');
    }

    /**
     * Save processes to disk
     * @param {string} filePath - Path to save file
     */
    async saveToDisk(filePath) {
        const data = {
            processes: Array.from(this.processes.entries()).map(([id, processData]) => ({
                id,
                command: processData.command,
                options: processData.options,
                startTime: processData.startTime,
                stats: processData.stats,
                user: processData.user
            })),
            logs: Array.from(this.logs.entries()),
            stats: this.stats,
            timestamp: new Date()
        };

        await fs.writeFile(filePath, JSON.stringify(data, null, 2));
    }

    /**
     * Load processes from disk
     * @param {string} filePath - Path to load file
     */
    async loadFromDisk(filePath) {
        try {
            const data = JSON.parse(await fs.readFile(filePath, 'utf8'));
            
            // Restart processes that were running
            for (const processInfo of data.processes) {
                try {
                    await this.startProcess(
                        processInfo.id,
                        processInfo.command,
                        processInfo.options
                    );
                    
                    // Restore stats
                    const processData = this.processes.get(processInfo.id);
                    if (processData) {
                        processData.stats = processInfo.stats;
                        processData.user = processInfo.user;
                    }
                } catch (error) {
                    console.error(`Failed to restart process ${processInfo.id}:`, error);
                }
            }

            console.log(`Loaded ${data.processes.length} processes from disk`);
        } catch (error) {
            console.error('Failed to load processes from disk:', error);
        }
    }
}

// Create singleton instance
const processManager = new ProcessManager();

// Handle process termination
process.on('SIGINT', async () => {
    await processManager.shutdown();
    process.exit(0);
});

process.on('SIGTERM', async () => {
    await processManager.shutdown();
    process.exit(0);
});

module.exports = processManager;