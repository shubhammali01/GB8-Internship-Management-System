import React, { useState } from 'react';
import { api } from '../../services/api';
import Toast from '../../components/Toast';
import Icon from '../../components/Icons';
import { useAuth } from '../../context/AuthContext';

export default function AdminSettings() {
  const { user, refreshUser } = useAuth();
  const [name, setName] = useState(user?.user?.name || 'Administrator');
  const [email, setEmail] = useState(user?.user?.email || 'admin@ims.com');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (newPassword && newPassword !== confirmPassword) {
      setToast({ message: 'New passwords do not match.', type: 'error' });
      return;
    }

    try {
      setLoading(true);
      const payload = {
        name,
        email,
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword
      };
      const res = await api.updateAdminSettings(payload);
      setToast({ message: res.message || 'Settings saved successfully!', type: 'success' });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      await refreshUser();
    } catch (err) {
      setToast({ message: err.message || 'Failed to update settings.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-fade">
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />

      <div className="portal-page-header">
        <div>
          <h1 className="portal-page-title">Administrator System Settings</h1>
          <p className="portal-page-subtitle">
            Configure system administrator credentials, security, and contact identity.
          </p>
        </div>
      </div>

      <div className="surface-card" style={{ maxWidth: '580px', padding: '36px' }}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="admin-name" className="form-label">Administrator Full Name</label>
            <input
              id="admin-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="form-input"
            />
          </div>

          <div className="form-group">
            <label htmlFor="admin-email" className="form-label">System Email Address</label>
            <input
              id="admin-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="form-input"
            />
          </div>

          <div style={{ margin: '24px 0 16px', borderTop: '1px solid var(--color-border-subtle)', paddingTop: '16px' }}>
            <h2 style={{ fontSize: '0.9375rem', fontWeight: 700, marginBottom: '16px' }}>Change Administrator Password (Optional)</h2>

            <div className="form-group">
              <label htmlFor="admin-cur-pwd" className="form-label">Current Password</label>
              <div className="input-password-wrapper">
                <input
                  id="admin-cur-pwd"
                  type={showCurrent ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="form-input"
                  placeholder="Required only if changing password"
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowCurrent(!showCurrent)}
                  aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
                >
                  <Icon name={showCurrent ? 'eye-off' : 'eye'} size={18} />
                </button>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="admin-new-pwd" className="form-label">New Password</label>
              <div className="input-password-wrapper">
                <input
                  id="admin-new-pwd"
                  type={showNew ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="form-input"
                  placeholder="At least 6 characters"
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowNew(!showNew)}
                  aria-label={showNew ? 'Hide new password' : 'Show new password'}
                >
                  <Icon name={showNew ? 'eye-off' : 'eye'} size={18} />
                </button>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="admin-conf-pwd" className="form-label">Confirm New Password</label>
              <div className="input-password-wrapper">
                <input
                  id="admin-conf-pwd"
                  type={showConfirm ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="form-input"
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowConfirm(!showConfirm)}
                  aria-label={showConfirm ? 'Hide confirmation password' : 'Show confirmation password'}
                >
                  <Icon name={showConfirm ? 'eye-off' : 'eye'} size={18} />
                </button>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary btn-md"
          >
            {loading ? 'Saving Changes...' : 'Save Settings'}
          </button>
        </form>
      </div>
    </div>
  );
}
