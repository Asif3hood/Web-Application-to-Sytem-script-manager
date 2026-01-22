import React, { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Input, Space, Tag, message } from 'antd';
import { PlayCircleOutlined, StopOutlined, PlusOutlined, EyeOutlined } from '@ant-design/icons';
import InstanceLogs from './InstanceLogs';
import { commandsService, processService } from '../services/api'; // ✅ Import services
import './../styles/hacker-theme.css';

const CommandList = () => {
    const [commands, setCommands] = useState([]);
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [editingCommand, setEditingCommand] = useState(null);
    const [form] = Form.useForm();
    const [logsModalVisible, setLogsModalVisible] = useState(false);
    const [selectedCommand, setSelectedCommand] = useState(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        fetchCommands();
    }, []);

    const fetchCommands = async () => {
        try {
            setLoading(true);
            const result = await commandsService.getCommands();
            if (result.success) {
                setCommands(result.commands || []);
            } else {
                message.error(result.message || 'Failed to fetch commands');
            }
        } catch (error) {
            console.error('Failed to fetch commands:', error);
            message.error('Failed to fetch commands');
        } finally {
            setLoading(false);
        }
    };

    const handleStart = async (id, command) => {
        try {
            const result = await processService.startProcess(id, command);
            if (result.success) {
                message.success('Process started successfully');
                fetchCommands();
            } else {
                message.error(result.message || 'Failed to start process');
            }
        } catch (error) {
            console.error('Failed to start process:', error);
            message.error('Failed to start process');
        }
    };

    const handleStop = async (id) => {
        try {
            const result = await processService.stopProcess(id);
            if (result.success) {
                message.success('Process stopped successfully');
                fetchCommands();
            } else {
                message.error(result.message || 'Failed to stop process');
            }
        } catch (error) {
            console.error('Failed to stop process:', error);
            message.error('Failed to stop process');
        }
    };

    const showAddModal = (command = null) => {
        setEditingCommand(command);
        form.setFieldsValue(command || {});
        setIsModalVisible(true);
    };

    const handleSave = async (values) => {
        try {
            let result;
            
            if (editingCommand) {
                // Update existing command
                result = await commandsService.updateCommand(editingCommand.id, values);
            } else {
                // Create new command
                result = await commandsService.createCommand(values);
            }
            
            if (result.success) {
                message.success(editingCommand ? 'Command updated successfully' : 'Command added successfully');
                setIsModalVisible(false);
                fetchCommands();
                form.resetFields();
            } else {
                message.error(result.message || 'Failed to save command');
            }
        } catch (error) {
            console.error('Failed to save command:', error);
            message.error('Failed to save command');
        }
    };

    const showLogs = (command) => {
        setSelectedCommand(command);
        setLogsModalVisible(true);
    };

    const handleDelete = async (id) => {
        Modal.confirm({
            title: 'Delete Command',
            content: 'Are you sure you want to delete this command?',
            okText: 'Delete',
            okType: 'danger',
            cancelText: 'Cancel',
            className: 'hacker-modal',
            onOk: async () => {
                try {
                    const result = await commandsService.deleteCommand(id);
                    if (result.success) {
                        message.success('Command deleted successfully');
                        fetchCommands();
                    } else {
                        message.error(result.message || 'Failed to delete command');
                    }
                } catch (error) {
                    console.error('Failed to delete command:', error);
                    message.error('Failed to delete command');
                }
            }
        });
    };

    const columns = [
        {
            title: 'NAME',
            dataIndex: 'name',
            key: 'name',
            render: (text) => <span className="terminal-text">{text}</span>
        },
        {
            title: 'COMMAND',
            dataIndex: 'command',
            key: 'command',
            render: (text) => <code className="text-warning">{text}</code>
        },
        {
            title: 'STATUS',
            dataIndex: 'status',
            key: 'status',
            render: (status, record) => (
                <Tag color={status === 'running' ? 'green' : 'red'}>
                    {status === 'running' ? 'RUNNING' : 'STOPPED'}
                </Tag>
            )
        },
        {
            title: 'PID',
            dataIndex: 'pid',
            key: 'pid',
            render: (pid) => (
                <span className={pid ? 'text-success' : 'text-secondary'}>
                    {pid || 'N/A'}
                </span>
            )
        },
        {
            title: 'ACTIONS',
            key: 'actions',
            render: (_, record) => (
                <Space>
                    <Button
                        type="primary"
                        icon={<PlayCircleOutlined />}
                        onClick={() => handleStart(record.id, record.command)}
                        disabled={record.status === 'running'}
                        className="btn-terminal"
                    >
                        START
                    </Button>
                    <Button
                        danger
                        icon={<StopOutlined />}
                        onClick={() => handleStop(record.id)}
                        disabled={record.status !== 'running'}
                        className="btn-terminal"
                    >
                        STOP
                    </Button>
                    <Button
                        icon={<EyeOutlined />}
                        onClick={() => showLogs(record)}
                        className="btn-terminal"
                        disabled={record.status !== 'running'}
                    >
                        LOGS
                    </Button>
                    <Button
                        onClick={() => showAddModal(record)}
                        className="btn-terminal"
                    >
                        EDIT
                    </Button>
                    <Button
                        danger
                        onClick={() => handleDelete(record.id)}
                        className="btn-terminal"
                    >
                        DELETE
                    </Button>
                </Space>
            )
        }
    ];

    return (
        <div className="terminal-bg p-4">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <h3 className="terminal-text">COMMAND MANAGER</h3>
                <Button
                    type="primary"
                    icon={<PlusOutlined />}
                    onClick={() => showAddModal()}
                    className="btn-terminal"
                >
                    ADD COMMAND
                </Button>
            </div>

            <Table
                columns={columns}
                dataSource={commands}
                rowKey="id"
                loading={loading}
                pagination={false}
                className="terminal-table"
                rowClassName={() => 'terminal-row'}
            />

            <Modal
                title={editingCommand ? "EDIT COMMAND" : "ADD NEW COMMAND"}
                open={isModalVisible}
                onCancel={() => setIsModalVisible(false)}
                footer={null}
                className="hacker-modal"
            >
                <Form form={form} onFinish={handleSave} layout="vertical">
                    <Form.Item
                        name="name"
                        label="Command Name"
                        rules={[{ required: true, message: 'Please enter a name' }]}
                    >
                        <Input className="terminal-input" placeholder="e.g., Node.js Server" />
                    </Form.Item>
                    
                    <Form.Item
                        name="command"
                        label="Command to Execute"
                        rules={[{ required: true, message: 'Please enter a command' }]}
                    >
                        <Input.TextArea 
                            rows={4} 
                            className="terminal-input"
                            placeholder="e.g., node server.js"
                        />
                    </Form.Item>
                    
                    <Form.Item
                        name="description"
                        label="Description"
                    >
                        <Input.TextArea 
                            rows={2} 
                            className="terminal-input"
                            placeholder="Optional description"
                        />
                    </Form.Item>
                    
                    <Form.Item>
                        <Space>
                            <Button type="primary" htmlType="submit" className="btn-terminal">
                                SAVE
                            </Button>
                            <Button onClick={() => setIsModalVisible(false)} className="btn-terminal">
                                CANCEL
                            </Button>
                        </Space>
                    </Form.Item>
                </Form>
            </Modal>

            <InstanceLogs
                visible={logsModalVisible}
                onClose={() => setLogsModalVisible(false)}
                command={selectedCommand}
            />
        </div>
    );
};

export default CommandList;