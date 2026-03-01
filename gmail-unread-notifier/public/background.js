// background.js

let monitoringEnabled = true;

// Initialize state on install
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.set({ enabled: true, unreadCount: 0 });
});

// Load initial state
chrome.storage.local.get(['enabled'], (result) => {
  if (result.enabled !== undefined) {
    monitoringEnabled = result.enabled;
  }
});

// Listen for state changes from the popup
chrome.storage.onChanged.addListener((changes, namespace) => {
  if (namespace === 'local' && changes.enabled) {
    monitoringEnabled = changes.enabled.newValue;
    // Update badge appropriately when disabled
    if (!monitoringEnabled) {
      chrome.action.setBadgeText({ text: '' });
    } else {
      // Force an immediate poll to update the badge when re-enabled
      pollForUnreadCount();
    }
  }
});

// Alarm for periodic polling as a fallback mechanism
// (Content script MutationObserver is the primary mechanism)
chrome.alarms.create('checkUnread', { periodInMinutes: 0.5 }); // Check every 30 seconds

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'checkUnread') {
    pollForUnreadCount();
  }
});

function pollForUnreadCount() {
  if (!monitoringEnabled) return;

  // Query for open Gmail tabs
  chrome.tabs.query({ url: "https://mail.google.com/*" }, (tabs) => {
    if (tabs.length === 0) return; // Gmail is not open

    // Ask the first active Gmail tab for the unread count
    chrome.tabs.sendMessage(tabs[0].id, { type: 'REQUEST_UNREAD_COUNT' }, (response) => {
      if (chrome.runtime.lastError) {
        // Content script might not be injected yet
        console.warn("Could not send message to content script:", chrome.runtime.lastError.message);
        return;
      }
      if (response && response.count !== undefined) {
        handleUnreadCountUpdate(response.count);
      }
    });
  });
}

// Listen for active updates from the content script (via MutationObserver)
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'UNREAD_COUNT_UPDATED') {
    handleUnreadCountUpdate(message.count);
  }
});

function handleUnreadCountUpdate(newCount) {
  if (!monitoringEnabled) return;

  chrome.storage.local.get(['unreadCount'], (result) => {
    let oldCount = result.unreadCount || 0;

    // Update Badge
    if (newCount > 0) {
      chrome.action.setBadgeText({ text: newCount.toString() });
      chrome.action.setBadgeBackgroundColor({ color: '#EA4335' }); // Google Red
    } else {
      chrome.action.setBadgeText({ text: '' });
    }

    // Trigger Notification if count increased
    if (newCount > oldCount) {
      chrome.notifications.create({
        type: 'basic',
        iconUrl: 'icons/icon128.png', // We need to provide dummy icons or default extension icons
        title: 'New Email Received',
        message: `You now have ${newCount} unread emails in Gmail.`,
        priority: 1
      });
    }

    // Save the new count
    chrome.storage.local.set({ unreadCount: newCount });
  });
}
