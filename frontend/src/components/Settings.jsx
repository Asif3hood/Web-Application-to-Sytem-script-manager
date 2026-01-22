import React, { useState, useEffect } from 'react';
import { 
    Tabs, Form, Input, Switch, Button, Card, Select, 
    Slider, InputNumber, message, Alert, Divider, Space 
} from 'antd';
import { 
    SaveOutlined, 
    ReloadOutlined,
    SettingOutlined,
    NotificationOutlined,
    // ✅ FIXED: Use SecurityScanOutlined instead of SecurityScanOutlined
    SecurityScanOutlined,
    ApiOutlined,
    DatabaseOutlined,
    BellOutlined,
    CloudOutlined 
} from '@ant-design/icons';

import './../styles/hacker-theme.css';

const { TabPane } = Tabs;
const { Option } = Select;
const { TextArea } = Input;

const Settings = () => {
    const [form] = Form.useForm();
    const [loading, setLoading] = useState(false);
    const [settings, setSettings] = useState({
        general: {
            appName: 'Server Management Portal',
            timezone: 'UTC',
            autoRefresh: true,
            refreshInterval: 5,
            maxLogSize: 100,
            theme: 'dark'
        },
        notifications: {
            emailNotifications: false,
            emailAddress: '',
            slackWebhook: '',
            discordWebhook: '',
            processStartStop: true,
            systemAlerts: true,
            cpuThreshold: 80,
            memoryThreshold: 85
        },
        security: {
            sessionTimeout: 30,
            maxLoginAttempts: 5,
            enable2FA: false,
            ipWhitelist: '',
            requireSSL: true,
            passwordExpiry: 90
        },
        api: {
            enableAPI: true,
            apiKey: 'sk_*******',
            rateLimit: 100,
            corsOrigins: 'http://localhost:3000',
            logLevel: 'info'
        }
    });

    useEffect(() => {
        loadSettings();
    }, []);

    const loadSettings = async () => {
        setLoading(true);
        setTimeout(() => {
            setLoading(false);
        }, 1000);
    };

    const handleSave = async (values) => {
        try {
            setLoading(true);
            await new Promise(resolve => setTimeout(resolve, 1000));
            message.success('Settings saved successfully');
            setSettings(values);
        } catch (error) {
            message.error('Failed to save settings');
        } finally {
            setLoading(false);
        }
    };

    const handleReset = () => {
        form.resetFields();
        message.info('Settings reset to default');
    };

    const generateApiKey = () => {
        const newKey = 'sk_' + Math.random().toString(36).substring(2) + Math.random().toString(36).substring(2);
        form.setFieldsValue({
            api: {
                ...form.getFieldValue('api'),
                apiKey: newKey
            }
        });
        message.success('New API key generated');
    };

    return (
        <div className="terminal-bg p-4">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <h3 className="terminal-text">
                        <SettingOutlined className="me-2" />
                        SYSTEM SETTINGS
                    </h3>
                    <div className="terminal-text text-muted">
                        Configure application preferences and security
                    </div>
                </div>
                
                <Space>
                    <Button
                        icon={<ReloadOutlined />}
                        onClick={handleReset}
                        className="btn-terminal"
                    >
                        RESET
                    </Button>
                    <Button
                        type="primary"
                        icon={<SaveOutlined />}
                        onClick={() => form.submit()}
                        loading={loading}
                        className="btn-terminal"
                    >
                        SAVE SETTINGS
                    </Button>
                </Space>
            </div>

            <Alert
                message="Settings Configuration"
                description="Changes to these settings will affect the entire application. Some changes may require a restart."
                type="info"
                showIcon
                className="mb-4 terminal-bg"
            />


            <Form
                form={form}
                onFinish={handleSave}
                initialValues={settings}
                layout="vertical"
            >
                <Tabs defaultActiveKey="general" className="hacker-tabs">
                    {/* General Settings */}
                    <TabPane
                        tab={
                            <span>
                                <SettingOutlined />
                                GENERAL
                            </span>
                        }
                        key="general"
                    >
                        <Card className="terminal-bg mb-3">
                            <Form.Item
                                name={['general', 'appName']}
                                label="Application Name"
                                rules={[{ required: true }]}
                            >
                                <Input className="terminal-input" />
                            </Form.Item>
                            
                            <Form.Item
                                name={['general', 'timezone']}
                                label="Timezone"
                            >
                                <Select className="terminal-input">
                                    <Option value="UTC">UTC</Option>
                                    <Option value="EST">Eastern Time</Option>
                                    <Option value="PST">Pacific Time</Option>
                                    <Option value="GMT">GMT</Option>
                                </Select>
                            </Form.Item>
                            
                            <Form.Item
                                name={['general', 'theme']}
                                label="Theme"
                            >
                                <Select className="terminal-input">
                                    <Option value="dark">Dark (Terminal)</Option>
                                    <Option value="light">Light</Option>
                                    <Option value="blue">Blue</Option>
                                </Select>
                            </Form.Item>
                            
                            <Form.Item
                                name={['general', 'autoRefresh']}
                                label="Auto Refresh"
                                valuePropName="checked"
                            >
                                <Switch 
                                    checkedChildren="ON" 
                                    unCheckedChildren="OFF"
                                    className="terminal-switch"
                                />
                            </Form.Item>
                            
                            <Form.Item
                                name={['general', 'refreshInterval']}
                                label="Refresh Interval (seconds)"
                            >
                                <Slider 
                                    min={1}
                                    max={60}
                                    marks={{
                                        1: '1s',
                                        30: '30s',
                                        60: '60s'
                                    }}
                                    className="terminal-slider"
                                />
                            </Form.Item>
                            
                            <Form.Item
                                name={['general', 'maxLogSize']}
                                label="Max Log Size (MB)"
                            >
                                <InputNumber 
                                    min={10}
                                    max={1000}
                                    className="terminal-input"
                                    addonAfter="MB"
                                />
                            </Form.Item>
                        </Card>
                    </TabPane>

                    {/* Notification Settings */}
                    <TabPane
                        tab={
                            <span>
                                <NotificationOutlined />
                                NOTIFICATIONS
                            </span>
                        }
                        key="notifications"
                    >
                        <Card className="terminal-bg mb-3">
                            <Form.Item
                                name={['notifications', 'emailNotifications']}
                                label="Enable Email Notifications"
                                valuePropName="checked"
                            >
                                <Switch 
                                    checkedChildren="ON" 
                                    unCheckedChildren="OFF"
                                    className="terminal-switch"
                                />
                            </Form.Item>
                            
                            <Form.Item
                                name={['notifications', 'emailAddress']}
                                label="Email Address"
                            >
                                <Input 
                                    type="email"
                                    className="terminal-input"
                                    placeholder="admin@example.com"
                                />
                            </Form.Item>
                            
                            <Divider>Alert Triggers</Divider>
                            
                            <Form.Item
                                name={['notifications', 'processStartStop']}
                                label="Process Start/Stop Alerts"
                                valuePropName="checked"
                            >
                                <Switch 
                                    checkedChildren="ON" 
                                    unCheckedChildren="OFF"
                                    className="terminal-switch"
                                />
                            </Form.Item>
                            
                            <Form.Item
                                name={['notifications', 'systemAlerts']}
                                label="System Alert Notifications"
                                valuePropName="checked"
                            >
                                <Switch 
                                    checkedChildren="ON" 
                                    unCheckedChildren="OFF"
                                    className="terminal-switch"
                                />
                            </Form.Item>
                            
                            <Form.Item
                                name={['notifications', 'cpuThreshold']}
                                label="CPU Alert Threshold (%)"
                            >
                                <Slider 
                                    min={50}
                                    max={100}
                                    marks={{
                                        50: '50%',
                                        75: '75%',
                                        90: '90%',
                                        100: '100%'
                                    }}
                                    className="terminal-slider"
                                />
                            </Form.Item>
                            
                            <Form.Item
                                name={['notifications', 'memoryThreshold']}
                                label="Memory Alert Threshold (%)"
                            >
                                <Slider 
                                    min={50}
                                    max={100}
                                    marks={{
                                        50: '50%',
                                        75: '75%',
                                        90: '90%',
                                        100: '100%'
                                    }}
                                    className="terminal-slider"
                                />
                            </Form.Item>
                            
                            <Divider>Integrations</Divider>
                            
                            <Form.Item
                                name={['notifications', 'slackWebhook']}
                                label="Slack Webhook URL"
                            >
                                <Input 
                                    className="terminal-input"
                                    placeholder="https://hooks.slack.com/services/..."
                                />
                            </Form.Item>
                            
                            <Form.Item
                                name={['notifications', 'discordWebhook']}
                                label="Discord Webhook URL"
                            >
                                <Input 
                                    className="terminal-input"
                                    placeholder="https://discord.com/api/webhooks/..."
                                />
                            </Form.Item>
                        </Card>
                    </TabPane>

                    {/* Security Settings */}
                    <TabPane
                        tab={
                            <span>
                                <SecurityScanOutlined />
                                SECURITY
                            </span>
                        }
                        key="security"
                    >
                        <Card className="terminal-bg mb-3">
                            <Form.Item
                                name={['security', 'sessionTimeout']}
                                label="Session Timeout (minutes)"
                            >
                                <Slider 
                                    min={5}
                                    max={240}
                                    marks={{
                                        5: '5m',
                                        30: '30m',
                                        60: '1h',
                                        240: '4h'
                                    }}
                                    className="terminal-slider"
                                />
                            </Form.Item>
                            
                            <Form.Item
                                name={['security', 'maxLoginAttempts']}
                                label="Max Login Attempts"
                            >
                                <InputNumber 
                                    min={1}
                                    max={10}
                                    className="terminal-input"
                                />
                            </Form.Item>
                            
                            <Form.Item
                                name={['security', 'enable2FA']}
                                label="Enable Two-Factor Authentication"
                                valuePropName="checked"
                            >
                                <Switch 
                                    checkedChildren="ON" 
                                    unCheckedChildren="OFF"
                                    className="terminal-switch"
                                />
                            </Form.Item>
                            
                            <Form.Item
                                name={['security', 'passwordExpiry']}
                                label="Password Expiry (days)"
                            >
                                <InputNumber 
                                    min={1}
                                    max={365}
                                    className="terminal-input"
                                    addonAfter="days"
                                />
                            </Form.Item>
                            
                            <Form.Item
                                name={['security', 'requireSSL']}
                                label="Require SSL/TLS"
                                valuePropName="checked"
                            >
                                <Switch 
                                    checkedChildren="ON" 
                                    unCheckedChildren="OFF"
                                    className="terminal-switch"
                                />
                            </Form.Item>
                            
                            <Form.Item
                                name={['security', 'ipWhitelist']}
                                label="IP Whitelist (comma-separated)"
                            >
                                <TextArea 
                                    rows={3}
                                    className="terminal-input"
                                    placeholder="192.168.1.1, 10.0.0.0/24"
                                />
                            </Form.Item>
                        </Card>
                    </TabPane>

                    {/* API Settings */}
                    <TabPane
                        tab={
                            <span>
                                <ApiOutlined />
                                API
                            </span>
                        }
                        key="api"
                    >
                        <Card className="terminal-bg mb-3">
                            <Form.Item
                                name={['api', 'enableAPI']}
                                label="Enable REST API"
                                valuePropName="checked"
                            >
                                <Switch 
                                    checkedChildren="ON" 
                                    unCheckedChildren="OFF"
                                    className="terminal-switch"
                                />
                            </Form.Item>
                            
                            <Form.Item
                                name={['api', 'apiKey']}
                                label="API Key"
                            >
                                <Input 
                                    className="terminal-input"
                                    suffix={
                                        <Button 
                                            type="link" 
                                            onClick={generateApiKey}
                                            className="terminal-text"
                                        >
                                            Generate
                                        </Button>
                                    }
                                />
                            </Form.Item>
                            
                            <Form.Item
                                name={['api', 'rateLimit']}
                                label="Rate Limit (requests per minute)"
                            >
                                <InputNumber 
                                    min={10}
                                    max={1000}
                                    className="terminal-input"
                                />
                            </Form.Item>
                            
                            <Form.Item
                                name={['api', 'logLevel']}
                                label="Log Level"
                            >
                                <Select className="terminal-input">
                                    <Option value="debug">Debug</Option>
                                    <Option value="info">Info</Option>
                                    <Option value="warn">Warning</Option>
                                    <Option value="error">Error</Option>
                                </Select>
                            </Form.Item>
                            
                            <Form.Item
                                name={['api', 'corsOrigins']}
                                label="CORS Allowed Origins"
                            >
                                <TextArea 
                                    rows={3}
                                    className="terminal-input"
                                    placeholder="http://localhost:3000, https://yourdomain.com"
                                />
                            </Form.Item>
                        </Card>
                    </TabPane>
                </Tabs>
            </Form>
        </div>
    );
};

export default Settings;
