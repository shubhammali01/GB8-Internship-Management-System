import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import StatCard from '../../components/StatCard';
import Badge from '../../components/Badge';
import EmptyState from '../../components/EmptyState';
import { CardSkeleton, TableSkeleton } from '../../components/Skeleton';
import Icon from '../../components/Icons';

export default function CompanyDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    api.getCompanyDashboard()
      .then(res => {
        if (isMounted) setData(res);
      })
      .catch(() => {})
      .finally(() => {
        if (isMounted) setLoading(false);
      });
    return () => { isMounted = false; };
  }, []);

  if (loading) {
    return (
      <div className="animate-fade">
        <div className="portal-page-header">
          <div style={{ width: '40%', height: '32px', background: 'var(--color-border)', borderRadius: 'var(--radius-sm)', marginBottom: '8px' }} />
        </div>
        <CardSkeleton count={4} />
        <div style={{ marginTop: '32px' }}>
          <TableSkeleton rows={4} columns={5} />
        </div>
      </div>
    );
  }

  const company = data?.company || {};
  const metrics = data?.metrics || { total_listings: 0, active_listings: 0, total_applicants: 0, selected_candidates: 0 };
  const recentApplicants = data?.recent_applicants || [];
  const activeInternships = data?.active_internships || [];

  return (
    <div className="animate-fade">
      <div className="portal-page-header">
        <div>
          <h1 className="portal-page-title">{company.company_name || 'Employer'} Recruitment Hub</h1>
          <p className="portal-page-subtitle">
            Overview of active opportunities, incoming student candidates, and confirmed placements.
          </p>
        </div>

        <Link to="/company/create-internship" className="btn btn-primary btn-md">
          + Post New Internship
        </Link>
      </div>

      {/* Metrics */}
      <div className="kpi-grid">
        <StatCard label="Total Postings" value={metrics.total_listings} icon="briefcase" accent="blue" />
        <StatCard label="Active Opportunities" value={metrics.active_listings} icon="zap" accent="green" />
        <StatCard label="Total Applicants" value={metrics.total_applicants} icon="users" accent="amber" />
        <StatCard label="Selected Interns" value={metrics.selected_candidates} icon="award" accent="purple" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '28px', alignItems: 'start' }}>
        {/* Recent Applicants */}
        <div className="surface-card" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px', flexWrap: 'wrap', gap: '8px' }}>
            <div>
              <h2 className="heading-3">Recent Candidates</h2>
              <p style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)' }}>Awaiting review in recruitment pipeline</p>
            </div>
            <Link to="/company/applications" style={{ color: 'var(--color-accent)', fontSize: '0.875rem', fontWeight: 600 }}>
              Review All Pipeline →
            </Link>
          </div>

          {recentApplicants.length === 0 ? (
            <EmptyState
              title="No Candidates Yet"
              description="New student applications for your active postings will appear here."
              actionLabel="View Active Postings"
              onAction={() => window.location.assign('/company/internships')}
              icon="users"
            />
          ) : (
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">Candidate</th>
                    <th scope="col">Opportunity</th>
                    <th scope="col">College</th>
                    <th scope="col">Status</th>
                    <th scope="col">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {recentApplicants.map(app => (
                    <tr key={app.id}>
                      <td style={{ fontWeight: 600 }}>{app.student_name}</td>
                      <td>{app.internship_title}</td>
                      <td>{app.college || 'N/A'}</td>
                      <td><Badge status={app.status} /></td>
                      <td>
                        <Link to="/company/applications" className="btn btn-secondary btn-sm" aria-label={`Review ${app.student_name}`}>
                          Review
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Active Postings Overview */}
        <div className="surface-card" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px', flexWrap: 'wrap', gap: '8px' }}>
            <div>
              <h2 className="heading-3">Active Listings</h2>
              <p style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)' }}>Opportunities currently open</p>
            </div>
            <Link to="/company/internships" style={{ color: 'var(--color-accent)', fontSize: '0.875rem', fontWeight: 600 }}>
              All ({metrics.total_listings}) →
            </Link>
          </div>

          {activeInternships.length === 0 ? (
            <EmptyState
              title="No Active Postings"
              description="Publish a new internship role to begin receiving qualified student applicants."
              actionLabel="Create First Posting"
              onAction={() => window.location.assign('/company/create-internship')}
              icon="briefcase"
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {activeInternships.map(item => (
                <div key={item.id} style={{ padding: '16px', background: 'var(--color-bg-secondary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border-subtle)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <h3 style={{ fontSize: '0.9375rem', fontWeight: 600, margin: 0 }}>{item.title}</h3>
                    <span className="badge badge-info">{item.app_count} applicants</span>
                  </div>
                  <div style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <Icon name="map-pin" size={14} /> {item.location || 'Remote'}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <Icon name="clock" size={14} /> {item.duration || 'Flexible'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
