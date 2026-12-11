import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Toast from '../../components/Toast';
import Icon from '../../components/Icons';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState('');
  const [formError, setFormError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const { login, demoLogin } = useAuth();
  const navigate = useNavigate();

  const handleRedirect = (role) => {
    if (role === 'admin') navigate('/admin/dashboard');
    else if (role === 'company') navigate('/company/dashboard');
    else if (role === 'student') navigate('/student/dashboard');
    else navigate('/');
  };

  const validate = () => {
    let valid = true;
    setEmailError('');
    setPasswordError('');
    setFormError('');

    if (!email.trim()) {
      setEmailError('Email address is required.');
      valid = false;
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      setEmailError('Please enter a valid email format.');
      valid = false;
    }

    if (!password) {
      setPasswordError('Password is required.');
      valid = false;
    }

    return valid;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    try {
      setLoading(true);
      setFormError('');
      const user = await login(email, password);
      setToast({ message: `Welcome back, ${user.user.name}!`, type: 'success' });
      handleRedirect(user.user.role);
    } catch (err) {
      const msg = err.message || 'Invalid email or password.';
      setFormError(msg);
      setToast({ message: msg, type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = async (role) => {
    try {
      setDemoLoading(role);
      setFormError('');
      const user = await demoLogin(role);
      setToast({ message: `Logged in as demo ${role}.`, type: 'success' });
      handleRedirect(user.user.role);
    } catch (err) {
      setToast({ message: err.message || 'Demo login failed.', type: 'error' });
    } finally {
      setDemoLoading('');
    }
  };

  return (
    <div className="auth-split-page animate-fade">
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />

      {/* Brand Side (Left) */}
      <div className="auth-brand-side">
        <div>
          <Link to="/" className="brand-logo" aria-label="GB8 IMS Home">
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
              <rect width="32" height="32" rx="8" fill="#0D0D0D"/>
              <path d="M16 6L24 10.5V21.5L16 26L8 21.5V10.5L16 6Z" stroke="#2563EB" strokeWidth="2.2" strokeLinejoin="round"/>
              <circle cx="16" cy="16" r="3" fill="#3B82F6"/>
            </svg>
            <span style={{ fontSize: '1.25rem' }}>GB8 IMS</span>
          </Link>
        </div>

        <div>
          <h1 className="heading-1" style={{ color: '#FFFFFF', marginBottom: '16px' }}>
            A Centralized Portal for Real Opportunity.
          </h1>
          <p style={{ color: 'var(--color-dark-text-muted)', fontSize: '1.125rem', lineHeight: 1.6 }}>
            Sign in to manage internship applications, review candidate pipelines, or monitor institutional placement metrics.
          </p>

          <div className="auth-brand-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
              <span className="badge badge-success">Live Operations</span>
              <span style={{ fontSize: '0.75rem', color: 'var(--color-dark-text-muted)' }}>Verified System</span>
            </div>
            <p style={{ fontSize: '0.875rem', color: '#E5E7EB', lineHeight: 1.5 }}>
              "GB8 IMS coordinates student profiles, employer review pipelines, and certified credentials within a unified single interface."
            </p>
          </div>
        </div>

        <div style={{ fontSize: '0.8125rem', color: 'var(--color-dark-text-muted)' }}>
          © {new Date().getFullYear()} GB8 Internship Management System. All rights reserved.
        </div>
      </div>

      {/* Form Side (Right) */}
      <div className="auth-form-side">
        <div className="auth-form-header">
          <h2 className="auth-form-title">Sign In</h2>
          <p className="auth-form-subtitle">
            Enter your account credentials to access your portal.
          </p>
        </div>

        {formError && (
          <div
            className="surface-card"
            style={{
              padding: '12px 16px',
              marginBottom: '20px',
              backgroundColor: 'var(--color-danger-subtle)',
              borderColor: 'rgba(239, 68, 68, 0.3)',
              color: 'var(--color-danger)',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              fontSize: '0.875rem'
            }}
            role="alert"
          >
            <Icon name="alert-circle" size={18} />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="login-email" className="form-label">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (emailError) setEmailError('');
                if (formError) setFormError('');
              }}
              className={`form-input ${emailError ? 'is-invalid' : ''}`}
              placeholder="e.g. student@ims.com"
              aria-describedby={emailError ? 'email-error' : undefined}
            />
            {emailError && (
              <span id="email-error" className="form-feedback-error">
                <Icon name="alert-circle" size={14} />
                {emailError}
              </span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="login-password" className="form-label">
              Password
            </label>
            <div className="input-password-wrapper">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (passwordError) setPasswordError('');
                  if (formError) setFormError('');
                }}
                className={`form-input ${passwordError ? 'is-invalid' : ''}`}
                placeholder="••••••••"
                aria-describedby={passwordError ? 'password-error' : undefined}
              />
              <button
                type="button"
                className="password-toggle-btn"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                tabIndex={0}
              >
                <Icon name={showPassword ? 'eye-off' : 'eye'} size={18} />
              </button>
            </div>
            {passwordError && (
              <span id="password-error" className="form-feedback-error">
                <Icon name="alert-circle" size={14} />
                {passwordError}
              </span>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn btn-dark btn-lg"
            style={{ width: '100%', marginTop: '12px' }}
          >
            {loading ? (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ display: 'inline-block', width: 14, height: 14, border: '2px solid #FFFFFF', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.6s linear infinite' }} />
                <span>Authenticating...</span>
              </span>
            ) : (
              'Sign In'
            )}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: '20px', fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>
          Don't have an account yet?{' '}
          <Link to="/register" style={{ color: 'var(--color-accent)', fontWeight: 600 }}>
            Create Account
          </Link>
        </p>

        {/* Demo Fast-Login Box */}
        <div className="demo-logins-box">
          <div className="demo-title">Reviewer Quick-Access (One-Click Demo Login)</div>
          <div className="demo-buttons-row">
            <button
              type="button"
              onClick={() => handleDemo('student')}
              disabled={Boolean(demoLoading)}
              className="btn btn-secondary btn-sm"
              style={{ gap: '6px' }}
            >
              {demoLoading === 'student' ? 'Connecting...' : (
                <>
                  <Icon name="graduation-cap" size={14} style={{ color: 'var(--color-accent)' }} />
                  <span>Student Demo</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => handleDemo('company')}
              disabled={Boolean(demoLoading)}
              className="btn btn-secondary btn-sm"
              style={{ gap: '6px' }}
            >
              {demoLoading === 'company' ? 'Connecting...' : (
                <>
                  <Icon name="building" size={14} style={{ color: 'var(--color-accent)' }} />
                  <span>Company Demo</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => handleDemo('admin')}
              disabled={Boolean(demoLoading)}
              className="btn btn-secondary btn-sm"
              style={{ gap: '6px' }}
            >
              {demoLoading === 'admin' ? 'Connecting...' : (
                <>
                  <Icon name="shield" size={14} style={{ color: 'var(--color-accent)' }} />
                  <span>Admin Demo</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
