import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import Badge from '../../components/Badge';
import EmptyState from '../../components/EmptyState';
import Icon from '../../components/Icons';
import { CardSkeleton } from '../../components/Skeleton';

export default function MyInternship() {
  const [placements, setPlacements] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    api.getStudentPlacement()
      .then(res => {
        if (isMounted) setPlacements(res.placements || []);
      })
      .catch(() => {})
      .finally(() => {
        if (isMounted) setLoading(false);
      });
    return () => { isMounted = false; };
  }, []);

  return (
    <div className="animate-fade">
      <div className="portal-page-header">
        <div>
          <h1 className="portal-page-title">My Placement & Records</h1>
          <p className="portal-page-subtitle">
            Official records of your accepted internships, mentoring companies, and issued completion certificates.
          </p>
        </div>
      </div>

      {loading ? (
        <CardSkeleton count={2} />
      ) : placements.length === 0 ? (
        <EmptyState
          title="No Active Placements Yet"
          description="When an employer reviews and approves your application, your active placement record, mentoring roadmap, and certificate status will appear here."
          actionLabel="Apply to Open Internships"
          onAction={() => window.location.assign('/student/internships')}
          icon="award"
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {placements.map(rec => (
            <div key={rec.id} className="surface-card" style={{ padding: '32px' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '20px', flexWrap: 'wrap', gap: '16px' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px', flexWrap: 'wrap' }}>
                    <h2 className="heading-2" style={{ margin: 0 }}>{rec.title}</h2>
                    <Badge status={rec.status} />
                  </div>
                  <div style={{ color: 'var(--color-text-secondary)', fontSize: '0.9375rem' }}>
                    Company: <strong style={{ color: 'var(--color-text)' }}>{rec.company_name}</strong> • Duration: {rec.duration || '3 Months'}
                  </div>
                </div>

                <div>
                  {rec.status === 'completed' && rec.certificate_id ? (
                    <Link
                      to={`/student/certificate/${rec.certificate_id}`}
                      className="btn btn-primary btn-md"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}
                    >
                      <Icon name="award" size={18} /> View Official Certificate
                    </Link>
                  ) : (
                    <span className="badge badge-warning" style={{ padding: '8px 16px', fontSize: '0.8125rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <Icon name="clock" size={14} /> Internship in Progress
                    </span>
                  )}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', padding: '20px', background: 'var(--color-bg-secondary)', borderRadius: 'var(--radius-md)', marginBottom: '20px', fontSize: '0.875rem' }}>
                <div>
                  <span style={{ color: 'var(--color-text-muted)', display: 'block', marginBottom: '4px' }}>Start Date</span>
                  <strong style={{ color: 'var(--color-text)' }}>{rec.start_date ? new Date(rec.start_date).toLocaleDateString() : 'Immediate'}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--color-text-muted)', display: 'block', marginBottom: '4px' }}>Expected End Date</span>
                  <strong style={{ color: 'var(--color-text)' }}>{rec.end_date ? new Date(rec.end_date).toLocaleDateString() : 'TBD'}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--color-text-muted)', display: 'block', marginBottom: '4px' }}>Work Mode / Location</span>
                  <strong style={{ color: 'var(--color-text)' }}>{rec.location || 'Remote'}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--color-text-muted)', display: 'block', marginBottom: '4px' }}>Certificate Status</span>
                  <strong style={{ color: 'var(--color-text)' }}>{rec.status === 'completed' ? `Issued (${rec.certificate_no || 'GB8-CERT'})` : 'Pending Completion'}</strong>
                </div>
              </div>

              {rec.remarks && (
                <div style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', padding: '12px 16px', background: '#F8FAFC', borderRadius: 'var(--radius-sm)', borderLeft: '3px solid var(--color-accent)' }}>
                  <strong style={{ color: 'var(--color-text)' }}>Supervisor Remarks:</strong> {rec.remarks}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
