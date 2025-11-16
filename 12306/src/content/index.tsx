import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { injectTicketCheckboxes, observeTicketChanges } from './injectTicketCheckboxes';
import { initAutoBooking } from '../utils/autoBooking';

// Create a container div for our React app
const container = document.createElement('div');
container.id = '12306-ticket-helper-extension-root';

// Create shadow DOM for style isolation
const shadowRoot = container.attachShadow({ mode: 'open' });

// Create a div inside shadow root to mount React
const reactRoot = document.createElement('div');
reactRoot.id = 'react-root';
shadowRoot.appendChild(reactRoot);

// Append container to body
document.body.appendChild(container);

// Mount React app
const root = ReactDOM.createRoot(reactRoot);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// 注入车次选择的checkbox
injectTicketCheckboxes();

// 观察DOM变化，以便动态添加的车次信息也能添加checkbox
observeTicketChanges();

// 初始化自动订票功能
initAutoBooking();

console.log('12306 抢票助手 Extension loaded');

