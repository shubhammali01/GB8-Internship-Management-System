import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, getUploadUrl } from '../../services/api';
import Badge from '../../components/Badge';
import Modal from '../../components/Modal';
import Toast from '../../components/Toast';
import EmptyState from '../../components/EmptyState';
import { TableSkeleton } from '../../components/Skeleton';
import Icon from '../../components/Icons';

export default function CompanyApplications() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [applications, setApplications] = useState([]);
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const internshipId = searchParams.get('internship_id') || '';
  const status = searchParams.get('status') || '';

  // Action Modals
  const [selectedApp, setSelectedApp] = useState(null);
  const [actionType, setActionType] = useState(null); // 'approve' or 'reject'
  const [rejectionReason, setRejectionReason] = useState('');
  const [processing, setProcessing] = useState(false);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const fetchApps = useCallback(async () => {
    try {
      setLoading(true);
      const params = {};
      if (internshipId) params.internship_id = internshipId;
      if (status) params.status = status;

      const data = await api.getCompanyApplications(params);
      setApplications(data.applications || []);
      setListings(data.listings || []);
    } catch {
      setToast({ message: 'Failed to load candidate applications.', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [internshipId, status]);

  useEffect(() => {
    fetchApps();
  }, [fetchApps]);

  const handleFilterChange = (key, val) => {
    const params = new URLSearchParams(searchParams);
    if (val) params.set(key, val);
    else params.delete(key);
    setSearchParams(params);
  };

  const openActionModal = (app, type) => {
    setSelectedApp(app);
    setActionType(type);
    setRejectionReason('');
  };

  const handleActionConfirm = async () => {
    if (!selectedApp || !actionType) return;
    try {
      setProcessing(true);
      const payload = {
        status: actionType === 'approve' ? 'approved' : 'rejected',
        rejection_reason: rejectionReason
      };
      await api.updateApplicationStatus(selectedApp.id, payload);
      setToast({
        message: `Candidate application marked as ${actionType === 'approve' ? 'Approved' : 'Rejected'}.`,
        type: 'success'
      });
      setSelectedApp(null);
      fetchApps();
    } catch (err) {
      setToast({ message: err.message || 'Action failed.', type: 'error' });
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="animate-fade">
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />

      <div className="portal-page-header">
        <div>
          <h1 className="portal-page-title">Candidate Pipeline Review</h1>
          <p className="portal-page-subtitle">
            Evaluate applicant resumes, academic background, and advance candidates into placements.
          </p>
        </div>
      </div>

      {/* Filter Strip */}
      <div className="surface-card" style={{ padding: '20px', marginBottom: '28px' }}>
        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'center' }}>
          <select
            value={internshipId}
            onChange={(e) => handleFilterChange('internship_id', e.target.value)}
            className="form-select"
            style={{ minWidth: '260px' }}
            aria-label="Filter by internship listing"
          >
            <option value="">All Opportunity Listings</option>
            {listings.map(l => (
              <option key={l.id} value={l.id}>{l.title}</option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => handleFilterChange('status', e.target.value)}
            className="form-select"
            style={{ width: '180px' }}
            aria-label="Filter by application status"
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending Review</option>
            <option value="approved">Approved</option>
            <option value="completed">Completed</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="surface-card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: '24px' }}>
            <TableSkeleton rows={5} columns={7} />
          </div>
        ) : applications.length === 0 ? (
          <div style={{ padding: '40px 20px' }}>
            <EmptyState
              title="No Candidates Found"
              description="No applications match your selected filters. Try choosing a different listing or status."
              actionLabel="Reset Filters"
              onAction={() => setSearchParams({})}
              icon="users"
            />
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Candidate</th>
                  <th scope="col">Applied For</th>
                  <th scope="col">Academic Background</th>
                  <th scope="col">Resume</th>
                  <th scope="col">Applied Date</th>
                  <th scope="col">Status</th>
                  <th scope="col">Evaluation Actions</th>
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
                    <td>
                      <div>{app.college || 'N/A'}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>
                        {app.course || 'Degree'} • {app.roll_no || 'No roll'}
                      </div>
                    </td>
                    <td>
                      {app.resume ? (
                        <a
                          href={getUploadUrl('resumes', app.resume)}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-secondary btn-sm"
                          style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                        >
                          <Icon name="file-text" size={14} /> View PDF
                        </a>
                      ) : (
                        <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>No file</span>
                      )}
                    </td>
                    <td>{app.applied_at ? new Date(app.applied_at).toLocaleDateString() : 'N/A'}</td>
                    <td><Badge status={app.status} /></td>
                    <td>
                      {app.status === 'pending' ? (
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button
                            type="button"
                            onClick={() => openActionModal(app, 'approve')}
                            className="btn btn-primary btn-sm"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => openActionModal(app, 'reject')}
                            className="btn btn-secondary btn-sm"
                            style={{ color: 'var(--color-danger)' }}
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)' }}>
                          Decision finalized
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

      {/* Approve / Reject Modal */}
      <Modal
        isOpen={Boolean(selectedApp)}
        onClose={() => setSelectedApp(null)}
        title={actionType === 'approve' ? 'Approve Candidate for Internship' : 'Reject Candidate Application'}
        footer={
          <>
            <button type="button" onClick={() => setSelectedApp(null)} className="btn btn-secondary btn-md">
              Cancel
            </button>
            <button
              type="button"
              onClick={handleActionConfirm}
              disabled={processing}
              className={`btn btn-md ${actionType === 'approve' ? 'btn-primary' : 'btn-danger'}`}
            >
              {processing ? 'Processing...' : actionType === 'approve' ? 'Confirm Approval' : 'Confirm Rejection'}
            </button>
          </>
        }
      >
        <div>
          {actionType === 'approve' ? (
            <p style={{ fontSize: '0.9375rem', lineHeight: 1.6, color: 'var(--color-text)' }}>
              Are you sure you want to approve <strong>{selectedApp?.student_name}</strong> for the <strong>{selectedApp?.internship_title}</strong> position?
              <br /><br />
              Approving will automatically generate an ongoing placement record in the student's portal and send an acceptance notification.
            </p>
          ) : (
            <div>
              <p style={{ fontSize: '0.9375rem', lineHeight: 1.6, color: 'var(--color-text)', marginBottom: '16px' }}>
                Are you sure you want to reject the application from <strong>{selectedApp?.student_name}</strong>?
              </p>
              <div className="form-group">
                <label htmlFor="rejection-reason" className="form-label">Rejection Reason / Feedback (Optional)</label>
                <textarea
                  id="rejection-reason"
                  rows="3"
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="e.g. Position filled or missing prerequisite technology experience..."
                  className="form-textarea"
                />
              </div>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
