import React, { useState } from 'react';
import Toast from './Toast';
import Icon from './Icons';

export default function ChangePasswordForm({
  title,
  subtitle,
  idPrefix,
  onSubmitPassword,
  successMessage = 'Password updated successfully!',
}) {
  const [passwords, setPasswords] = useState({ current_password: '', new_password: '', confirm_password: '' });
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (passwords.new_password !== passwords.confirm_password) {
      setToast({ message: 'New passwords do not match.', type: 'error' });
      return;
    }

    if (passwords.new_password.length < 6) {
      setToast({ message: 'New password must be at least 6 characters.', type: 'error' });
      return;
    }

    try {
      setLoading(true);
      await onSubmitPassword(passwords);
      setToast({ message: successMessage, type: 'success' });
      setPasswords({ current_password: '', new_password: '', confirm_password: '' });
    } catch (err) {
      setToast({ message: err.message || 'Failed to update password.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-fade">
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />

      <div className="portal-page-header">
        <div>
          <h1 className="portal-page-title">{title}</h1>
          <p className="portal-page-subtitle">{subtitle}</p>
        </div>
      </div>

      <div className="surface-card" style={{ maxWidth: '540px', padding: '36px' }}>
        <h2 className="heading-3" style={{ marginBottom: '20px' }}>Change Account Password</h2>

        <form onSubmit={handlePasswordChange}>
          <div className="form-group">
            <label htmlFor={`${idPrefix}-cur-pwd`} className="form-label">Current Password</label>
            <div className="input-password-wrapper">
              <input
                id={`${idPrefix}-cur-pwd`}
                type={showCurrent ? 'text' : 'password'}
                required
                value={passwords.current_password}
                onChange={(e) => setPasswords({ ...passwords, current_password: e.target.value })}
                className="form-input"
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
            <label htmlFor={`${idPrefix}-new-pwd`} className="form-label">New Password</label>
            <div className="input-password-wrapper">
              <input
                id={`${idPrefix}-new-pwd`}
                type={showNew ? 'text' : 'password'}
                required
                value={passwords.new_password}
                onChange={(e) => setPasswords({ ...passwords, new_password: e.target.value })}
                className="form-input"
                placeholder="Minimum 6 characters"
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
            <label htmlFor={`${idPrefix}-conf-pwd`} className="form-label">Confirm New Password</label>
            <div className="input-password-wrapper">
              <input
                id={`${idPrefix}-conf-pwd`}
                type={showConfirm ? 'text' : 'password'}
                required
                value={passwords.confirm_password}
                onChange={(e) => setPasswords({ ...passwords, confirm_password: e.target.value })}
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

          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary btn-md"
            style={{ marginTop: '12px' }}
          >
            {loading ? 'Updating Password...' : 'Save New Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
