import { TicketConfig } from '../types/config';
import { SELECTORS, LOG_PREFIX } from './constants';

let monitorTimer: number | null = null;
let isMonitoring = false;
let onStatusUpdate: ((log: string) => void) | null = null;

export function setStatusUpdateCallback(callback: (log: string) => void) {
  onStatusUpdate = callback;
}

function log(message: string) {
  const logMessage = `${LOG_PREFIX} ${message}`;
  console.log(logMessage);
  if (onStatusUpdate) {
    onStatusUpdate(logMessage);
  }
}

// 点击查询按钮
export function clickQueryButton(): boolean {
  const queryBtn = document.getElementById('query_ticket') as HTMLButtonElement;
  if (queryBtn && !queryBtn.disabled) {
    queryBtn.click();
    log('自动点击查询');
    return true;
  }
  return false;
}

// 检查起售时间
function checkSellTime(row: HTMLElement, config: TicketConfig): void {
  const noBookBtn = row.querySelector(SELECTORS.NO_BOOK_BUTTON);
  if (!noBookBtn) return;

  const text = noBookBtn.textContent || '';
  const match = text.match(/(\d+)/);
  if (!match) return;

  const sellTime = parseInt(match[0], 10);
  log(`检测到起售时间: ${sellTime}点`);

  const now = new Date();
  const sellDate = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    sellTime,
    0,
    0
  );

  const diff = sellDate.getTime() - now.getTime() - 10000; // 提前10秒

  if (diff > 0) {
    log(`距离起售还有 ${Math.floor(diff / 1000)} 秒，将在起售前10秒自动开始抢票`);
    setTimeout(() => {
      log('起售时间到，开始抢票！');
      startTicketMonitor(config);
    }, diff);
  } else {
    log('已过起售时间，继续监控');
  }
}

// 检查并预订
export function checkAndBook(config: TicketConfig): boolean {
  const table = document.querySelector(SELECTORS.TICKET_TABLE);
  if (!table) {
    log('未找到车次列表');
    return false;
  }

  const rows = Array.from(table.querySelectorAll('tr')).reverse();
  
  for (const row of rows) {
    // 获取车次名称
    const trainNameElement = row.querySelector(SELECTORS.TRAIN_NUMBER);
    if (!trainNameElement) continue;

    const trainName = trainNameElement.textContent?.trim() || '';
    
    // 如果配置了期望车次，检查是否匹配
    if (config.preferredTrains.length > 0 && !config.preferredTrains.includes(trainName)) {
      continue;
    }

    // 检查席别
    const seatCells = Array.from(row.querySelectorAll('td'));
    
    // 遍历用户选择的席别
    for (const seatOption of config.preferredSeats) {
      // 根据索引获取对应的席别单元格
      const seatCell = seatCells[seatOption.index];
      log(`检查席别: ${seatOption.text}；索引: ${seatOption.index}`);
      if (!seatCell) continue;

      const seatText = seatCell.innerText?.trim() || '';

      log(`席别文本: ${seatText}；id: ${seatCell.id}`);
      // 判断是否为"有"或者数字大于0
      let hasTicket = false;
      if (seatText === '有') {
        hasTicket = true;
      } else {
        const ticketNum = parseInt(seatText, 10);
        if (!isNaN(ticketNum) && ticketNum > 0) {
          hasTicket = true;
        }
      }

      if (hasTicket) {
        log(`发现符合条件的车次: ${trainName}, 席别: ${seatOption.text} (${seatText})`);
        
        // 检查是否有预订按钮
        const orderBtn = row.querySelector(SELECTORS.BOOK_BUTTON) as HTMLButtonElement;
        
        if (!orderBtn) {
          log('没有预订按钮，检查起售时间');
          checkSellTime(row, config);
          break;
        } else if (orderBtn && !orderBtn.disabled) {
          orderBtn.click();
          log(`✓ 成功点击预订: ${trainName} 的 ${seatOption.text}`);
          return true; // 成功预订，返回 true
        } else {
          log(`预订按钮不可用: ${trainName}`);
        }
      }
    }
  }

  return false; // 未找到可预订的票
}

// 主监控循环
function monitorLoop(config: TicketConfig): void {
  if (!isMonitoring) return;

  const booked = checkAndBook(config);
  
  if (booked) {
    log('已成功预订，停止监控');
    stopTicketMonitor();
    return;
  }

  // 继续监控
  clickQueryButton();
  
  monitorTimer = window.setTimeout(() => {
    monitorLoop(config);
  }, config.interval);
}

// 启动抢票监控
export function startTicketMonitor(config: TicketConfig): void {
  if (isMonitoring) {
    log('监控已在运行中');
    return;
  }

  log('开始监控抢票...');
  const seatNames = config.preferredSeats.map(s => s.text).join(', ');
  log(`配置: 车次=${config.preferredTrains.join(', ') || '全部'}, 席别=${seatNames}`);
  
  isMonitoring = true;
  monitorLoop(config);
}

// 停止抢票监控
export function stopTicketMonitor(): void {
  if (!isMonitoring) {
    log('监控未运行');
    return;
  }

  log('停止监控');
  isMonitoring = false;
  
  if (monitorTimer !== null) {
    clearTimeout(monitorTimer);
    monitorTimer = null;
  }
}

// 获取监控状态
export function isMonitorRunning(): boolean {
  return isMonitoring;
}

