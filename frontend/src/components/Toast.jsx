import React, { useEffect } from 'react';
import Icon from './Icons';

export default function Toast({ message, type = 'success', onClose, duration = 4000 }) {
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => {
      onClose();
    }, duration);
    return () => clearTimeout(timer);
  }, [message, duration, onClose]);

  if (!message) return null;

  return (
    <div className="toast-container" role="region" aria-label="Notifications">
      <div
        className={`toast toast-${type}`}
        role="alert"
        aria-live="polite"
      >
        <span style={{ display: 'flex', alignItems: 'center', color: type === 'success' ? 'var(--color-success)' : type === 'error' ? 'var(--color-danger)' : 'var(--color-info)' }}>
          {type === 'success' && <Icon name="check-circle" size={18} />}
          {type === 'error' && <Icon name="alert-circle" size={18} />}
          {type === 'info' && <Icon name="bell" size={18} />}
        </span>
        <span style={{ flex: 1, fontWeight: 500, fontSize: '0.875rem', color: 'var(--color-text)' }}>
          {message}
        </span>
        <button
          type="button"
          onClick={onClose}
          style={{ color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', cursor: 'pointer', padding: '4px' }}
          aria-label="Dismiss alert"
        >
          <Icon name="x" size={14} />
        </button>
      </div>
    </div>
  );
}
