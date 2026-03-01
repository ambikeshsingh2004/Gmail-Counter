// content.js

let lastReportedCount = -1;

function parseUnreadCount(title) {
  // Gmail's title includes (X) when there are unread emails in the current view/inbox
  const match = title.match(/\((\d+)\)/);
  if (match && match[1]) {
    return parseInt(match[1], 10);
  }
  // Check for localized versions or specific strings if necessary,
  // but () is standard across most Gmail localizations when unread messages exist in Inbox
  return 0;
}

function checkAndUpdateCount() {
  const title = document.title;
  const currentCount = parseUnreadCount(title);

  if (currentCount !== lastReportedCount) {
    lastReportedCount = currentCount;
    // Send update to background script
    chrome.runtime.sendMessage({
      type: 'UNREAD_COUNT_UPDATED',
      count: currentCount
    });
  }
}

// Initial check when the script loads
checkAndUpdateCount();

// Setup MutationObserver to watch the <title> tag
// Gmail is an SPA, so the page doesn't reload; the title changes dynamically.
const titleNode = document.querySelector('title');

if (titleNode) {
  const observer = new MutationObserver((mutations) => {
    // Only check if text content actually changed
    mutations.forEach((mutation) => {
      if (mutation.type === 'childList') {
        checkAndUpdateCount();
      }
    });
  });

  observer.observe(titleNode, {
    childList: true, // Watch for changes to the text node inside <title>
    subtree: true,
    characterData: true
  });
} else {
  console.warn("Gmail Unread Notifier: Could not find <title> element to observe.");
}

// Listen for direct queries from the background script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'REQUEST_UNREAD_COUNT') {
    const title = document.title;
    const currentCount = parseUnreadCount(title);
    sendResponse({ count: currentCount });
    return true; // Indicate we will respond (though we do it synchronously here, good practice)
  }
});
