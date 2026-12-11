import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../../services/api';
import Badge from '../../components/Badge';
import Modal from '../../components/Modal';
import Toast from '../../components/Toast';
import EmptyState from '../../components/EmptyState';
import { TableSkeleton } from '../../components/Skeleton';

export default function AdminApplications() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [selectedApp, setSelectedApp] = useState(null);
  const [overrideStatus, setOverrideStatus] = useState('pending');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const fetchApps = useCallback(async () => {
    try {
      setLoading(true);
      const data = await api.getAdminApplications(filter);
      setApplications(data.applications || []);
    } catch {
      setToast({ message: 'Failed to load applications audit.', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    fetchApps();
  }, [fetchApps]);

  const handleOverrideSubmit = async () => {
    if (!selectedApp) return;
    try {
      setSaving(true);
      await api.overrideApplicationStatus(selectedApp.id, { status: overrideStatus });
      setToast({ message: 'Application status overridden by administrator.', type: 'success' });
      setSelectedApp(null);
      fetchApps();
    } catch (err) {
      setToast({ message: err.message || 'Override failed.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const statuses = [
    { label: 'All Submissions', val: '' },
    { label: 'Pending', val: 'pending' },
    { label: 'Approved', val: 'approved' },
    { label: 'Completed', val: 'completed' },
    { label: 'Rejected', val: 'rejected' },
  ];

  return (
    <div className="animate-fade">
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />

      <div className="portal-page-header">
        <div>
          <h1 className="portal-page-title">Global Applications Audit</h1>
          <p className="portal-page-subtitle">
            Complete institutional log of all internship applications submitted across the system.
          </p>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', flexWrap: 'wrap' }}>
        {statuses.map(st => (
          <button
            key={st.val}
            type="button"
            onClick={() => setFilter(st.val)}
            className={`btn btn-sm ${filter === st.val ? 'btn-dark' : 'btn-secondary'}`}
            style={{ borderRadius: 'var(--radius-full)' }}
          >
            {st.label}
          </button>
        ))}
      </div>

      <div className="surface-card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: '24px' }}>
            <TableSkeleton rows={6} columns={7} />
          </div>
        ) : applications.length === 0 ? (
          <div style={{ padding: '40px 20px' }}>
            <EmptyState
              title="No Applications Recorded"
              description="No applications match the current status filter."
              actionLabel="Show All Submissions"
              onAction={() => setFilter('')}
              icon="file-text"
            />
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Candidate</th>
                  <th scope="col">Opportunity</th>
                  <th scope="col">Company</th>
                  <th scope="col">College / Roll</th>
                  <th scope="col">Applied Date</th>
                  <th scope="col">Status</th>
                  <th scope="col">Administrative Override</th>
                </tr>
              </thead>
              <tbody>
                {applications.map(app => (
                  <tr key={app.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{app.student_name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>{app.student_email}</div>
                    </td>
                    <td style={{ fontWeight: 500 }}>{app.internship_title}</td>
                    <td>{app.company_name}</td>
                    <td>
                      <div>{app.college || 'N/A'}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>{app.roll_no || 'N/A'}</div>
                    </td>
                    <td>{app.applied_at ? new Date(app.applied_at).toLocaleDateString() : 'N/A'}</td>
                    <td><Badge status={app.status} /></td>
                    <td>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedApp(app);
                          setOverrideStatus(app.status);
                        }}
                        className="btn btn-secondary btn-sm"
                      >
                        Override Status
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Override Modal */}
      <Modal
        isOpen={Boolean(selectedApp)}
        onClose={() => setSelectedApp(null)}
        title="Administrative Status Override"
        footer={
          <>
            <button type="button" onClick={() => setSelectedApp(null)} className="btn btn-secondary btn-md">
              Cancel
            </button>
            <button type="button" onClick={handleOverrideSubmit} disabled={saving} className="btn btn-primary btn-md">
              {saving ? 'Saving...' : 'Confirm Override'}
            </button>
          </>
        }
      >
        <div>
          <p style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', marginBottom: '16px', lineHeight: 1.6 }}>
            Override status for candidate <strong>{selectedApp?.student_name}</strong> applying for <strong>{selectedApp?.internship_title}</strong> at <strong>{selectedApp?.company_name}</strong>.
          </p>

          <div className="form-group">
            <label htmlFor="override-status-select" className="form-label">New Application Status</label>
            <select
              id="override-status-select"
              value={overrideStatus}
              onChange={(e) => setOverrideStatus(e.target.value)}
              className="form-select"
            >
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="completed">Completed</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </div>
      </Modal>
    </div>
  );
}
