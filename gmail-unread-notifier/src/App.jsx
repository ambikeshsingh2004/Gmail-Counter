import { useState, useEffect } from 'react';
import './App.css';

function App() {
  const [unreadCount, setUnreadCount] = useState(0);
  const [enabled, setEnabled] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Determine if we are running as a Chrome Extension
    const isExtension = typeof chrome !== 'undefined' && chrome.storage;

    if (isExtension) {
      // Load initial state
      chrome.storage.local.get(['unreadCount', 'enabled'], (result) => {
        if (result.unreadCount !== undefined) setUnreadCount(result.unreadCount);
        if (result.enabled !== undefined) setEnabled(result.enabled);
        setLoading(false);
      });

      // Listen for changes
      const listener = (changes, namespace) => {
        if (namespace === 'local') {
          if (changes.unreadCount) {
            setUnreadCount(changes.unreadCount.newValue);
          }
          if (changes.enabled) {
            setEnabled(changes.enabled.newValue);
          }
        }
      };

      chrome.storage.onChanged.addListener(listener);

      // Cleanup
      return () => {
        chrome.storage.onChanged.removeListener(listener);
      };
    } else {
       // Mock data for local testing
       setLoading(false);
    }
  }, []);

  const handleToggle = () => {
    const newState = !enabled;
    setEnabled(newState);

    if (typeof chrome !== 'undefined' && chrome.storage) {
      chrome.storage.local.set({ enabled: newState });
    }
  };

  if (loading) return <div className="popup-container">Loading...</div>;

  return (
    <div className="popup-container">
      <div className="header">
        <div className="logo-icon">M</div>
        <h1>Gmail Notifier</h1>
      </div>

      <div className={`status-card ${enabled ? 'active' : ''}`}>
        <p className={`unread-count ${unreadCount > 0 && enabled ? 'has-mail' : ''}`}>
          {enabled ? unreadCount : '-'}
        </p>
        <p className="status-label">
          {enabled 
            ? (unreadCount === 1 ? 'Unread Email' : 'Unread Emails')
            : 'Monitoring Disabled'}
        </p>
      </div>

      <div className="controls">
        <span className="control-label">Status</span>
        <label className="switch">
          <input 
            type="checkbox" 
            checked={enabled} 
            onChange={handleToggle} 
          />
          <span className="slider"></span>
        </label>
      </div>
    </div>
  );
}

export default App;
