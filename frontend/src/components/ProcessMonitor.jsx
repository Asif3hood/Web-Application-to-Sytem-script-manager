import React, { useState, useEffect } from 'react';
import { Table, Card, Tag, Progress, Button, Modal, Input, Space, Tooltip } from 'antd';
import { 
    SearchOutlined, 
    ReloadOutlined, 
    InfoCircleOutlined,
    PlayCircleOutlined,
    StopOutlined,
    DashboardOutlined,
    FireOutlined,
    ClockCircleOutlined 
} from '@ant-design/icons';
import { statsService, commandsService } from '../services/api';
import './../styles/hacker-theme.css';

const ProcessMonitor = () => {
    const [processes, setProcesses] = useState([]);
    const [filteredProcesses, setFilteredProcesses] = useState([]);
    const [searchText, setSearchText] = useState('');
    const [loading, setLoading] = useState(false);
    const [selectedProcess, setSelectedProcess] = useState(null);
    const [modalVisible, setModalVisible] = useState(false);
    const [systemInfo, setSystemInfo] = useState(null);
    const [autoRefresh, setAutoRefresh] = useState(true);

    useEffect(() => {
        fetchProcesses();
        const interval = setInterval(() => {
            if (autoRefresh) {
                fetchProcesses();
            }
        }, 3000);
        return () => clearInterval(interval);
    }, [autoRefresh]);

    const fetchProcesses = async () => {
        try {
            setLoading(true);
            const stats = await statsService.getStats();
            setProcesses(stats.processes || []);
            setFilteredProcesses(stats.processes || []);
            setSystemInfo(stats);
        } catch (error) {
            console.error('Failed to fetch processes:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = (value) => {
        setSearchText(value);
        if (!value) {
            setFilteredProcesses(processes);
            return;
        }
        const filtered = processes.filter(proc =>
            proc.name.toLowerCase().includes(value.toLowerCase()) ||
            proc.command?.toLowerCase().includes(value.toLowerCase()) ||
            proc.pid?.toString().includes(value)
        );
        setFilteredProcesses(filtered);
    };

    const handleKillProcess = async (pid) => {
        Modal.confirm({
            title: 'Kill Process',
            content: `Are you sure you want to kill process ${pid}?`,
            okText: 'Kill',
            okType: 'danger',
            cancelText: 'Cancel',
            className: 'hacker-modal',
            onOk: async () => {
                try {
                    // This would call your API to kill the process
                    console.log('Killing process:', pid);
                    fetchProcesses();
                } catch (error) {
                    console.error('Failed to kill process:', error);
                }
            }
        });
    };

    const columns = [
        {
            title: 'PID',
            dataIndex: 'pid',
            key: 'pid',
            width: 100,
            render: (pid) => (
                <Tag color="green" className="terminal-text">
                    {pid}
                </Tag>
            )
        },
        {
            title: 'NAME',
            dataIndex: 'name',
            key: 'name',
            render: (name, record) => (
                <div>
                    <div className="terminal-text">{name}</div>
                    {record.command && (
                        <div className="text-muted" style={{ fontSize: '11px' }}>
                            {record.command.substring(0, 50)}...
                        </div>
                    )}
                </div>
            )
        },
        {
            title: 'CPU %',
            dataIndex: 'cpu',
            key: 'cpu',
            width: 150,
            render: (cpu) => (
                <div>
                    <Progress 
                        percent={cpu} 
                        size="small" 
                        strokeColor={cpu > 80 ? '#ff4d4f' : '#52c41a'}
                        trailColor="#333"
                        showInfo={false}
                    />
                    <span className={cpu > 80 ? 'text-danger' : 'terminal-text'}>
                        {cpu.toFixed(1)}%
                    </span>
                </div>
            ),
            sorter: (a, b) => a.cpu - b.cpu
        },
        {
            title: 'MEM %',
            dataIndex: 'mem',
            key: 'mem',
            width: 150,
            render: (mem) => (
                <div>
                    <Progress 
                        percent={mem} 
                        size="small" 
                        strokeColor={mem > 80 ? '#ff4d4f' : '#1890ff'}
                        trailColor="#333"
                        showInfo={false}
                    />
                    <span className={mem > 80 ? 'text-danger' : 'terminal-text'}>
                        {mem.toFixed(1)}%
                    </span>
                </div>
            ),
            sorter: (a, b) => a.mem - b.mem
        },
        {
            title: 'STATUS',
            dataIndex: 'state',
            key: 'state',
            width: 120,
            render: (state) => (
                <Tag color={state === 'running' ? 'green' : 'red'} className="terminal-text">
                    {state?.toUpperCase()}
                </Tag>
            )
        },
        {
            title: 'ACTIONS',
            key: 'actions',
            width: 150,
            render: (_, record) => (
                <Space>
                    <Tooltip title="View Details">
                        <Button
                            size="small"
                            icon={<InfoCircleOutlined />}
                            onClick={() => {
                                setSelectedProcess(record);
                                setModalVisible(true);
                            }}
                            className="btn-terminal"
                        />
                    </Tooltip>
                    <Tooltip title="Kill Process">
                        <Button
                            size="small"
                            danger
                            icon={<StopOutlined />}
                            onClick={() => handleKillProcess(record.pid)}
                            className="btn-terminal"
                        />
                    </Tooltip>
                </Space>
            )
        }
    ];

    return (
        <div className="terminal-bg p-4">
            {/* Header */}
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <h3 className="terminal-text">
                        <DashboardOutlined className="me-2" />
                        PROCESS MONITOR
                    </h3>
                    <div className="terminal-text text-muted">
                        Real-time system process monitoring
                    </div>
                </div>
                
                <Space>
                    <Input
                        placeholder="Search processes..."
                        prefix={<SearchOutlined />}
                        value={searchText}
                        onChange={(e) => handleSearch(e.target.value)}
                        className="terminal-input"
                        style={{ width: 250 }}
                    />
                    <Tooltip title={autoRefresh ? "Auto-refresh enabled" : "Auto-refresh disabled"}>
                        <Button
                            icon={<ReloadOutlined spin={autoRefresh} />}
                            onClick={() => setAutoRefresh(!autoRefresh)}
                            className={autoRefresh ? 'btn-terminal active' : 'btn-terminal'}
                        >
                            {autoRefresh ? 'AUTO ON' : 'AUTO OFF'}
                        </Button>
                    </Tooltip>
                    <Button
                        icon={<ReloadOutlined />}
                        onClick={fetchProcesses}
                        loading={loading}
                        className="btn-terminal"
                    >
                        REFRESH
                    </Button>
                </Space>
            </div>

            {/* Stats Cards */}
            <div className="row mb-4">
                <div className="col-md-3 mb-3">
                    <Card className="stats-card">
                        <div className="d-flex align-items-center">
                            <div className="me-3">
                                <FireOutlined className="terminal-text" style={{ fontSize: '24px' }} />
                            </div>
                            <div>
                                <div className="terminal-text">TOTAL PROCESSES</div>
                                <div className="display-6 terminal-text">
                                    {processes.length}
                                </div>
                            </div>
                        </div>
                    </Card>
                </div>
                
                <div className="col-md-3 mb-3">
                    <Card className="stats-card">
                        <div className="d-flex align-items-center">
                            <div className="me-3">
                                <DashboardOutlined className="text-info" style={{ fontSize: '24px' }} />
                            </div>
                            <div>
                                <div className="terminal-text">RUNNING</div>
                                <div className="display-6 text-success">
                                    {processes.filter(p => p.state === 'running').length}
                                </div>
                            </div>
                        </div>
                    </Card>
                </div>
                
                <div className="col-md-3 mb-3">
                    <Card className="stats-card">
                        <div className="d-flex align-items-center">
                            <div className="me-3">
                                <ClockCircleOutlined className="text-warning" style={{ fontSize: '24px' }} />
                            </div>
                            <div>
                                <div className="terminal-text">SLEEPING</div>
                                <div className="display-6 text-warning">
                                    {processes.filter(p => p.state === 'sleeping').length}
                                </div>
                            </div>
                        </div>
                    </Card>
                </div>
                
                <div className="col-md-3 mb-3">
                    <Card className="stats-card">
                        <div className="d-flex align-items-center">
                            <div className="me-3">
                                <StopOutlined className="text-danger" style={{ fontSize: '24px' }} />
                            </div>
                            <div>
                                <div className="terminal-text">ZOMBIE</div>
                                <div className="display-6 text-danger">
                                    {processes.filter(p => p.state === 'zombie').length}
                                </div>
                            </div>
                        </div>
                    </Card>
                </div>
            </div>

            {/* Process Table */}
            <div className="terminal-bg-inner">
                <Table
                    columns={columns}
                    dataSource={filteredProcesses}
                    rowKey="pid"
                    loading={loading}
                    pagination={{
                        pageSize: 15,
                        showSizeChanger: true,
                        showQuickJumper: true,
                        className: 'terminal-pagination'
                    }}
                    size="middle"
                    className="terminal-table"
                    rowClassName={(record, index) => 
                        index % 2 === 0 ? 'terminal-row-even' : 'terminal-row-odd'
                    }
                />
            </div>

            {/* Process Details Modal */}
            <Modal
                title={
                    <div className="terminal-text">
                        <InfoCircleOutlined className="me-2" />
                        PROCESS DETAILS
                    </div>
                }
                open={modalVisible}
                onCancel={() => setModalVisible(false)}
                footer={null}
                width={700}
                className="hacker-modal"
            >
                {selectedProcess && (
                    <div className="terminal-bg p-3">
                        <div className="row">
                            <div className="col-md-6">
                                <div className="mb-3">
                                    <label className="text-muted">PID</label>
                                    <div className="terminal-text h4">{selectedProcess.pid}</div>
                                </div>
                                
                                <div className="mb-3">
                                    <label className="text-muted">Process Name</label>
                                    <div className="terminal-text">{selectedProcess.name}</div>
                                </div>
                                
                                <div className="mb-3">
                                    <label className="text-muted">CPU Usage</label>
                                    <div className="d-flex align-items-center">
                                        <Progress 
                                            percent={selectedProcess.cpu} 
                                            strokeColor="#00ff00"
                                            trailColor="#333"
                                            style={{ flex: 1 }}
                                        />
                                        <span className="terminal-text ms-2">
                                            {selectedProcess.cpu.toFixed(1)}%
                                        </span>
                                    </div>
                                </div>
                            </div>
                            
                            <div className="col-md-6">
                                <div className="mb-3">
                                    <label className="text-muted">Memory Usage</label>
                                    <div className="d-flex align-items-center">
                                        <Progress 
                                            percent={selectedProcess.mem} 
                                            strokeColor="#1890ff"
                                            trailColor="#333"
                                            style={{ flex: 1 }}
                                        />
                                        <span className="terminal-text ms-2">
                                            {selectedProcess.mem.toFixed(1)}%
                                        </span>
                                    </div>
                                </div>
                                
                                <div className="mb-3">
                                    <label className="text-muted">Status</label>
                                    <div>
                                        <Tag color={selectedProcess.state === 'running' ? 'green' : 'red'}>
                                            {selectedProcess.state?.toUpperCase()}
                                        </Tag>
                                    </div>
                                </div>
                                
                                <div className="mb-3">
                                    <label className="text-muted">Parent PID</label>
                                    <div className="terminal-text">{selectedProcess.parentPid || 'N/A'}</div>
                                </div>
                            </div>
                        </div>
                        
                        {selectedProcess.command && (
                            <div className="mt-3">
                                <label className="text-muted">Command</label>
                                <pre className="terminal-bg p-2 terminal-text" style={{ fontSize: '12px' }}>
                                    {selectedProcess.command}
                                </pre>
                            </div>
                        )}
                        
                        <div className="mt-4 text-center">
                            <Button
                                danger
                                icon={<StopOutlined />}
                                onClick={() => {
                                    handleKillProcess(selectedProcess.pid);
                                    setModalVisible(false);
                                }}
                                className="btn-terminal"
                            >
                                KILL PROCESS
                            </Button>
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
};

export default ProcessMonitor;