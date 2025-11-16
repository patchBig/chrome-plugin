import React, { useState, useEffect } from 'react';
import { TicketConfig, DEFAULT_CONFIG, SeatOption, Passenger } from '../types/config';
import { STORAGE_KEYS } from '../utils/constants';
import {
  startTicketMonitor,
  stopTicketMonitor,
  isMonitorRunning,
  setStatusUpdateCallback,
} from '../utils/ticketChecker';

interface SidebarProps {
  onClose: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ onClose }) => {
  const [config, setConfig] = useState<TicketConfig>(DEFAULT_CONFIG);
  const [trainInput, setTrainInput] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [configSaved, setConfigSaved] = useState(false);
  const [availableSeats, setAvailableSeats] = useState<SeatOption[]>([]);
  const [availablePassengers, setAvailablePassengers] = useState<Passenger[]>([]);
  const [loadingPassengers, setLoadingPassengers] = useState(false);

  // 获取乘车人信息
  const fetchPassengers = async () => {
    setLoadingPassengers(true);
    try {
      const response = await fetch('https://kyfw.12306.cn/otn/confirmPassenger/getPassengerDTOs', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      });
      const data = await response.json();
      
      if (data.status && data.data.normal_passengers) {
        const passengers: Passenger[] = data.data.normal_passengers.map((p: any) => ({
          passenger_name: p.passenger_name,
          passenger_uuid: p.passenger_uuid,
        }));
        setAvailablePassengers(passengers);
      } else {
        console.log('未登录或无乘车人信息');
      }
    } catch (error) {
      console.error('获取乘车人信息失败:', error);
    } finally {
      setLoadingPassengers(false);
    }
  };

  // 从页面获取席别选项
  useEffect(() => {
    // 从页面中的元素中获取席别
    const extractSeats = () => {
      const thElements = document.querySelectorAll('#float th');
      const seats: SeatOption[] = Array.from(thElements)
        .filter((_item, index) => index > 3 && index < 14)
        .map((item, idx) => ({
          index: idx,
          text: item.textContent?.trim() || ''
        }))
        .filter(seat => seat.text); // 过滤掉空文本
      
      if (seats.length > 0) {
        setAvailableSeats(seats);
      }
    };

    // 立即尝试提取
    extractSeats();

    // 如果页面还没加载完成，等待一段时间后再次尝试
    const timer = setTimeout(extractSeats, 1000);

    // 监听DOM变化
    const observer = new MutationObserver(() => {
      if (availableSeats.length === 0) {
        extractSeats();
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });

    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, [availableSeats.length]);

  // 获取乘车人信息
  useEffect(() => {
    fetchPassengers();
  }, []);

  // 加载配置
  useEffect(() => {
    chrome.storage.local.get([STORAGE_KEYS.TICKET_CONFIG], (result) => {
      if (result[STORAGE_KEYS.TICKET_CONFIG]) {
        setConfig(result[STORAGE_KEYS.TICKET_CONFIG]);
      }
    });

    // 设置日志回调
    setStatusUpdateCallback((log: string) => {
      setLogs((prev) => [...prev, `${new Date().toLocaleTimeString()} ${log}`]);
    });

    // 检查是否正在运行
    setIsRunning(isMonitorRunning());

    // 监听 storage 变化，当 checkbox 更新配置时同步到 sidebar
    const storageListener = (
      changes: { [key: string]: chrome.storage.StorageChange },
      areaName: string
    ) => {
      if (areaName === 'local' && changes[STORAGE_KEYS.TICKET_CONFIG]) {
        const newConfig = changes[STORAGE_KEYS.TICKET_CONFIG].newValue;
        if (newConfig) {
          setConfig(newConfig);
        }
      }
    };

    chrome.storage.onChanged.addListener(storageListener);

    return () => {
      chrome.storage.onChanged.removeListener(storageListener);
    };
  }, []);

  // 监听 Esc 键关闭侧边栏
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  const handleSaveConfig = () => {
    chrome.storage.local.set({ [STORAGE_KEYS.TICKET_CONFIG]: config }, () => {
      setConfigSaved(true);
      setTimeout(() => setConfigSaved(false), 2000);
    });
  };

  const handleAddTrain = () => {
    const train = trainInput.trim().toUpperCase();
    if (train && !config.preferredTrains.includes(train)) {
      setConfig({
        ...config,
        preferredTrains: [...config.preferredTrains, train],
      });
      setTrainInput('');
    }
  };

  const handleRemoveTrain = (train: string) => {
    setConfig({
      ...config,
      preferredTrains: config.preferredTrains.filter((t) => t !== train),
    });
  };

  const handleToggleSeat = (seatOption: SeatOption) => {
    const isSelected = config.preferredSeats.some(
      s => s.index === seatOption.index && s.text === seatOption.text
    );
    
    const newSeats = isSelected
      ? config.preferredSeats.filter(s => !(s.index === seatOption.index && s.text === seatOption.text))
      : [...config.preferredSeats, seatOption];
    
    setConfig({ ...config, preferredSeats: newSeats });
  };

  const handleTogglePassenger = (passenger: Passenger) => {
    const isSelected = config.selectedPassengers.some(
      p => p.passenger_uuid === passenger.passenger_uuid
    );
    
    const newPassengers = isSelected
      ? config.selectedPassengers.filter(p => p.passenger_uuid !== passenger.passenger_uuid)
      : [...config.selectedPassengers, passenger];
    
    setConfig({ ...config, selectedPassengers: newPassengers });
  };

  const handleStart = () => {
    if (config.preferredSeats.length === 0) {
      alert('请至少选择一个期望席别');
      return;
    }

    handleSaveConfig();
    setLogs([]);
    startTicketMonitor(config);
    setIsRunning(true);
  };

  const handleStop = () => {
    stopTicketMonitor();
    setIsRunning(false);
  };

  const handleClearLogs = () => {
    setLogs([]);
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h2 style={styles.title}>12306 抢票助手</h2>
        <button style={styles.closeButton} onClick={onClose}>
          ✕
        </button>
      </div>

      <div style={styles.content}>
        {/* 列车选择 */}
        <div style={styles.section}>
          <label style={styles.label}>期望车次（可选，留空表示全部）:</label>
          <div style={styles.trainInputGroup}>
            <input
              type="text"
              value={trainInput}
              onChange={(e) => setTrainInput(e.target.value.toUpperCase())}
              onKeyPress={(e) => e.key === 'Enter' && handleAddTrain()}
              placeholder="输入车次号，如 Z22"
              disabled={isRunning}
              style={styles.input}
            />
            <button
              onClick={handleAddTrain}
              disabled={isRunning || !trainInput.trim()}
              style={{
                ...styles.addButton,
                ...(isRunning || !trainInput.trim() ? styles.buttonDisabled : {}),
              }}
            >
              添加
            </button>
          </div>
          {config.preferredTrains.length > 0 && (
            <div style={styles.trainTags}>
              {config.preferredTrains.map((train) => (
                <div key={train} style={styles.trainTag}>
                  <span>{train}</span>
                  <button
                    onClick={() => handleRemoveTrain(train)}
                    disabled={isRunning}
                    style={styles.trainTagRemove}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 期望席别 */}
        <div style={styles.section}>
          <label style={styles.label}>期望席别（至少选一个）:</label>
          {availableSeats.length === 0 ? (
            <div style={styles.loadingText}>正在从页面加载席别选项...</div>
          ) : (
            <div style={styles.seatGrid}>
              {availableSeats.map((seatOption) => (
                <label key={`${seatOption.index}-${seatOption.text}`} style={styles.checkboxLabel}>
                  <input
                    type="checkbox"
                    checked={config.preferredSeats.some(
                      s => s.index === seatOption.index && s.text === seatOption.text
                    )}
                    onChange={() => handleToggleSeat(seatOption)}
                    disabled={isRunning}
                    style={styles.checkbox}
                  />
                  <span>{seatOption.text}</span>
                </label>
              ))}
            </div>
          )}
        </div>

        {/* 乘车人选择 */}
        <div style={styles.section}>
          <div style={styles.logHeader}>
            <label style={styles.label}>乘车人（可多选）:</label>
            <button 
              onClick={fetchPassengers} 
              disabled={loadingPassengers}
              style={styles.clearLogButton}
            >
              {loadingPassengers ? '加载中...' : '刷新'}
            </button>
          </div>
          {availablePassengers.length === 0 ? (
            <div style={styles.loadingText}>
              {loadingPassengers ? '正在加载乘车人信息...' : '暂无乘车人信息，请先登录12306'}
            </div>
          ) : (
            <div style={styles.seatGrid}>
              {availablePassengers.map((passenger) => (
                <label key={passenger.passenger_uuid} style={styles.checkboxLabel}>
                  <input
                    type="checkbox"
                    checked={config.selectedPassengers.some(
                      p => p.passenger_uuid === passenger.passenger_uuid
                    )}
                    onChange={() => handleTogglePassenger(passenger)}
                    disabled={isRunning}
                    style={styles.checkbox}
                  />
                  <span>{passenger.passenger_name}</span>
                </label>
              ))}
            </div>
          )}
        </div>

        {/* 查询间隔 */}
        <div style={styles.section}>
          <label style={styles.label}>查询间隔（毫秒）:</label>
          <input
            type="number"
            value={config.interval}
            onChange={(e) =>
              setConfig({ ...config, interval: parseInt(e.target.value) || 100 })
            }
            min="50"
            max="5000"
            disabled={isRunning}
            style={styles.input}
          />
        </div>

        {/* 控制按钮 */}
        <div style={styles.buttonGroup}>
          {!isRunning ? (
            <button onClick={handleStart} style={styles.startButton}>
              开始抢票
            </button>
          ) : (
            <button onClick={handleStop} style={styles.stopButton}>
              停止抢票
            </button>
          )}
          <button
            onClick={handleSaveConfig}
            disabled={isRunning}
            style={{
              ...styles.saveButton,
              ...(isRunning ? styles.buttonDisabled : {}),
            }}
          >
            {configSaved ? '✓ 已保存' : '保存配置'}
          </button>
        </div>

        {/* 状态日志 */}
        <div style={styles.section}>
          <div style={styles.logHeader}>
            <label style={styles.label}>运行日志:</label>
            <button onClick={handleClearLogs} style={styles.clearLogButton}>
              清空
            </button>
          </div>
          <div style={styles.logContainer}>
            {logs.length === 0 ? (
              <div style={styles.logEmpty}>暂无日志</div>
            ) : (
              logs.map((log, index) => (
                <div key={index} style={styles.logItem}>
                  {log}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  container: {
    position: 'fixed',
    right: 0,
    top: 0,
    height: '100vh',
    width: '420px',
    backgroundColor: '#ffffff',
    boxShadow: '-2px 0 8px rgba(0, 0, 0, 0.15)',
    zIndex: 999999,
    display: 'flex',
    flexDirection: 'column',
    fontFamily:
      '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '20px',
    borderBottom: '1px solid #e0e0e0',
    backgroundColor: '#1890ff',
    color: '#ffffff',
  },
  title: {
    margin: 0,
    fontSize: '18px',
    fontWeight: 600,
  },
  closeButton: {
    background: 'transparent',
    border: 'none',
    fontSize: '24px',
    cursor: 'pointer',
    color: '#ffffff',
    padding: '0',
    width: '30px',
    height: '30px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: '4px',
  },
  content: {
    padding: '20px',
    flex: 1,
    overflowY: 'auto',
  },
  section: {
    marginBottom: '24px',
  },
  label: {
    display: 'block',
    marginBottom: '8px',
    fontSize: '14px',
    fontWeight: 500,
    color: '#333',
  },
  input: {
    width: '100%',
    padding: '10px',
    fontSize: '14px',
    border: '1px solid #ddd',
    borderRadius: '4px',
    boxSizing: 'border-box',
    outline: 'none',
  },
  trainInputGroup: {
    display: 'flex',
    gap: '8px',
  },
  addButton: {
    padding: '10px 20px',
    fontSize: '14px',
    backgroundColor: '#1890ff',
    color: '#ffffff',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  },
  trainTags: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px',
    marginTop: '12px',
  },
  trainTag: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '6px 12px',
    backgroundColor: '#e6f7ff',
    border: '1px solid #91d5ff',
    borderRadius: '4px',
    fontSize: '14px',
    color: '#1890ff',
  },
  trainTagRemove: {
    background: 'transparent',
    border: 'none',
    fontSize: '18px',
    cursor: 'pointer',
    color: '#1890ff',
    padding: '0',
    lineHeight: '1',
  },
  seatGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '8px',
  },
  checkboxLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '14px',
    cursor: 'pointer',
    padding: '6px',
    borderRadius: '4px',
    transition: 'background-color 0.2s',
  },
  checkbox: {
    cursor: 'pointer',
    width: '16px',
    height: '16px',
  },
  buttonGroup: {
    display: 'flex',
    gap: '10px',
    marginBottom: '24px',
  },
  startButton: {
    flex: 1,
    padding: '14px',
    fontSize: '16px',
    fontWeight: 600,
    backgroundColor: '#52c41a',
    color: '#ffffff',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    transition: 'background-color 0.2s',
  },
  stopButton: {
    flex: 1,
    padding: '14px',
    fontSize: '16px',
    fontWeight: 600,
    backgroundColor: '#ff4d4f',
    color: '#ffffff',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    transition: 'background-color 0.2s',
  },
  saveButton: {
    flex: 1,
    padding: '14px',
    fontSize: '16px',
    fontWeight: 600,
    backgroundColor: '#1890ff',
    color: '#ffffff',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    transition: 'background-color 0.2s',
  },
  buttonDisabled: {
    backgroundColor: '#d9d9d9',
    cursor: 'not-allowed',
  },
  logHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '8px',
  },
  clearLogButton: {
    padding: '4px 12px',
    fontSize: '12px',
    backgroundColor: '#f5f5f5',
    color: '#666',
    border: '1px solid #d9d9d9',
    borderRadius: '4px',
    cursor: 'pointer',
  },
  logContainer: {
    backgroundColor: '#f5f5f5',
    border: '1px solid #d9d9d9',
    borderRadius: '4px',
    padding: '12px',
    maxHeight: '300px',
    overflowY: 'auto',
    fontSize: '12px',
    fontFamily: 'monospace',
  },
  logEmpty: {
    color: '#999',
    textAlign: 'center',
    padding: '20px',
  },
  logItem: {
    padding: '4px 0',
    borderBottom: '1px solid #e8e8e8',
    color: '#333',
    wordBreak: 'break-all',
  },
  loadingText: {
    color: '#999',
    fontSize: '14px',
    padding: '12px',
    textAlign: 'center',
    backgroundColor: '#f5f5f5',
    borderRadius: '4px',
  },
};

export default Sidebar;

