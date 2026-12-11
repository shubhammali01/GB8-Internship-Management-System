import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import StatCard from '../../components/StatCard';
import Badge from '../../components/Badge';
import { CardSkeleton, TableSkeleton } from '../../components/Skeleton';
import EmptyState from '../../components/EmptyState';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    api.getAdminDashboard()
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
        <CardSkeleton count={7} />
        <div style={{ marginTop: '32px' }}>
          <TableSkeleton rows={4} columns={4} />
        </div>
      </div>
    );
  }

  const stats = data?.stats || {};
  const recentApps = data?.recent_applications || [];
  const recentUsers = data?.recent_users || [];

  return (
    <div className="animate-fade">
      <div className="portal-page-header">
        <div>
          <h1 className="portal-page-title">Operations Dashboard</h1>
          <p className="portal-page-subtitle">
            Global institutional overview of platform participants, active placements, and placement efficiency.
          </p>
        </div>

        <Link to="/admin/reports" className="btn btn-primary btn-md">
          View Analytics & Reports →
        </Link>
      </div>

      {/* 7 KPI Tiles with SVG icons */}
      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', marginBottom: '32px' }}>
        <StatCard label="Registered Students" value={stats.total_students} icon="graduation-cap" accent="blue" />
        <StatCard label="Participating Employers" value={stats.total_companies} icon="building" accent="purple" />
        <StatCard label="Active Opportunities" value={stats.active_internships} icon="briefcase" accent="green" />
        <StatCard label="Total Submissions" value={stats.total_applications} icon="file-text" accent="amber" />
        <StatCard label="Approved Placements" value={stats.approved_placements} icon="check-circle" accent="green" />
        <StatCard label="Issued Certificates" value={stats.completed_certificates} icon="award" accent="purple" />
        <StatCard label="Placement Rate" value={`${stats.placement_rate ?? 0}%`} icon="bar-chart" accent="blue" />
      </div>

      {/* Feeds */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '28px', alignItems: 'start' }}>
        {/* Recent Applications Feed */}
        <div className="surface-card" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
            <div>
              <h2 className="heading-3">Recent Submissions</h2>
              <p style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)' }}>Latest applications across all employers</p>
            </div>
            <Link to="/admin/applications" style={{ color: 'var(--color-accent)', fontSize: '0.875rem', fontWeight: 600 }}>
              All Applications →
            </Link>
          </div>

          {recentApps.length === 0 ? (
            <EmptyState
              title="No Recent Submissions"
              description="No student applications have been logged recently."
              icon="file-text"
            />
          ) : (
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">Student</th>
                    <th scope="col">Opportunity</th>
                    <th scope="col">Company</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentApps.map(app => (
                    <tr key={app.id}>
                      <td style={{ fontWeight: 600 }}>{app.student_name}</td>
                      <td>{app.internship_title}</td>
                      <td>{app.company_name}</td>
                      <td><Badge status={app.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Recently Registered Users */}
        <div className="surface-card" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <div>
              <h2 className="heading-3">Recent User Accounts</h2>
              <p style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)' }}>Latest verified platform accounts</p>
            </div>
            <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Latest 6</span>
          </div>

          {recentUsers.length === 0 ? (
            <EmptyState
              title="No Users Logged"
              description="New user registrations will be listed here."
              icon="users"
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {recentUsers.map(u => (
                <div key={u.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', background: 'var(--color-bg-secondary)', borderRadius: 'var(--radius-md)' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{u.name}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>{u.email}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span className={`badge ${u.role === 'student' ? 'badge-info' : 'badge-neutral'}`} style={{ textTransform: 'capitalize' }}>
                      {u.role}
                    </span>
                    <div style={{ fontSize: '0.7rem', color: u.is_active ? '#10B981' : '#EF4444', marginTop: '2px', fontWeight: 600 }}>
                      {u.is_active ? 'Active' : 'Inactive'}
                    </div>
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
