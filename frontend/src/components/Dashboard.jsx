import React, { useState, useEffect } from 'react';
import { useNavigate, Routes, Route, useLocation } from 'react-router-dom';
import { 
    Layout, Menu, Breadcrumb, Button, Avatar, Dropdown, 
    Badge, Card, Row, Col, Statistic, Progress 
} from 'antd';
import { 
    DashboardOutlined,
    CodeOutlined,
    TeamOutlined,
    SettingOutlined,
    MonitorOutlined,
    LogoutOutlined,
    UserOutlined,
    BellOutlined,
    MenuFoldOutlined,
    MenuUnfoldOutlined,
    RiseOutlined,
    DatabaseOutlined,
    CloudServerOutlined,
    AlertOutlined 
} from '@ant-design/icons';

import CommandList from './CommandList';
import StatsPanel from './StatsPanel';
import ProcessMonitor from './ProcessMonitor';
import UserManagement from './UserManagement';
import Settings from './Settings';

import { logout } from '../services/auth';
import { statsService } from '../services/api';

import './../styles/hacker-theme.css';

const { Header, Sider, Content, Footer } = Layout;

const Dashboard = ({ user, onLogout }) => {
    const [collapsed, setCollapsed] = useState(false);
    const [stats, setStats] = useState(null);
    const [alerts, setAlerts] = useState([]);
    const [selectedMenu, setSelectedMenu] = useState('dashboard'); // ✅ ADDED MISSING STATE
    const navigate = useNavigate();
    const location = useLocation();

    useEffect(() => {
        fetchStats();
        fetchAlerts();
        
        const interval = setInterval(() => {
            fetchStats();
        }, 5000);
        
        return () => clearInterval(interval);
    }, []);

    // Update selected menu based on current route
    useEffect(() => {
        const path = location.pathname;
        if (path.includes('/commands')) setSelectedMenu('commands');
        else if (path.includes('/monitor')) setSelectedMenu('monitor');
        else if (path.includes('/users')) setSelectedMenu('users');
        else if (path.includes('/settings')) setSelectedMenu('settings');
        else setSelectedMenu('dashboard');
    }, [location.pathname]);

    const fetchStats = async () => {
        try {
            const data = await statsService.getStats();
            setStats(data.stats);
        } catch (error) {
            console.error('Failed to fetch stats:', error);
        }
    };

    const fetchAlerts = () => {
        // Mock alerts
        setAlerts([
            { id: 1, type: 'warning', message: 'CPU usage above 80%', time: '2 min ago' },
            { id: 2, type: 'error', message: 'Process "web-server" crashed', time: '5 min ago' },
            { id: 3, type: 'info', message: 'New user logged in', time: '10 min ago' }
        ]);
    };

    const handleLogout = () => {
        logout();
        onLogout();
    };

    const userMenu = (
        <Menu className="terminal-dropdown">
            <Menu.Item key="profile" icon={<UserOutlined />}>
                Profile
            </Menu.Item>
            <Menu.Item key="settings" icon={<SettingOutlined />}>
                Settings
            </Menu.Item>
            <Menu.Divider />
            <Menu.Item key="logout" icon={<LogoutOutlined />} onClick={handleLogout}>
                Logout
            </Menu.Item>
        </Menu>
    );

    const alertMenu = (
        <Menu className="terminal-dropdown">
            {alerts.map(alert => (
                <Menu.Item key={alert.id} className={alert.type === 'error' ? 'text-danger' : ''}>
                    <div className="d-flex justify-content-between">
                        <span>{alert.message}</span>
                        <small className="text-muted">{alert.time}</small>
                    </div>
                </Menu.Item>
            ))}
            {alerts.length === 0 && (
                <Menu.Item key="no-alerts" disabled>
                    No alerts
                </Menu.Item>
            )}
            <Menu.Divider />
            <Menu.Item key="view-all">
                View All Alerts
            </Menu.Item>
        </Menu>
    );

    const menuItems = [
        {
            key: 'dashboard',
            icon: <DashboardOutlined />,
            label: 'Dashboard',
            onClick: () => navigate('/dashboard')
        },
        {
            key: 'commands',
            icon: <CodeOutlined />,
            label: 'Command Manager',
            onClick: () => navigate('/dashboard/commands')
        },
        {
            key: 'monitor',
            icon: <MonitorOutlined />,
            label: 'Process Monitor',
            onClick: () => navigate('/dashboard/monitor')
        },
        {
            key: 'users',
            icon: <TeamOutlined />,
            label: 'User Management',
            onClick: () => navigate('/dashboard/users')
        },
        {
            key: 'settings',
            icon: <SettingOutlined />,
            label: 'Settings',
            onClick: () => navigate('/dashboard/settings')
        }
    ];

    const renderQuickStats = () => (
        <Row gutter={[16, 16]} className="mb-4">
            <Col xs={24} sm={12} md={6}>
                <Card className="stats-card">
                    <Statistic
                        title="CPU Usage"
                        value={stats?.cpu?.usage || 0}
                        suffix="%"
                        valueStyle={{ color: '#00ff00' }}
                        prefix={<RiseOutlined />}
                    />
                    <Progress 
                        percent={stats?.cpu?.usage || 0} 
                        size="small" 
                        strokeColor="#00ff00"
                        trailColor="#333"
                        showInfo={false}
                    />
                </Card>
            </Col>
            
            <Col xs={24} sm={12} md={6}>
                <Card className="stats-card">
                    <Statistic
                        title="Memory Usage"
                        value={stats?.memory?.usage || 0}
                        suffix="%"
                        valueStyle={{ color: '#1890ff' }}
                        prefix={<DatabaseOutlined />}
                    />
                    <Progress 
                        percent={stats?.memory?.usage || 0} 
                        size="small" 
                        strokeColor="#1890ff"
                        trailColor="#333"
                        showInfo={false}
                    />
                </Card>
            </Col>
            
            <Col xs={24} sm={12} md={6}>
                <Card className="stats-card">
                    <Statistic
                        title="Active Processes"
                        value={stats?.activeInstances || 0}
                        valueStyle={{ color: '#52c41a' }}
                        prefix={<CloudServerOutlined />}
                    />
                    <div className="text-muted" style={{ fontSize: '12px' }}>
                        Total: {stats?.processes?.length || 0}
                    </div>
                </Card>
            </Col>
            
            <Col xs={24} sm={12} md={6}>
                <Card className="stats-card">
                    <Statistic
                        title="System Load"
                        value={stats?.cpu?.load || 0}
                        valueStyle={{ color: '#faad14' }}
                        prefix={<AlertOutlined />}
                    />
                    <div className="text-muted" style={{ fontSize: '12px' }}>
                        Running processes
                    </div>
                </Card>
            </Col>
        </Row>
    );

    return (
        <Layout className="hacker-theme min-vh-100">
            <Sider 
                trigger={null} 
                collapsible 
                collapsed={collapsed}
                className="terminal-sidebar"
                width={250}
            >
                <div className="logo p-3 text-center">
                    {!collapsed ? (
                        <h3 className="glow-text mb-0">SYSTEM CONTROL</h3>
                    ) : (
                        <h3 className="glow-text mb-0">SC</h3>
                    )}
                </div>
                
                <Menu
                    theme="dark"
                    mode="inline"
                    selectedKeys={[selectedMenu]}
                    items={menuItems}
                    className="terminal-menu"
                />
                
                {!collapsed && (
                    <div className="sidebar-footer p-3 terminal-bg">
                        <div className="terminal-text text-center">
                            <small>v2.0.1</small>
                            <div className="mt-2">
                                <div className="scan-line"></div>
                            </div>
                        </div>
                    </div>
                )}
            </Sider>
            
            <Layout>
                <Header className="terminal-header d-flex align-items-center justify-content-between">
                    <div className="d-flex align-items-center">
                        <Button
                            type="text"
                            icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
                            onClick={() => setCollapsed(!collapsed)}
                            className="terminal-text me-3"
                        />
                        
                        <Breadcrumb className="terminal-breadcrumb">
                            <Breadcrumb.Item>Dashboard</Breadcrumb.Item>
                            <Breadcrumb.Item>
                                {selectedMenu.charAt(0).toUpperCase() + selectedMenu.slice(1)}
                            </Breadcrumb.Item>
                        </Breadcrumb>
                    </div>
                    
                    <div className="d-flex align-items-center">
                        <Dropdown overlay={alertMenu} trigger={['click']}>
                            <Badge count={alerts.length} size="small">
                                <Button 
                                    type="text" 
                                    icon={<BellOutlined />}
                                    className="terminal-text me-2"
                                />
                            </Badge>
                        </Dropdown>
                        
                        <Dropdown overlay={userMenu} trigger={['click']}>
                            <div className="d-flex align-items-center cursor-pointer">
                                <Avatar 
                                    icon={<UserOutlined />}
                                    className="me-2"
                                    style={{ backgroundColor: '#00ff00' }}
                                />
                                {!collapsed && (
                                    <span className="terminal-text">
                                        {user?.username}
                                    </span>
                                )}
                            </div>
                        </Dropdown>
                    </div>
                </Header>
                
                <Content className="p-3">
                    <Routes>
                        <Route path="/" element={
                            <>
                                {renderQuickStats()}
                                <StatsPanel stats={stats} />
                            </>
                        } />
                        <Route path="/commands" element={<CommandList />} />
                        <Route path="/monitor" element={<ProcessMonitor />} />
                        <Route path="/users" element={<UserManagement />} />
                        <Route path="/settings" element={<Settings />} />
                    </Routes>
                </Content>
                
                <Footer className="terminal-footer text-center">
                    <div className="terminal-text">
                        <small>
                            SYSTEM STATUS: ONLINE | UPTIME: {stats?.uptime ? 
                            `${Math.floor(stats.uptime / 3600)}h ${Math.floor((stats.uptime % 3600) / 60)}m` : 'N/A'}
                        </small>
                        <div className="mt-1">
                            <small className="text-muted">
                                © 2024 Server Management Portal v2.0 | Last Update: {new Date().toLocaleTimeString()}
                            </small>
                        </div>
                    </div>
                </Footer>
            </Layout>
        </Layout>
    );
};

export default Dashboard;