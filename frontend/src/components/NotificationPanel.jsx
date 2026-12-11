import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import Icon from './Icons';

export default function NotificationPanel({ isOpen, onClose }) {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const fetchNotifs = async () => {
      try {
        const data = await api.getNotifications();
        if (isMounted) {
          setNotifications(data.notifications || []);
          setUnreadCount(data.unread_count || 0);
        }
      } catch {
        // Silently handle error
      }
    };

    fetchNotifs();
    const interval = setInterval(fetchNotifs, 30000); // 30s polling
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  const handleMarkRead = async (id) => {
    try {
      const data = await api.markNotificationRead(id);
      setUnreadCount(data.unread_count);
      setNotifications(prev =>
        prev.map(n => (n.id === id ? { ...n, is_read: 1 } : n))
      );
    } catch {
      // Ignore
    }
  };

  const handleMarkAllRead = async () => {
    try {
      setLoading(true);
      await api.markAllNotificationsRead();
      setUnreadCount(0);
      setNotifications(prev => prev.map(n => ({ ...n, is_read: 1 })));
    } catch {
      // Ignore
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: 'absolute',
        top: '52px',
        right: '0',
        width: '360px',
        maxHeight: '480px',
        background: '#FFFFFF',
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-lg)',
        boxShadow: 'var(--shadow-xl)',
        display: 'flex',
        flexDirection: 'column',
        zIndex: 500,
        overflow: 'hidden'
      }}
      role="region"
      aria-label="Notification Center"
    >
      <div
        style={{
          padding: '16px 20px',
          borderBottom: '1px solid var(--color-border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontWeight: 700, fontSize: '0.9375rem' }}>Notifications</span>
          {unreadCount > 0 && (
            <span className="badge badge-danger" style={{ padding: '2px 6px' }}>{unreadCount} new</span>
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              disabled={loading}
              style={{ fontSize: '0.75rem', color: 'var(--color-accent)', fontWeight: 600 }}
            >
              Mark all read
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            style={{ color: 'var(--color-text-muted)', padding: '2px' }}
            aria-label="Close notification panel"
          >
            <Icon name="x" size={16} />
          </button>
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', maxHeight: '400px' }}>
        {notifications.length === 0 ? (
          <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>
            <Icon name="bell" size={28} style={{ margin: '0 auto 10px', color: 'var(--color-border)' }} />
            <p>No notifications yet.</p>
          </div>
        ) : (
          notifications.map(notif => (
            <div
              key={notif.id}
              onClick={() => !notif.is_read && handleMarkRead(notif.id)}
              style={{
                padding: '14px 20px',
                borderBottom: '1px solid var(--color-border-subtle)',
                background: notif.is_read ? '#FFFFFF' : 'rgba(37, 99, 235, 0.04)',
                cursor: notif.link ? 'pointer' : 'default',
                transition: 'background 0.15s ease'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                <span
                  style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    background: notif.is_read ? 'transparent' : 'var(--color-accent)',
                    marginTop: '6px',
                    flexShrink: 0
                  }}
                />
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: '0.84rem', color: 'var(--color-text)', lineHeight: 1.45, marginBottom: '4px' }}>
                    {notif.message}
                  </p>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>
                      {notif.created_at ? new Date(notif.created_at).toLocaleDateString() : ''}
                    </span>
                    {notif.link && (
                      <Link
                        to={notif.link}
                        onClick={onClose}
                        style={{ fontSize: '0.75rem', color: 'var(--color-accent)', fontWeight: 600 }}
                      >
                        View Details →
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
