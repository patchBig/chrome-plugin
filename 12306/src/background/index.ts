import { Message, MessageType, MessageResponse } from '../types/message';
import { STORAGE_KEYS } from '../utils/constants';

chrome.runtime.onMessage.addListener(
  (
    message: Message,
    _sender: chrome.runtime.MessageSender,
    sendResponse: (response: MessageResponse) => void
  ): boolean => {
    const processMessage = async () => {
      try {
        const { type, data } = message;

        switch (type) {
          case MessageType.SAVE_CONFIG:
            await chrome.storage.local.set({ [STORAGE_KEYS.TICKET_CONFIG]: data });
            sendResponse({ success: true });
            break;

          case MessageType.LOAD_CONFIG:
            const result = await chrome.storage.local.get([STORAGE_KEYS.TICKET_CONFIG]);
            sendResponse({
              success: true,
              data: result[STORAGE_KEYS.TICKET_CONFIG] || null,
            });
            break;

          default:
            sendResponse({
              success: false,
              error: 'Unknown message type',
            });
        }
      } catch (error) {
        sendResponse({
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    };

    processMessage();
    return true; // Keep the message channel open for async response
  }
);

console.log('12306 抢票助手 Background service worker loaded');

