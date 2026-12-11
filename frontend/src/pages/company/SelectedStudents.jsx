import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import Badge from '../../components/Badge';
import Toast from '../../components/Toast';
import EmptyState from '../../components/EmptyState';
import { TableSkeleton } from '../../components/Skeleton';
import Icon from '../../components/Icons';

export default function SelectedStudents() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [completingId, setCompletingId] = useState(null);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const fetchRecords = async () => {
    try {
      setLoading(true);
      const data = await api.getCompanySelectedStudents();
      setRecords(data.records || []);
    } catch {
      setToast({ message: 'Failed to load selected interns.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecords();
  }, []);

  const handleMarkComplete = async (recordId, studentName, title) => {
    if (!window.confirm(`Are you sure you want to mark ${studentName}'s internship for "${title}" as completed? This will issue an official verifiable certificate.`)) {
      return;
    }

    try {
      setCompletingId(recordId);
      const res = await api.completeInternship(recordId);
      setToast({ message: res.message || 'Internship marked complete and certificate issued!', type: 'success' });
      fetchRecords();
    } catch (err) {
      setToast({ message: err.message || 'Failed to complete internship.', type: 'error' });
    } finally {
      setCompletingId(null);
    }
  };

  return (
    <div className="animate-fade">
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />

      <div className="portal-page-header">
        <div>
          <h1 className="portal-page-title">Active Interns & Completions</h1>
          <p className="portal-page-subtitle">
            Manage your cohort of approved interns, monitor milestones, and issue formal certificates upon completion.
          </p>
        </div>
      </div>

      <div className="surface-card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: '24px' }}>
            <TableSkeleton rows={5} columns={7} />
          </div>
        ) : records.length === 0 ? (
          <div style={{ padding: '40px 20px' }}>
            <EmptyState
              title="No Interns Enrolled Yet"
              description="When you approve candidate applications, their active placement records and certificate issuance controls will appear here."
              actionLabel="Review Pipeline"
              onAction={() => window.location.assign('/company/applications')}
              icon="award"
            />
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Intern Name</th>
                  <th scope="col">Role Assigned</th>
                  <th scope="col">College / Course</th>
                  <th scope="col">Duration / Period</th>
                  <th scope="col">Placement Status</th>
                  <th scope="col">Certificate</th>
                  <th scope="col">Action</th>
                </tr>
              </thead>
              <tbody>
                {records.map(rec => (
                  <tr key={rec.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{rec.student_name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>{rec.student_email}</div>
                    </td>
                    <td style={{ fontWeight: 500 }}>{rec.internship_title}</td>
                    <td>
                      <div>{rec.college || 'College'}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>
                        Roll: {rec.roll_no || 'N/A'}
                      </div>
                    </td>
                    <td>
                      <div>{rec.duration || '3 Months'}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                        Start: {rec.start_date ? new Date(rec.start_date).toLocaleDateString() : 'N/A'}
                      </div>
                    </td>
                    <td><Badge status={rec.status} /></td>
                    <td>
                      {rec.certificate_no ? (
                        <span className="badge badge-success">
                          Issued ({rec.certificate_no})
                        </span>
                      ) : (
                        <span style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)' }}>
                          Pending Completion
                        </span>
                      )}
                    </td>
                    <td>
                      {rec.status === 'ongoing' ? (
                        <button
                          type="button"
                          onClick={() => handleMarkComplete(rec.id, rec.student_name, rec.internship_title)}
                          disabled={completingId === rec.id}
                          className="btn btn-primary btn-sm"
                          style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                        >
                          <Icon name="award" size={14} />
                          {completingId === rec.id ? 'Processing...' : 'Mark Complete'}
                        </button>
                      ) : (
                        <span style={{ fontSize: '0.8125rem', color: '#10B981', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <Icon name="check-circle" size={14} /> Completed
                        </span>
                      )}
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
