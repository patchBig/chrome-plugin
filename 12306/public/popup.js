// Check current tab and show appropriate message
async function checkCurrentTab() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    const loading = document.getElementById('loading');
    const wrongDomain = document.getElementById('wrong-domain');
    const correctDomain = document.getElementById('correct-domain');
    
    // Check if we have tab URL
    if (!tab || !tab.url) {
      loading.style.display = 'none';
      wrongDomain.style.display = 'block';
      return;
    }
    
    // Check if it's the target domain
    let isTargetDomain = false;
    try {
      const url = new URL(tab.url);
      // Check if hostname is kyfw.12306.cn
      isTargetDomain = url.hostname === 'kyfw.12306.cn';
    } catch (e) {
      // Invalid URL, isTargetDomain remains false
    }
    
    if (isTargetDomain) {
      // Directly toggle sidebar without showing popup message
      if (tab.id) {
        try {
          await chrome.tabs.sendMessage(tab.id, { action: 'toggleSidebar' });
          // Close popup immediately
          window.close();
        } catch (error) {
          console.log('Content script not ready, trying to inject...', error);
          // Try to inject content script
          try {
            await chrome.scripting.executeScript({
              target: { tabId: tab.id },
              files: ['content.js']
            });
            // Wait and try again
            setTimeout(async () => {
              try {
                await chrome.tabs.sendMessage(tab.id, { action: 'toggleSidebar' });
                window.close();
              } catch (retryError) {
                console.error('Still failed after injection:', retryError);
                // Show error message if injection fails
                loading.style.display = 'none';
                correctDomain.style.display = 'block';
              }
            }, 100);
          } catch (injectError) {
            console.error('Failed to inject content script:', injectError);
            // Show error message if injection fails
            loading.style.display = 'none';
            correctDomain.style.display = 'block';
          }
        }
      }
    } else {
      // Wrong domain - show warning
      loading.style.display = 'none';
      wrongDomain.style.display = 'block';
    }
  } catch (error) {
    console.error('Error checking tab:', error);
    const loading = document.getElementById('loading');
    const wrongDomain = document.getElementById('wrong-domain');
    loading.style.display = 'none';
    wrongDomain.style.display = 'block';
  }
}

// Add click handler for target domain link
function setupDomainLinkClick() {
  const domainLink = document.getElementById('target-domain-link');
  if (domainLink) {
    domainLink.addEventListener('click', () => {
      chrome.tabs.create({ url: 'https://kyfw.12306.cn/' });
      window.close();
    });
  }
}

// Run check when popup opens
document.addEventListener('DOMContentLoaded', () => {
  checkCurrentTab();
  setupDomainLinkClick();
});

