import React, { useState, useEffect, useRef } from 'react';
import { Modal, Button } from 'antd';
import { CloseOutlined, DownloadOutlined } from '@ant-design/icons';
import './../styles/hacker-theme.css';

const InstanceLogs = ({ visible, onClose, command }) => {
    const [logs, setLogs] = useState([]);
    const [ws, setWs] = useState(null);
    const logsEndRef = useRef(null);

    useEffect(() => {
        if (visible && command?.status === 'running') {
            connectWebSocket();
        } else if (ws) {
            ws.close();
        }

        return () => {
            if (ws) ws.close();
        };
    }, [visible, command]);

    const connectWebSocket = () => {
        const websocket = new WebSocket('ws://localhost:8080');
        
        websocket.onopen = () => {
            websocket.send(JSON.stringify({
                type: 'subscribe',
                processId: command.id
            }));
        };
        
        websocket.onmessage = (event) => {
            const data = JSON.parse(event.data);
            setLogs(prev => [...prev, {
                type: data.type,
                message: data.data,
                timestamp: new Date().toLocaleTimeString()
            }]);
        };
        
        websocket.onerror = (error) => {
            console.error('WebSocket error:', error);
        };
        
        setWs(websocket);
    };

    useEffect(() => {
        logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [logs]);

    const downloadLogs = () => {
        const content = logs.map(log => 
            `[${log.timestamp}] ${log.type}: ${log.message}`
        ).join('\n');
        
        const blob = new Blob([content], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `logs_${command?.name}_${Date.now()}.txt`;
        a.click();
        URL.revokeObjectURL(url);
    };

    return (
        <Modal
            title={
                <div className="terminal-text">
                    LOGS: {command?.name} {command?.pid && `(PID: ${command.pid})`}
                </div>
            }
            open={visible}
            onCancel={onClose}
            footer={null}
            width={800}
            className="hacker-modal"
        >
            <div className="logs-container terminal-bg p-3 mb-3">
                {logs.length === 0 ? (
                    <div className="text-center terminal-text p-5">
                        <div className="mb-2">WAITING FOR LOGS...</div>
                        <div className="spinner-border text-success" role="status">
                            <span className="visually-hidden">Loading...</span>
                        </div>
                    </div>
                ) : (
                    logs.map((log, index) => (
                        <div 
                            key={index} 
                            className={`log-entry ${log.type === 'error' ? 'error' : ''}`}
                        >
                            <span className="text-secondary">[{log.timestamp}] </span>
                            <span className={log.type === 'error' ? 'text-danger' : 'terminal-text'}>
                                {log.message}
                            </span>
                        </div>
                    ))
                )}
                <div ref={logsEndRef} />
            </div>
            
            <div className="d-flex justify-content-between">
                <Button 
                    icon={<DownloadOutlined />} 
                    onClick={downloadLogs}
                    className="btn-terminal"
                >
                    DOWNLOAD LOGS
                </Button>
                <Button 
                    icon={<CloseOutlined />} 
                    onClick={onClose}
                    className="btn-terminal"
                >
                    CLOSE
                </Button>
            </div>
        </Modal>
    );
};

export default InstanceLogs;