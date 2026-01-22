import React from 'react';
import { Card, Row, Col, Progress } from 'antd';
import { 
    DashboardOutlined, 
    // ✅ FIXED: Use DatabaseOutlined instead of DatabaseOutlined
    DatabaseOutlined, 
    CodeOutlined,
    LoadingOutlined 
} from '@ant-design/icons';

import './../styles/hacker-theme.css';

const StatsPanel = ({ stats }) => {
    if (!stats) {
        return (
            <div className="terminal-bg p-5 text-center">
                <LoadingOutlined className="terminal-text" style={{ fontSize: '24px' }} />
                <div className="terminal-text mt-2">LOADING STATS...</div>
            </div>
        );
    }

    return (
        <div className="terminal-bg p-4">
            <h3 className="terminal-text mb-4">SYSTEM DASHBOARD</h3>
            
            <Row gutter={[16, 16]}>
                <Col xs={24} md={12} lg={6}>
                    <Card className="stats-card">
                        <div className="text-center">
                            <DashboardOutlined className="terminal-text" style={{ fontSize: '32px' }} />
                            <h4 className="terminal-text mt-2">CPU USAGE</h4>
                            <Progress
                                type="circle"
                                percent={stats.cpu?.usage || 0}
                                strokeColor="#00ff00"
                                trailColor="#333"
                                format={percent => `${percent}%`}
                            />
                            <div className="terminal-text mt-2">
                                Cores: {stats.cpu?.cores || 'N/A'}
                            </div>
                        </div>
                    </Card>
                </Col>
                
                <Col xs={24} md={12} lg={6}>
                    <Card className="stats-card">
                        <div className="text-center">
                            {/* ✅ FIXED: Use DatabaseOutlined */}
                            <DatabaseOutlined className="terminal-text" style={{ fontSize: '32px' }} />
                            <h4 className="terminal-text mt-2">MEMORY</h4>
                            <div className="progress-bar-terminal mt-3">
                                <div 
                                    className="progress-fill"
                                    style={{ width: `${stats.memory?.usage || 0}%` }}
                                />
                            </div>
                            <div className="terminal-text mt-2">
                                {stats.memory?.used || '0'}GB / {stats.memory?.total || '0'}GB
                            </div>
                            <div className="terminal-text">
                                Usage: {stats.memory?.usage || '0'}%
                            </div>
                        </div>
                    </Card>
                </Col>
                
                <Col xs={24} md={12} lg={6}>
                    <Card className="stats-card">
                        <div className="text-center">
                            <CodeOutlined className="terminal-text" style={{ fontSize: '32px' }} />
                            <h4 className="terminal-text mt-2">ACTIVE INSTANCES</h4>
                            <div className="display-4 terminal-text">
                                {stats.activeInstances || 0}
                            </div>
                            <div className="terminal-text mt-2">
                                Total Processes: {stats.processes?.length || 0}
                            </div>
                        </div>
                    </Card>
                </Col>
                
                <Col xs={24} md={12} lg={6}>
                    <Card className="stats-card">
                        <div className="text-center">
                            <LoadingOutlined className="terminal-text" style={{ fontSize: '32px' }} />
                            <h4 className="terminal-text mt-2">SYSTEM LOAD</h4>
                            <div className="terminal-text display-6">
                                {stats.cpu?.load || '0'}
                            </div>
                            <div className="terminal-text mt-2">
                                Processes Running
                            </div>
                        </div>
                    </Card>
                </Col>
            </Row>
            
            {/* Top Processes */}
            <div className="mt-4">
                <h4 className="terminal-text mb-3">TOP PROCESSES</h4>
                <div className="terminal-bg p-3">
                    <table className="table table-dark table-borderless">
                        <thead>
                            <tr>
                                <th className="terminal-text">PID</th>
                                <th className="terminal-text">NAME</th>
                                <th className="terminal-text">CPU %</th>
                                <th className="terminal-text">MEM %</th>
                            </tr>
                        </thead>
                        <tbody>
                            {stats.processes?.slice(0, 5).map((proc, index) => (
                                <tr key={index}>
                                    <td className="text-success">{proc.pid}</td>
                                    <td className="terminal-text">{proc.name}</td>
                                    <td className="text-warning">{proc.cpu.toFixed(1)}%</td>
                                    <td className="text-info">{proc.mem.toFixed(1)}%</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default StatsPanel;
