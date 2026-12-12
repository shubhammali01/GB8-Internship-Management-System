import React from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Icon from './Icons';

export default function Sidebar({ role, isOpen, onClose }) {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navMenus = {
    student: [
      { label: 'Dashboard', path: '/student/dashboard', icon: 'dashboard' },
      { label: 'Browse Internships', path: '/student/internships', icon: 'search' },
      { label: 'My Applications', path: '/student/applications', icon: 'file-text' },
      { label: 'My Placement', path: '/student/my-internship', icon: 'award' },
      { label: 'Profile & Resume', path: '/student/profile', icon: 'user' },
      { label: 'Account Settings', path: '/student/settings', icon: 'settings' },
    ],
    company: [
      { label: 'Dashboard', path: '/company/dashboard', icon: 'dashboard' },
      { label: 'Manage Listings', path: '/company/internships', icon: 'briefcase' },
      { label: 'Post Opportunity', path: '/company/create-internship', icon: 'plus' },
      { label: 'Applicant Pipeline', path: '/company/applications', icon: 'users' },
      { label: 'Selected Interns', path: '/company/selected-students', icon: 'target' },
      { label: 'Company Profile', path: '/company/profile', icon: 'building' },
      { label: 'Settings', path: '/company/settings', icon: 'settings' },
    ],
    admin: [
      { label: 'Operations Overview', path: '/admin/dashboard', icon: 'dashboard' },
      { label: 'Students Roster', path: '/admin/students', icon: 'graduation-cap' },
      { label: 'Employers Roster', path: '/admin/companies', icon: 'building' },
      { label: 'Internships Oversight', path: '/admin/internships', icon: 'briefcase' },
      { label: 'External Listings', path: '/admin/external-internships', icon: 'external-link' },
      { label: 'Application Audits', path: '/admin/applications', icon: 'file-text' },
      { label: 'Analytical Reports', path: '/admin/reports', icon: 'trending-up' },
      { label: 'System Settings', path: '/admin/settings', icon: 'settings' },
    ]
  };

  const menu = navMenus[role] || [];

  return (
    <aside className={`portal-sidebar ${isOpen ? 'mobile-open' : ''}`} aria-label={`${role} portal navigation`}>
      {/* Sidebar Header */}
      <div className="sidebar-header" style={{ justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Link to="/" className="brand-logo" style={{ color: '#111111' }} aria-label="GB8 IMS Home">
            <svg width="24" height="24" viewBox="0 0 32 32" fill="none">
              <rect width="32" height="32" rx="8" fill="#0D0D0D"/>
              <path d="M16 6L24 10.5V21.5L16 26L8 21.5V10.5L16 6Z" stroke="#2563EB" strokeWidth="2.2" strokeLinejoin="round"/>
              <circle cx="16" cy="16" r="3" fill="#3B82F6"/>
            </svg>
            <span style={{ fontWeight: 800 }}>GB8 IMS</span>
          </Link>
          <span className="badge badge-info" style={{ textTransform: 'capitalize' }}>
            {role}
          </span>
        </div>

        {/* Mobile Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="sidebar-close-btn"
          aria-label="Close sidebar menu"
        >
          <Icon name="x" size={20} />
        </button>
      </div>

      {/* Nav Menu */}
      <nav className="sidebar-nav">
        {menu.map((item, idx) => (
          <NavLink
            key={idx}
            to={item.path}
            onClick={onClose}
            className={({ isActive }) => `sidebar-item ${isActive ? 'active' : ''}`}
          >
            <span className="sidebar-item-icon">
              <Icon name={item.icon} size={18} />
            </span>
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Footer / Logout */}
      <div className="sidebar-footer">
        <button
          type="button"
          onClick={handleLogout}
          className="btn btn-secondary btn-sm"
          style={{ width: '100%', justifyContent: 'center', gap: '8px' }}
        >
          <Icon name="log-out" size={16} />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
