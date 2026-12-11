import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Toast from '../../components/Toast';
import Icon from '../../components/Icons';

export default function Register() {
  const [role, setRole] = useState('student'); // 'student' or 'company'
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirm_password: '',
    // Student fields
    college: '',
    course: '',
    roll_no: '',
    year: 'Final Year',
    skills: '',
    mobile: '',
    // Company fields
    company_name: '',
    industry: 'Software & Technology',
    website: '',
    phone: '',
    address: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = 'Full Name is required.';
    if (!formData.email.trim()) {
      newErrors.email = 'Email address is required.';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Enter a valid email address.';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required.';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters.';
    }

    if (formData.password !== formData.confirm_password) {
      newErrors.confirm_password = 'Passwords do not match.';
    }

    if (role === 'company' && !formData.company_name.trim()) {
      newErrors.company_name = 'Company Name is required.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    try {
      setLoading(true);
      const payload = { ...formData, role };
      const user = await register(payload);
      setToast({ message: 'Registration successful! Welcome.', type: 'success' });
      if (user.user.role === 'student') navigate('/student/dashboard');
      else if (user.user.role === 'company') navigate('/company/dashboard');
      else navigate('/');
    } catch (err) {
      setToast({ message: err.message || 'Registration failed.', type: 'error' });
    } finally {
      setLoading(false);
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
            Join the Premier Internship Network.
          </h1>
          <p style={{ color: 'var(--color-dark-text-muted)', fontSize: '1.125rem', lineHeight: 1.6 }}>
            Whether you are a student launching your career or a hiring manager sourcing candidates, GB8 IMS provides a structured, professional environment.
          </p>

          <div className="auth-brand-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
              <span className="badge badge-info">Verified Portals</span>
            </div>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.875rem', color: '#D1D5DB' }}>
              <li style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Icon name="check-circle" size={16} style={{ color: 'var(--color-success)' }} />
                <span>Full student profile and resume attachment</span>
              </li>
              <li style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Icon name="check-circle" size={16} style={{ color: 'var(--color-success)' }} />
                <span>Transparent real-time application pipelines</span>
              </li>
              <li style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Icon name="check-circle" size={16} style={{ color: 'var(--color-success)' }} />
                <span>Verified institutional digital certificates</span>
              </li>
            </ul>
          </div>
        </div>

        <div style={{ fontSize: '0.8125rem', color: 'var(--color-dark-text-muted)' }}>
          © {new Date().getFullYear()} GB8 Internship Management System. All rights reserved.
        </div>
      </div>

      {/* Form Side (Right) */}
      <div className="auth-form-side">
        <div className="auth-form-header">
          <h2 className="auth-form-title">Create Account</h2>
          <p className="auth-form-subtitle">
            Choose your role and enter details to get started.
          </p>
        </div>

        {/* Role Toggle */}
        <div className="role-toggle-tabs" role="tablist" aria-label="Select user role">
          <button
            type="button"
            role="tab"
            aria-selected={role === 'student'}
            onClick={() => setRole('student')}
            className={`role-tab-btn ${role === 'student' ? 'active' : ''}`}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
          >
            <Icon name="graduation-cap" size={16} />
            <span>I am a Student</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={role === 'company'}
            onClick={() => setRole('company')}
            className={`role-tab-btn ${role === 'company' ? 'active' : ''}`}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
          >
            <Icon name="building" size={16} />
            <span>I am an Employer</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="form-group">
              <label htmlFor="reg-name" className="form-label">
                {role === 'student' ? 'Full Name *' : 'Representative Name *'}
              </label>
              <input
                id="reg-name"
                type="text"
                name="name"
                required
                value={formData.name}
                onChange={handleChange}
                className={`form-input ${errors.name ? 'is-invalid' : ''}`}
                placeholder={role === 'student' ? 'e.g. Alex Johnson' : 'e.g. Sarah Connor'}
              />
              {errors.name && (
                <span className="form-feedback-error">
                  <Icon name="alert-circle" size={14} />
                  {errors.name}
                </span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="reg-email" className="form-label">
                Email Address *
              </label>
              <input
                id="reg-email"
                type="email"
                name="email"
                required
                value={formData.email}
                onChange={handleChange}
                className={`form-input ${errors.email ? 'is-invalid' : ''}`}
                placeholder="name@organization.com"
              />
              {errors.email && (
                <span className="form-feedback-error">
                  <Icon name="alert-circle" size={14} />
                  {errors.email}
                </span>
              )}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="form-group">
              <label htmlFor="reg-password" className="form-label">
                Password *
              </label>
              <div className="input-password-wrapper">
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  required
                  value={formData.password}
                  onChange={handleChange}
                  className={`form-input ${errors.password ? 'is-invalid' : ''}`}
                  placeholder="At least 6 characters"
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  <Icon name={showPassword ? 'eye-off' : 'eye'} size={18} />
                </button>
              </div>
              {errors.password && (
                <span className="form-feedback-error">
                  <Icon name="alert-circle" size={14} />
                  {errors.password}
                </span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="reg-confirm-password" className="form-label">
                Confirm Password *
              </label>
              <div className="input-password-wrapper">
                <input
                  id="reg-confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  name="confirm_password"
                  required
                  value={formData.confirm_password}
                  onChange={handleChange}
                  className={`form-input ${errors.confirm_password ? 'is-invalid' : ''}`}
                  placeholder="Re-enter password"
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                >
                  <Icon name={showConfirmPassword ? 'eye-off' : 'eye'} size={18} />
                </button>
              </div>
              {errors.confirm_password && (
                <span className="form-feedback-error">
                  <Icon name="alert-circle" size={14} />
                  {errors.confirm_password}
                </span>
              )}
            </div>
          </div>

          {/* Student Specific Fields */}
          {role === 'student' && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label htmlFor="reg-college" className="form-label">College / University</label>
                  <input
                    id="reg-college"
                    type="text"
                    name="college"
                    value={formData.college}
                    onChange={handleChange}
                    className="form-input"
                    placeholder="e.g. National Institute of Tech"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="reg-course" className="form-label">Course / Degree</label>
                  <input
                    id="reg-course"
                    type="text"
                    name="course"
                    value={formData.course}
                    onChange={handleChange}
                    className="form-input"
                    placeholder="e.g. B.C.A. / B.Tech CS"
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label htmlFor="reg-roll" className="form-label">Roll Number</label>
                  <input
                    id="reg-roll"
                    type="text"
                    name="roll_no"
                    value={formData.roll_no}
                    onChange={handleChange}
                    className="form-input"
                    placeholder="e.g. BCA-2026-084"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="reg-mobile" className="form-label">Mobile Number</label>
                  <input
                    id="reg-mobile"
                    type="tel"
                    name="mobile"
                    value={formData.mobile}
                    onChange={handleChange}
                    className="form-input"
                    placeholder="+91 98765 43210"
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="reg-skills" className="form-label">Primary Skills</label>
                <input
                  id="reg-skills"
                  type="text"
                  name="skills"
                  value={formData.skills}
                  onChange={handleChange}
                  className="form-input"
                  placeholder="e.g. React, Python, JavaScript, SQL"
                />
              </div>
            </>
          )}

          {/* Company Specific Fields */}
          {role === 'company' && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label htmlFor="reg-comp-name" className="form-label">Company Name *</label>
                  <input
                    id="reg-comp-name"
                    type="text"
                    name="company_name"
                    required
                    value={formData.company_name}
                    onChange={handleChange}
                    className={`form-input ${errors.company_name ? 'is-invalid' : ''}`}
                    placeholder="e.g. TechNova Solutions"
                  />
                  {errors.company_name && (
                    <span className="form-feedback-error">
                      <Icon name="alert-circle" size={14} />
                      {errors.company_name}
                    </span>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="reg-industry" className="form-label">Industry Sector</label>
                  <input
                    id="reg-industry"
                    type="text"
                    name="industry"
                    value={formData.industry}
                    onChange={handleChange}
                    className="form-input"
                    placeholder="e.g. Software & Cloud"
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label htmlFor="reg-website" className="form-label">Website URL</label>
                  <input
                    id="reg-website"
                    type="url"
                    name="website"
                    value={formData.website}
                    onChange={handleChange}
                    className="form-input"
                    placeholder="https://company.example"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="reg-phone" className="form-label">Contact Phone</label>
                  <input
                    id="reg-phone"
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    className="form-input"
                    placeholder="+91 40 40123456"
                  />
                </div>
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn btn-dark btn-lg"
            style={{ width: '100%', marginTop: '16px' }}
          >
            {loading ? (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ display: 'inline-block', width: 14, height: 14, border: '2px solid #FFFFFF', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.6s linear infinite' }} />
                <span>Creating Account...</span>
              </span>
            ) : (
              'Complete Registration'
            )}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: '20px', fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: 'var(--color-accent)', fontWeight: 600 }}>
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
