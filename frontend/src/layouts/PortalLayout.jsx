import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';

const ROLE_TITLES = {
  student: {
    defaultTitle: 'Student Dashboard',
    routes: [
      ['internships', 'Browse Internships'],
      ['applications', 'My Applications'],
      ['my-internship', 'My Placement & Certificate'],
      ['profile', 'Student Profile'],
      ['settings', 'Account Settings'],
      ['certificate', 'Official Internship Certificate'],
    ],
  },
  company: {
    defaultTitle: 'Employer Dashboard',
    routes: [
      ['create-internship', 'Create New Internship'],
      ['edit-internship', 'Edit Internship Listing'],
      ['internships', 'Manage Internship Postings'],
      ['applications', 'Applicant Pipeline Review'],
      ['selected-students', 'Active Interns & Completions'],
      ['profile', 'Company Profile'],
      ['settings', 'Account Settings'],
    ],
  },
  admin: {
    defaultTitle: 'Administrator Operations Dashboard',
    routes: [
      ['students', 'Manage Registered Students'],
      ['companies', 'Manage Registered Companies'],
      ['internships', 'Internship Listings Oversight'],
      ['external-internships', 'External Opportunities Management'],
      ['applications', 'Global Applications Audit'],
      ['reports', 'Institutional Analytics & Reports'],
      ['settings', 'Administrator System Settings'],
    ],
  },
};

export default function PortalLayout({ role }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const getPageTitle = () => {
    const config = ROLE_TITLES[role];
    if (!config) return 'Dashboard';
    const path = location.pathname;
    const match = config.routes.find(([segment]) => path.includes(segment));
    return match ? match[1] : config.defaultTitle;
  };

  return (
    <div className="portal-layout">
      {/* Mobile Dimming Backdrop */}
      <div
        className={`portal-mobile-backdrop ${mobileOpen ? 'show' : ''}`}
        onClick={() => setMobileOpen(false)}
        aria-hidden="true"
      />

      <Sidebar
        role={role}
        isOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
      />

      <div className="portal-main">
        <Topbar
          title={getPageTitle()}
          onMenuToggle={() => setMobileOpen(!mobileOpen)}
        />
        <main className="portal-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
