import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import StatCard from '../../components/StatCard';
import Badge from '../../components/Badge';
import EmptyState from '../../components/EmptyState';
import { CardSkeleton, TableSkeleton } from '../../components/Skeleton';
import { useAuth } from '../../context/AuthContext';

export default function StudentDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    api.getStudentDashboard()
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

  const metrics = data?.metrics || { total_applied: 0, pending: 0, approved: 0, completed: 0, certificates: 0 };
  const recentApps = data?.recent_applications || [];
  const placement = data?.active_placement;
  const studentName = user?.user?.name || 'Student';

  return (
    <div className="animate-fade">
      {/* Header */}
      <div className="portal-page-header">
        <div>
          <h1 className="portal-page-title">Welcome back, {studentName}</h1>
          <p className="portal-page-subtitle">
            Track your internship applications, interview progress, and official credentials in one place.
          </p>
        </div>

        <Link to="/student/internships" className="btn btn-primary btn-md">
          Explore New Opportunities →
        </Link>
      </div>

      {/* KPI Cards with SVG Icons */}
      <div className="kpi-grid">
        <StatCard label="Submitted Applications" value={metrics.total_applied} icon="file-text" accent="blue" />
        <StatCard label="In Employer Review" value={metrics.pending} icon="clock" accent="amber" />
        <StatCard label="Approved Placements" value={metrics.approved} icon="check-circle" accent="green" />
        <StatCard label="Issued Certificates" value={metrics.certificates} icon="award" accent="purple" />
      </div>

      {/* Active Placement Banner */}
      {placement && (
        <div className="placement-banner">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <span className="badge badge-success">Active Placement</span>
              <span style={{ fontSize: '0.8125rem', color: '#9CA3AF' }}>{placement.duration || '3 Months'}</span>
            </div>
            <h2 className="placement-banner-title">{placement.title}</h2>
            <p className="placement-banner-desc">
              Currently interning at <strong>{placement.company_name}</strong>. Complete your assigned milestones to earn your verified credential.
            </p>
          </div>

          <Link to="/student/my-internship" className="btn btn-secondary btn-md" style={{ background: '#FFFFFF', color: '#111111' }}>
            View Placement Details →
          </Link>
        </div>
      )}

      {/* Recent Applications Section */}
      <div className="surface-card" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h2 className="heading-3">Recent Submissions</h2>
            <p style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)', marginTop: '2px' }}>
              Latest internship applications reviewed by hiring teams
            </p>
          </div>
          <Link to="/student/applications" style={{ color: 'var(--color-accent)', fontSize: '0.875rem', fontWeight: 600 }}>
            View All ({metrics.total_applied}) →
          </Link>
        </div>

        {recentApps.length === 0 ? (
          <EmptyState
            title="No Applications Submitted"
            description="You have not submitted any internship applications yet. Browse verified company opportunities to get started."
            actionLabel="Browse Available Internships"
            onAction={() => window.location.assign('/student/internships')}
            icon="briefcase"
          />
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Opportunity</th>
                  <th scope="col">Company</th>
                  <th scope="col">Applied On</th>
                  <th scope="col">Status</th>
                  <th scope="col">Action</th>
                </tr>
              </thead>
              <tbody>
                {recentApps.map(app => (
                  <tr key={app.id}>
                    <td style={{ fontWeight: 600 }}>{app.title}</td>
                    <td>{app.company_name}</td>
                    <td>{app.applied_at ? new Date(app.applied_at).toLocaleDateString() : 'Recent'}</td>
                    <td>
                      <Badge status={app.status} />
                    </td>
                    <td>
                      <Link to={`/internships/${app.internship_id}`} className="btn btn-secondary btn-sm" aria-label={`View listing for ${app.title}`}>
                        View Listing
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
