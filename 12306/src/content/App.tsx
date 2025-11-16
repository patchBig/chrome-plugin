import React, { useState, useEffect } from 'react';
import Sidebar from './Sidebar';

const App: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    // Listen for messages from background or popup to toggle sidebar
    const messageListener = (
      message: { action: string },
      _sender: chrome.runtime.MessageSender,
      _sendResponse: (response?: unknown) => void
    ) => {
      if (message.action === 'toggleSidebar') {
        setIsOpen((prev) => !prev);
      }
    };

    chrome.runtime.onMessage.addListener(messageListener);

    return () => {
      chrome.runtime.onMessage.removeListener(messageListener);
    };
  }, []);

  const handleClose = () => {
    setIsOpen(false);
  };

  if (!isOpen) {
    return null;
  }

  return <Sidebar onClose={handleClose} />;
};

export default App;

