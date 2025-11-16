import { TicketConfig } from '../types/config';
import { STORAGE_KEYS } from './constants';

// 自动选择乘车人并提交订单
export function autoSelectPassengersAndSubmit(config: TicketConfig) {
  console.log('[12306抢票] 进入确认页面，开始自动选择乘车人');

  // 检查是否有选中的乘车人
  if (!config.selectedPassengers || config.selectedPassengers.length === 0) {
    console.log('[12306抢票] 未配置乘车人，跳过自动提交');
    return;
  }

  // 等待页面加载完成
  const checkAndSelect = () => {
    // 查找所有乘车人的checkbox
    const passengerCheckboxes = document.querySelectorAll('#normal_passenger_id input[type="checkbox"]');
    
    if (passengerCheckboxes.length === 0) {
      console.log('[12306抢票] 未找到乘车人选择框，等待页面加载...');
      setTimeout(checkAndSelect, 500);
      return;
    }

    console.log(`[12306抢票] 找到 ${passengerCheckboxes.length} 个乘车人选择框`);

    // 遍历所有checkbox，选中配置中的乘车人
    let selectedCount = 0;
    passengerCheckboxes.forEach((checkbox) => {
      const input = checkbox as HTMLInputElement;
      const label = input.nextElementSibling;
      
      if (label) {
        const passengerName = label.textContent?.trim() || '';
        
        // 检查是否在配置的乘车人列表中
        const shouldSelect = config.selectedPassengers.some(
          p => p.passenger_name === passengerName
        );

        if (shouldSelect && !input.checked) {
          input.click();
          selectedCount++;
          console.log(`[12306抢票] 已选中乘车人: ${passengerName}`);
        }
      }
    });

    if (selectedCount > 0) {
      console.log(`[12306抢票] 共选中 ${selectedCount} 个乘车人，准备提交订单`);
      
      // 点击提交订单按钮
      setTimeout(() => {
        const submitBtn = document.getElementById('submitOrder_id') as HTMLButtonElement;
        if (submitBtn && !submitBtn.disabled) {
          submitBtn.click();
          console.log('[12306抢票] 已点击提交订单按钮');
          
          // 等待确认按钮出现
          waitForConfirmButton();
        } else {
          console.log('[12306抢票] 提交订单按钮不可用');
        }
      }, 500);
    } else {
      console.log('[12306抢票] 未找到匹配的乘车人');
    }
  };

  // 等待确认按钮出现并点击
  const waitForConfirmButton = () => {
    const checkConfirmBtn = () => {
      const checkTicketInfo = document.getElementById('qr_submit_id');
      
      if (!checkTicketInfo) {
        console.log('[12306抢票] 等待确认信息出现...');
        setTimeout(checkConfirmBtn, 300);
        return;
      }

      console.log('[12306抢票] 确认信息已出现');
      
      // 等待一小段时间确保页面渲染完成
      setTimeout(() => {
        const confirmBtn = document.getElementById('qr_submit_id') as HTMLButtonElement;
        if (confirmBtn && !confirmBtn.disabled) {
          confirmBtn.click();
          console.log('[12306抢票] ✓ 已点击最终确认按钮，订单提交完成！');
        } else {
          console.log('[12306抢票] 最终确认按钮不可用');
        }
      }, 300);
    };

    checkConfirmBtn();
  };

  // 开始执行
  checkAndSelect();
}

// 监听页面URL变化，自动执行订单确认
export function initAutoBooking() {
  // 检查当前URL是否是确认页面
  const checkConfirmationPage = () => {
    const currentUrl = window.location.href;
    
    if (currentUrl.includes('kyfw.12306.cn/otn/confirmPassenger/initDc')) {
      console.log('[12306抢票] 检测到确认页面，准备自动选择乘车人');
      
      // 读取配置
      chrome.storage.local.get([STORAGE_KEYS.TICKET_CONFIG], (result) => {
        if (result[STORAGE_KEYS.TICKET_CONFIG]) {
          const config: TicketConfig = result[STORAGE_KEYS.TICKET_CONFIG];
          
          // 延迟执行，确保页面已加载
          setTimeout(() => {
            autoSelectPassengersAndSubmit(config);
          }, 1000);
        }
      });
    }
  };

  // 检查当前 url 是否为预定页
  const checkPrefillOrderPage = () => {
    const currentUrl = window.location.href;
    if (currentUrl.includes('kyfw.12306.cn/otn/view/prefill_order')) {
      console.log('[12306抢票] 检测到预定页面');
      setTimeout(() => {
        const style = document.createElement('style');
        style.textContent = '.buy-ticket-button { display: block !important; }';
        document.head.appendChild(style);
      }, 1000);
    }
  };

  // 页面加载时检查
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      checkConfirmationPage();
      checkPrefillOrderPage();
    });
  } else {
    checkConfirmationPage();
    checkPrefillOrderPage();
  }

  // 监听URL变化（使用MutationObserver监听body变化来检测SPA路由变化）
  let lastUrl = window.location.href;
  const observer = new MutationObserver(() => {
    const currentUrl = window.location.href;
    if (currentUrl !== lastUrl) {
      lastUrl = currentUrl;
      checkConfirmationPage();
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true
  });
}

