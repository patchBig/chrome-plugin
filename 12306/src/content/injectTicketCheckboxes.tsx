import React, { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { STORAGE_KEYS } from '../utils/constants';
import { TicketConfig } from '../types/config';

// 创建一个函数来在页面上注入checkbox
export function injectTicketCheckboxes() {
  // 查找所有车次信息的元素
  const trainElements = document.querySelectorAll(SELECTORS.TRAIN_NUMBER);

  trainElements.forEach((element) => {
    // 检查是否已经添加了checkbox
    const existingCheckbox = element.parentElement?.querySelector('.ticket-checkbox-container');
    if (existingCheckbox) {
      return; // 已经有checkbox，跳过
    }

    // 创建checkbox容器
    const checkboxContainer = document.createElement('span');
    checkboxContainer.className = 'ticket-checkbox-container';
    // 添加样式
    checkboxContainer.style.position = 'absolute';
    checkboxContainer.style.left = '-50px';
    checkboxContainer.style.top = '50%';
    checkboxContainer.style.transform = 'translateY(-50%)';

    // 创建React根节点
    const root = createRoot(checkboxContainer);

    // 获取车次号 - 从 ticket-info 下的 a 标签获取
    const ticketInfoElement = element.closest('.ticket-info');
    const trainNumberLink = ticketInfoElement?.querySelector('a');
    const trainNumber = trainNumberLink?.innerText?.trim() || '';

    // 渲染checkbox组件
    root.render(<TrainCheckbox trainNumber={trainNumber} ticketInfoElement={ticketInfoElement} />);

    // 将checkbox添加到车次元素的父元素中（需要父元素有相对定位）
    const parentElement = element.parentElement;
    if (parentElement) {
      // 确保父元素有相对定位
      if (window.getComputedStyle(parentElement).position === 'static') {
        parentElement.style.position = 'relative';
      }
      parentElement.appendChild(checkboxContainer);
    }
  });
}

// 车次checkbox组件
const TrainCheckbox: React.FC<{ trainNumber: string; ticketInfoElement: Element | null }> = ({ 
  trainNumber, 
  ticketInfoElement 
}) => {
  const [isChecked, setIsChecked] = useState(false);

  // 初始化时检查当前车次是否已在配置中
  useEffect(() => {
    chrome.storage.local.get([STORAGE_KEYS.TICKET_CONFIG], (result) => {
      if (result[STORAGE_KEYS.TICKET_CONFIG]) {
        const config: TicketConfig = result[STORAGE_KEYS.TICKET_CONFIG];
        setIsChecked(config.preferredTrains.includes(trainNumber));
      }
    });
  }, [trainNumber]);

  const handleCheckboxClick = () => {
    const newCheckedState = !isChecked;
    setIsChecked(newCheckedState);

    // 从 ticket-info 下的 a 标签获取车次号文本
    const trainNumberLink = ticketInfoElement?.querySelector('a');
    const trainText = trainNumberLink?.innerText?.trim() || trainNumber;

    // 读取当前配置
    chrome.storage.local.get([STORAGE_KEYS.TICKET_CONFIG], (result) => {
      let config: TicketConfig = result[STORAGE_KEYS.TICKET_CONFIG] || {
        preferredTrains: [],
        preferredSeats: [],
        selectedPassengers: [],
        interval: 100
      };

      if (newCheckedState) {
        // 选中：添加到 preferredTrains
        if (!config.preferredTrains.includes(trainText)) {
          config.preferredTrains = [...config.preferredTrains, trainText];
        }
      } else {
        // 取消选中：从 preferredTrains 移除
        config.preferredTrains = config.preferredTrains.filter(t => t !== trainText);
      }

      // 保存更新后的配置
      chrome.storage.local.set({ [STORAGE_KEYS.TICKET_CONFIG]: config }, () => {
        console.log(`车次 ${trainText} ${newCheckedState ? '已添加到' : '已从'}期望车次列表${newCheckedState ? '' : '移除'}`);
      });
    });
  };

  return (
    <label style={{ display: 'inline-flex', alignItems: 'center', fontSize: '12px', cursor: 'pointer' }}>
      <input
        type="checkbox"
        checked={isChecked}
        onChange={handleCheckboxClick}
        style={{ marginRight: '4px', cursor: 'pointer' }}
      />
      <span style={{ whiteSpace: 'nowrap' }}>选中</span>
    </label>
  );
};

// 选择器常量
const SELECTORS = {
  TRAIN_NUMBER: '.number',  // 车次号元素选择器
};

// 观察DOM变化，以便动态添加的车次信息也能添加checkbox
export function observeTicketChanges() {
  const observer = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      // 检查是否有新的车次元素被添加
      if (mutation.type === 'childList') {
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType === Node.ELEMENT_NODE) {
            const element = node as Element;

            // 检查新添加的节点或其子节点是否包含车次信息
            if (element.querySelector && element.querySelector(SELECTORS.TRAIN_NUMBER)) {
              setTimeout(() => injectTicketCheckboxes(), 100); // 延迟执行确保DOM已更新
            }

            // 检查新节点本身是否是车次元素
            if (element.classList && element.classList.contains('number')) {
              setTimeout(() => injectTicketCheckboxes(), 100);
            }
          }
        });
      }
    });
  });

  // 开始观察整个body的变化
  observer.observe(document.body, {
    childList: true,
    subtree: true
  });

  return observer;
}