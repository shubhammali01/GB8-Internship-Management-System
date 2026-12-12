import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import NotificationPanel from './NotificationPanel';
import { getUploadUrl } from '../services/api';
import { api } from '../services/api';
import Icon from './Icons';

export default function Topbar({ title, onMenuToggle }) {
  const { user, role, logout } = useAuth();
  const navigate = useNavigate();
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const notifRef = useRef(null);
  const userMenuRef = useRef(null);

  useEffect(() => {
    let isMounted = true;
    const fetchCount = async () => {
      try {
        const data = await api.getNotifications();
        if (isMounted) {
          setUnreadCount(data.unread_count || 0);
        }
      } catch {
        // Silently handle error if not authenticated or offline
      }
    };
    fetchCount();
    return () => { isMounted = false; };
  }, []);

  // Close panels on outside click or Esc
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotifOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setUserMenuOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setNotifOpen(false);
        setUserMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleLogout = async () => {
    setUserMenuOpen(false);
    await logout();
    navigate('/login');
  };

  const userName = user?.user?.name || 'User';
  const userInitial = userName.charAt(0).toUpperCase();

  let avatarUrl = null;
  let profileLink = `/${role}/profile`;
  let settingsLink = `/${role}/settings`;

  if (role === 'student' && user?.student?.profile_photo) {
    avatarUrl = getUploadUrl('profile', user.student.profile_photo);
  } else if (role === 'company' && user?.company?.logo) {
    avatarUrl = getUploadUrl('logos', user.company.logo);
  } else if (role === 'admin') {
    profileLink = '/admin/dashboard';
  }

  return (
    <header className="portal-topbar">
      <div className="topbar-left">
        {onMenuToggle && (
          <button
            type="button"
            onClick={onMenuToggle}
            className="btn btn-secondary btn-sm"
            style={{ display: 'flex', alignItems: 'center', padding: '8px 10px' }}
            aria-label="Toggle navigation menu"
          >
            <Icon name="menu" size={18} />
          </button>
        )}
        <h2 className="topbar-title">{title}</h2>
      </div>

      <div className="topbar-right">
        {/* Notification Bell */}
        <div style={{ position: 'relative' }} ref={notifRef}>
          <button
            type="button"
            onClick={() => setNotifOpen(!notifOpen)}
            className="notification-bell-btn"
            aria-label={`View notifications. ${unreadCount} unread`}
            aria-expanded={notifOpen}
          >
            <Icon name="bell" size={18} />
            {unreadCount > 0 && (
              <span className="notification-badge-num">{unreadCount}</span>
            )}
          </button>
          <NotificationPanel
            isOpen={notifOpen}
            onClose={() => setNotifOpen(false)}
          />
        </div>

        {/* User Info & Dropdown */}
        <div style={{ position: 'relative' }} ref={userMenuRef}>
          <button
            type="button"
            onClick={() => setUserMenuOpen(!userMenuOpen)}
            className="topbar-user-btn"
            aria-label="Open user profile menu"
            aria-expanded={userMenuOpen}
          >
            <div className="user-avatar-circle">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={userName}
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.style.display = 'none';
                  }}
                />
              ) : (
                userInitial
              )}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'left' }}>
              <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-text)', lineHeight: 1.2 }}>
                {userName}
              </span>
              <span style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', textTransform: 'capitalize' }}>
                {role}
              </span>
            </div>
            <Icon name="chevron-down" size={14} style={{ color: 'var(--color-text-muted)' }} />
          </button>

          {userMenuOpen && (
            <div className="topbar-dropdown-menu">
              <div style={{ padding: '8px 12px 10px', borderBottom: '1px solid var(--color-border-subtle)' }}>
                <div style={{ fontSize: '0.8125rem', fontWeight: 700, color: 'var(--color-text)' }}>
                  {userName}
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                  {user?.user?.email}
                </div>
              </div>

              <div style={{ padding: '4px 0' }}>
                {role !== 'admin' && (
                  <Link
                    to={profileLink}
                    className="topbar-dropdown-item"
                    onClick={() => setUserMenuOpen(false)}
                  >
                    <Icon name="user" size={16} />
                    <span>View Profile</span>
                  </Link>
                )}
                <Link
                  to={settingsLink}
                  className="topbar-dropdown-item"
                  onClick={() => setUserMenuOpen(false)}
                >
                  <Icon name="settings" size={16} />
                  <span>Account Settings</span>
                </Link>
              </div>

              <div className="topbar-dropdown-divider" />

              <button
                type="button"
                onClick={handleLogout}
                className="topbar-dropdown-item"
                style={{ color: 'var(--color-danger)' }}
              >
                <Icon name="log-out" size={16} />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
