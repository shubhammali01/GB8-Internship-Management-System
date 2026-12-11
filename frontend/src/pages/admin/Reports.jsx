import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { TableSkeleton, CardSkeleton } from '../../components/Skeleton';

export default function AdminReports() {
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    api.getAdminReports()
      .then(res => {
        if (isMounted) setReports(res);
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
        <CardSkeleton count={3} />
        <div style={{ marginTop: '28px' }}>
          <TableSkeleton rows={4} columns={3} />
        </div>
      </div>
    );
  }

  const collegeStats = reports?.college_stats || [];
  const industryStats = reports?.industry_stats || [];
  const statusBreakdown = reports?.status_breakdown || [];

  const totalStatusApps = statusBreakdown.reduce((acc, curr) => acc + curr.count, 0);

  return (
    <div className="animate-fade">
      <div className="portal-page-header">
        <div>
          <h1 className="portal-page-title">Institutional Analytics & Reports</h1>
          <p className="portal-page-subtitle">
            Placement distributions across academic colleges, industry sectors, and student selection ratios.
          </p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '28px', marginBottom: '32px', alignItems: 'start' }}>
        {/* College Placement Breakdown */}
        <div className="surface-card" style={{ padding: '28px' }}>
          <h2 className="heading-3" style={{ marginBottom: '6px' }}>College-wise Placement Volume</h2>
          <p style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)', marginBottom: '16px' }}>
            Applications and successfully confirmed student placements
          </p>
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">College Name</th>
                  <th scope="col">Applications</th>
                  <th scope="col">Placements</th>
                </tr>
              </thead>
              <tbody>
                {collegeStats.map((col, idx) => (
                  <tr key={idx}>
                    <td style={{ fontWeight: 600 }}>{col.college}</td>
                    <td>{col.total_apps}</td>
                    <td style={{ color: '#10B981', fontWeight: 700 }}>{col.placed_count || 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Industry Distribution */}
        <div className="surface-card" style={{ padding: '28px' }}>
          <h2 className="heading-3" style={{ marginBottom: '6px' }}>Industry Sector Distribution</h2>
          <p style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)', marginBottom: '16px' }}>
            Openings and applicant demand by corporate category
          </p>
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Industry Sector</th>
                  <th scope="col">Postings</th>
                  <th scope="col">Submissions</th>
                </tr>
              </thead>
              <tbody>
                {industryStats.map((ind, idx) => (
                  <tr key={idx}>
                    <td style={{ fontWeight: 600 }}>{ind.industry}</td>
                    <td><strong>{ind.listings_count}</strong> active</td>
                    <td>{ind.applications_count} apps</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Application Status Distribution */}
      <div className="surface-card" style={{ padding: '28px' }}>
        <h2 className="heading-3" style={{ marginBottom: '6px' }}>Global Application Status Breakdown</h2>
        <p style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)', marginBottom: '20px' }}>
          High-level pipeline distribution across all applicant submissions
        </p>
        <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
          {statusBreakdown.map((sb, idx) => {
            const pct = totalStatusApps > 0 ? Math.round((sb.count / totalStatusApps) * 100) : 0;
            return (
              <div key={idx} style={{ padding: '20px', background: 'var(--color-bg-secondary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border-subtle)' }}>
                <div style={{ textTransform: 'capitalize', fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-text-secondary)', marginBottom: '8px' }}>
                  {sb.status}
                </div>
                <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--color-text)', marginBottom: '8px' }}>
                  {sb.count}
                </div>
                {/* Visual Progress Bar */}
                <div style={{ width: '100%', height: '6px', background: 'var(--color-border)', borderRadius: '3px', overflow: 'hidden' }}>
                  <div style={{ width: `${pct}%`, height: '100%', background: 'var(--color-accent)' }} />
                </div>
                <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', marginTop: '6px', display: 'block' }}>
                  {pct}% of all submissions
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
