import React, { useState, useEffect } from 'react';
import { 
    Table, Button, Modal, Form, Input, Select, Tag, 
    Space, Avatar, Tooltip, Popconfirm, message 
} from 'antd';
import { 
    UserAddOutlined, 
    EditOutlined, 
    DeleteOutlined, 
    LockOutlined,
    UserOutlined,
    MailOutlined,
    TeamOutlined,
    CheckCircleOutlined,
    CloseCircleOutlined 
} from '@ant-design/icons';
import './../styles/hacker-theme.css';

const { Option } = Select;

const UserManagement = () => {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(false);
    const [modalVisible, setModalVisible] = useState(false);
    const [editingUser, setEditingUser] = useState(null);
    const [form] = Form.useForm();

    // Mock data - in production, fetch from API
    const mockUsers = [
        {
            id: 1,
            username: 'admin',
            email: 'admin@server.com',
            role: 'admin',
            status: 'active',
            createdAt: '2024-01-01',
            lastLogin: '2024-06-15 14:30:00'
        },
        {
            id: 2,
            username: 'operator',
            email: 'operator@server.com',
            role: 'operator',
            status: 'active',
            createdAt: '2024-02-15',
            lastLogin: '2024-06-14 10:15:00'
        },
        {
            id: 3,
            username: 'viewer',
            email: 'viewer@server.com',
            role: 'viewer',
            status: 'inactive',
            createdAt: '2024-03-10',
            lastLogin: '2024-06-10 09:45:00'
        }
    ];

    useEffect(() => {
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        setLoading(true);
        // Simulate API call
        setTimeout(() => {
            setUsers(mockUsers);
            setLoading(false);
        }, 500);
    };

    const handleAddUser = () => {
        setEditingUser(null);
        form.resetFields();
        setModalVisible(true);
    };

    const handleEditUser = (user) => {
        setEditingUser(user);
        form.setFieldsValue(user);
        setModalVisible(true);
    };

    const handleDeleteUser = (userId) => {
        // API call to delete user
        message.success('User deleted successfully');
        fetchUsers();
    };

    const handleSaveUser = async (values) => {
        try {
            if (editingUser) {
                // Update user
                message.success('User updated successfully');
            } else {
                // Add new user
                message.success('User added successfully');
            }
            setModalVisible(false);
            fetchUsers();
        } catch (error) {
            message.error('Failed to save user');
        }
    };

    const handleResetPassword = (userId) => {
        Modal.confirm({
            title: 'Reset Password',
            content: 'Are you sure you want to reset this user\'s password?',
            okText: 'Reset',
            okType: 'danger',
            cancelText: 'Cancel',
            className: 'hacker-modal',
            onOk: () => {
                message.success('Password reset email sent');
            }
        });
    };

    const columns = [
        {
            title: 'USER',
            dataIndex: 'username',
            key: 'username',
            render: (text, record) => (
                <div className="d-flex align-items-center">
                    <Avatar 
                        icon={<UserOutlined />}
                        className="me-2"
                        style={{ backgroundColor: getAvatarColor(record.role) }}
                    />
                    <div>
                        <div className="terminal-text">{text}</div>
                        <div className="text-muted" style={{ fontSize: '12px' }}>
                            {record.email}
                        </div>
                    </div>
                </div>
            )
        },
        {
            title: 'ROLE',
            dataIndex: 'role',
            key: 'role',
            render: (role) => (
                <Tag color={getRoleColor(role)} className="terminal-text">
                    {role.toUpperCase()}
                </Tag>
            )
        },
        {
            title: 'STATUS',
            dataIndex: 'status',
            key: 'status',
            render: (status) => (
                <div className="d-flex align-items-center">
                    {status === 'active' ? (
                        <>
                            <CheckCircleOutlined className="text-success me-1" />
                            <span className="text-success">ACTIVE</span>
                        </>
                    ) : (
                        <>
                            <CloseCircleOutlined className="text-danger me-1" />
                            <span className="text-danger">INACTIVE</span>
                        </>
                    )}
                </div>
            )
        },
        {
            title: 'LAST LOGIN',
            dataIndex: 'lastLogin',
            key: 'lastLogin',
            render: (date) => (
                <div className="terminal-text">
                    {new Date(date).toLocaleString()}
                </div>
            )
        },
        {
            title: 'CREATED',
            dataIndex: 'createdAt',
            key: 'createdAt',
            render: (date) => (
                <div className="text-muted">
                    {new Date(date).toLocaleDateString()}
                </div>
            )
        },
        {
            title: 'ACTIONS',
            key: 'actions',
            render: (_, record) => (
                <Space>
                    <Tooltip title="Edit User">
                        <Button
                            size="small"
                            icon={<EditOutlined />}
                            onClick={() => handleEditUser(record)}
                            className="btn-terminal"
                        />
                    </Tooltip>
                    
                    <Tooltip title="Reset Password">
                        <Button
                            size="small"
                            icon={<LockOutlined />}
                            onClick={() => handleResetPassword(record.id)}
                            className="btn-terminal"
                        />
                    </Tooltip>
                    
                    {record.role !== 'admin' && (
                        <Popconfirm
                            title="Delete User"
                            description="Are you sure you want to delete this user?"
                            onConfirm={() => handleDeleteUser(record.id)}
                            okText="Delete"
                            cancelText="Cancel"
                            okType="danger"
                        >
                            <Tooltip title="Delete User">
                                <Button
                                    size="small"
                                    danger
                                    icon={<DeleteOutlined />}
                                    className="btn-terminal"
                                />
                            </Tooltip>
                        </Popconfirm>
                    )}
                </Space>
            )
        }
    ];

    const getAvatarColor = (role) => {
        switch (role) {
            case 'admin': return '#ff4d4f';
            case 'operator': return '#1890ff';
            case 'viewer': return '#52c41a';
            default: return '#722ed1';
        }
    };

    const getRoleColor = (role) => {
        switch (role) {
            case 'admin': return 'red';
            case 'operator': return 'blue';
            case 'viewer': return 'green';
            default: return 'purple';
        }
    };

    return (
        <div className="terminal-bg p-4">
            {/* Header */}
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <h3 className="terminal-text">
                        <TeamOutlined className="me-2" />
                        USER MANAGEMENT
                    </h3>
                    <div className="terminal-text text-muted">
                        Manage system users and permissions
                    </div>
                </div>
                
                <Button
                    type="primary"
                    icon={<UserAddOutlined />}
                    onClick={handleAddUser}
                    className="btn-terminal"
                >
                    ADD USER
                </Button>
            </div>

            {/* Stats */}
            <div className="row mb-4">
                <div className="col-md-3 mb-3">
                    <div className="stats-card p-3">
                        <div className="terminal-text">TOTAL USERS</div>
                        <div className="display-6 terminal-text">{users.length}</div>
                    </div>
                </div>
                
                <div className="col-md-3 mb-3">
                    <div className="stats-card p-3">
                        <div className="terminal-text">ACTIVE USERS</div>
                        <div className="display-6 text-success">
                            {users.filter(u => u.status === 'active').length}
                        </div>
                    </div>
                </div>
                
                <div className="col-md-3 mb-3">
                    <div className="stats-card p-3">
                        <div className="terminal-text">ADMINS</div>
                        <div className="display-6 text-danger">
                            {users.filter(u => u.role === 'admin').length}
                        </div>
                    </div>
                </div>
                
                <div className="col-md-3 mb-3">
                    <div className="stats-card p-3">
                        <div className="terminal-text">OPERATORS</div>
                        <div className="display-6 text-info">
                            {users.filter(u => u.role === 'operator').length}
                        </div>
                    </div>
                </div>
            </div>

            {/* Users Table */}
            <div className="terminal-bg-inner">
                <Table
                    columns={columns}
                    dataSource={users}
                    rowKey="id"
                    loading={loading}
                    pagination={{
                        pageSize: 10,
                        showSizeChanger: true,
                        className: 'terminal-pagination'
                    }}
                    className="terminal-table"
                />
            </div>

            {/* Add/Edit User Modal */}
            <Modal
                title={
                    <div className="terminal-text">
                        {editingUser ? 'EDIT USER' : 'ADD NEW USER'}
                    </div>
                }
                open={modalVisible}
                onCancel={() => setModalVisible(false)}
                footer={null}
                className="hacker-modal"
            >
                <Form
                    form={form}
                    onFinish={handleSaveUser}
                    layout="vertical"
                    initialValues={{ role: 'viewer', status: 'active' }}
                >
                    <Form.Item
                        name="username"
                        label="Username"
                        rules={[
                            { required: true, message: 'Please enter username' },
                            { min: 3, message: 'Username must be at least 3 characters' }
                        ]}
                    >
                        <Input 
                            prefix={<UserOutlined />}
                            className="terminal-input"
                            placeholder="Enter username"
                        />
                    </Form.Item>
                    
                    <Form.Item
                        name="email"
                        label="Email"
                        rules={[
                            { required: true, message: 'Please enter email' },
                            { type: 'email', message: 'Please enter a valid email' }
                        ]}
                    >
                        <Input 
                            prefix={<MailOutlined />}
                            className="terminal-input"
                            placeholder="Enter email"
                        />
                    </Form.Item>
                    
                    {!editingUser && (
                        <Form.Item
                            name="password"
                            label="Password"
                            rules={[
                                { required: true, message: 'Please enter password' },
                                { min: 6, message: 'Password must be at least 6 characters' }
                            ]}
                        >
                            <Input.Password 
                                prefix={<LockOutlined />}
                                className="terminal-input"
                                placeholder="Enter password"
                            />
                        </Form.Item>
                    )}
                    
                    <Form.Item
                        name="role"
                        label="Role"
                        rules={[{ required: true, message: 'Please select role' }]}
                    >
                        <Select className="terminal-input">
                            <Option value="admin">Admin (Full Access)</Option>
                            <Option value="operator">Operator (Start/Stop Processes)</Option>
                            <Option value="viewer">Viewer (Read Only)</Option>
                        </Select>
                    </Form.Item>
                    
                    <Form.Item
                        name="status"
                        label="Status"
                    >
                        <Select className="terminal-input">
                            <Option value="active">Active</Option>
                            <Option value="inactive">Inactive</Option>
                        </Select>
                    </Form.Item>
                    
                    <Form.Item>
                        <Space className="float-end">
                            <Button onClick={() => setModalVisible(false)} className="btn-terminal">
                                CANCEL
                            </Button>
                            <Button type="primary" htmlType="submit" className="btn-terminal">
                                {editingUser ? 'UPDATE' : 'CREATE'}
                            </Button>
                        </Space>
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
};

export default UserManagement;