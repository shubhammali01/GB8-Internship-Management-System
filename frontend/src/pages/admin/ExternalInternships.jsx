import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../../services/api';
import Badge from '../../components/Badge';
import Modal from '../../components/Modal';
import StatCard from '../../components/StatCard';
import Toast from '../../components/Toast';
import EmptyState from '../../components/EmptyState';
import Skeleton from '../../components/Skeleton';

export default function ExternalInternships() {
  const [listings, setListings] = useState([]);
  const [importLogs, setImportLogs] = useState([]);
  const [summary, setSummary] = useState(null);
  const [customUrl, setCustomUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const [approvalFilter, setApprovalFilter] = useState('');
  const [editingItem, setEditingItem] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const fetchExternal = useCallback(async () => {
    try {
      setLoading(true);
      const params = {};
      if (approvalFilter) params.approval_status = approvalFilter;
      const data = await api.getAdminExternalInternships(params);
      setListings(data.external_internships || []);
      setImportLogs(data.import_logs || []);
      setSummary(data.summary || null);
    } catch {
      setToast({ message: 'Failed to load external internships.', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [approvalFilter]);

  useEffect(() => {
    fetchExternal();
  }, [fetchExternal]);

  const handleImportNow = async () => {
    try {
      setImporting(true);
      const res = await api.importExternalInternships({ live_verify: true });
      setToast({ message: res.message || 'External listings imported.', type: 'success' });
      fetchExternal();
    } catch (err) {
      setToast({ message: err.message || 'Import failed.', type: 'error' });
    } finally {
      setImporting(false);
    }
  };

  const handleApprove = async (id) => {
    try {
      const res = await api.approveExternalInternship(id);
      setToast({ message: res.message, type: 'success' });
      fetchExternal();
    } catch (err) {
      setToast({ message: err.message || 'Failed to approve.', type: 'error' });
    }
  };

  const handleReject = async (id) => {
    try {
      const res = await api.rejectExternalInternship(id);
      setToast({ message: res.message, type: 'info' });
      fetchExternal();
    } catch (err) {
      setToast({ message: err.message || 'Failed to reject.', type: 'error' });
    }
  };

  const handleRefresh = async (id) => {
    try {
      const res = await api.refreshExternalInternship(id);
      setToast({ message: res.message, type: 'success' });
      fetchExternal();
    } catch (err) {
      setToast({ message: err.message || 'Refresh failed.', type: 'error' });
    }
  };

  const handleStatusChange = async (id, listing_status) => {
    try {
      const res = await api.setExternalListingStatus(id, { listing_status });
      setToast({ message: res.message, type: 'success' });
      fetchExternal();
    } catch (err) {
      setToast({ message: err.message || 'Status update failed.', type: 'error' });
    }
  };

  const handleImportUrl = async (e) => {
    e.preventDefault();
    if (!customUrl.trim()) return;
    try {
      setImporting(true);
      const res = await api.importExternalInternships({ url: customUrl.trim() });
      setToast({ message: res.message, type: 'success' });
      setCustomUrl('');
      fetchExternal();
    } catch (err) {
      setToast({ message: err.message || 'URL extraction failed.', type: 'error' });
    } finally {
      setImporting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      const res = await api.deleteExternalInternship(id);
      setToast({ message: res.message, type: 'info' });
      fetchExternal();
    } catch (err) {
      setToast({ message: err.message || 'Delete failed.', type: 'error' });
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingItem) return;
    try {
      setSavingEdit(true);
      await api.updateAdminExternalInternship(editingItem.id, editingItem);
      setToast({ message: 'External listing updated.', type: 'success' });
      setEditingItem(null);
      fetchExternal();
    } catch (err) {
      setToast({ message: err.message || 'Failed to update listing.', type: 'error' });
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div className="animate-fade">
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />

      <div className="portal-page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 className="portal-page-title">External Opportunities (SWAYAM Plus)</h1>
          <p className="portal-page-subtitle">
            Review, verify, approve, or update externally sourced internship listings before public display.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
          <select
            value={approvalFilter}
            onChange={(e) => setApprovalFilter(e.target.value)}
            className="form-select"
            style={{ width: '170px' }}
          >
            <option value="">All Approvals</option>
            <option value="pending">Pending Review</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>

          <button
            type="button"
            onClick={handleImportNow}
            disabled={importing}
            className="btn btn-primary btn-md"
          >
            {importing ? 'Verifying & Importing...' : 'Sync & Verify SWAYAM Plus'}
          </button>
        </div>
      </div>

      {summary && (
        <>
          <div className="kpi-grid" style={{ marginBottom: '20px' }}>
            <StatCard title="Total Imported" value={summary.total_imported || 0} icon="briefcase" color="var(--color-accent)" />
            <StatCard title="Verified & Active" value={summary.verified_count || 0} icon="check-circle" color="var(--color-success)" />
            <StatCard title="Pending Review" value={summary.pending_count || 0} icon="clock" color="var(--color-warning)" />
            <StatCard title="Expired / Failed" value={`${summary.expired_count || 0} / ${summary.failed_imports || 0}`} icon="alert-circle" color="var(--color-danger)" />
          </div>
          <div className="surface-card" style={{ padding: '16px 20px', marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <div style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>
              <strong>Last Successful Sync:</strong>{' '}
              {summary.last_successful_sync ? new Date(summary.last_successful_sync).toLocaleString() : 'Never'}
              {summary.source_counts && summary.source_counts.length > 0 && (
                <span style={{ marginLeft: '16px' }}>
                  <strong>Sources:</strong>{' '}
                  {summary.source_counts.map(sc => `${sc.source_platform} (${sc.source_type}: ${sc.count})`).join(', ')}
                </span>
              )}
            </div>
            <form onSubmit={handleImportUrl} style={{ display: 'flex', gap: '8px', flex: '1 1 320px', maxWidth: '520px' }}>
              <input
                type="url"
                value={customUrl}
                onChange={(e) => setCustomUrl(e.target.value)}
                placeholder="Paste official SWAYAM Plus URL to extract & stage..."
                className="form-input"
              />
              <button type="submit" disabled={importing} className="btn btn-secondary btn-sm">
                Import URL
              </button>
            </form>
          </div>
        </>
      )}

      {loading ? (
        <Skeleton height="240px" />
      ) : listings.length === 0 ? (
        <EmptyState
          icon="briefcase"
          title="No External Listings Imported"
          description="Click Sync & Verify SWAYAM Plus to import and verify official published opportunities."
        />
      ) : (
        <div className="table-wrapper" style={{ marginBottom: '32px' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Opportunity &amp; Employer</th>
                <th>Mode &amp; Location</th>
                <th>Stipend &amp; Duration</th>
                <th>Deadline &amp; Verified</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {listings.map(item => (
                <tr key={item.id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{item.internship_title}</div>
                    <div style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)' }}>
                      {item.employer_name} • <a href={item.source_url} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--color-accent)' }}>{item.source_platform} ↗</a>
                    </div>
                  </td>
                  <td>
                    <div>{item.work_mode || 'Unspecified'}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>{item.location || 'India'}</div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{item.stipend_display || 'Unspecified'}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>{item.duration || 'N/A'}</div>
                  </td>
                  <td>
                    <div>{item.application_deadline || 'Unspecified'}</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>
                      Verified: {item.source_verified_at ? new Date(item.source_verified_at).toLocaleDateString() : 'Never'}
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <Badge status={item.admin_approval_status} />
                      <Badge status={item.listing_status} />
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {item.admin_approval_status !== 'approved' && (
                        <button type="button" onClick={() => handleApprove(item.id)} className="btn btn-primary btn-sm">
                          Approve
                        </button>
                      )}
                      {item.admin_approval_status !== 'rejected' && (
                        <button type="button" onClick={() => handleReject(item.id)} className="btn btn-secondary btn-sm">
                          Reject
                        </button>
                      )}
                      <button type="button" onClick={() => setEditingItem({ ...item })} className="btn btn-secondary btn-sm">
                        Edit
                      </button>
                      <button type="button" onClick={() => handleRefresh(item.id)} className="btn btn-secondary btn-sm">
                        Refresh
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStatusChange(item.id, item.listing_status === 'active' ? 'closed' : 'active')}
                        className="btn btn-secondary btn-sm"
                      >
                        {item.listing_status === 'active' ? 'Close' : 'Reopen'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        className="btn btn-secondary btn-sm"
                        style={{ color: 'var(--color-danger)' }}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Import History */}
      <div className="surface-card" style={{ padding: '24px' }}>
        <h2 className="heading-3" style={{ marginBottom: '16px' }}>Import History &amp; Verification Logs</h2>
        {importLogs.length === 0 ? (
          <p style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>No import runs recorded yet.</p>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Platform</th>
                  <th>Mode</th>
                  <th>Processed</th>
                  <th>Inserted / Updated / Skipped</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {importLogs.map(log => (
                  <tr key={log.id}>
                    <td>{log.created_at ? new Date(log.created_at).toLocaleString() : '-'}</td>
                    <td>{log.source_platform}</td>
                    <td>{log.import_mode}</td>
                    <td>{log.total_processed}</td>
                    <td>{log.inserted_count} / {log.updated_count} / {log.skipped_count}</td>
                    <td><Badge status={log.status === 'success' ? 'approved' : 'pending'} text={log.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit Modal */}
      <Modal
        isOpen={Boolean(editingItem)}
        onClose={() => setEditingItem(null)}
        title="Edit Extracted External Listing"
        footer={
          <>
            <button type="button" onClick={() => setEditingItem(null)} className="btn btn-secondary btn-md">Cancel</button>
            <button type="button" onClick={handleSaveEdit} disabled={savingEdit} className="btn btn-primary btn-md">
              {savingEdit ? 'Saving...' : 'Save Changes'}
            </button>
          </>
        }
      >
        {editingItem && (
          <form onSubmit={handleSaveEdit} style={{ display: 'grid', gap: '12px' }}>
            <div className="form-group">
              <label className="form-label">Internship Title</label>
              <input
                className="form-input"
                value={editingItem.internship_title || ''}
                onChange={(e) => setEditingItem({ ...editingItem, internship_title: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Employer Name</label>
              <input
                className="form-input"
                value={editingItem.employer_name || ''}
                onChange={(e) => setEditingItem({ ...editingItem, employer_name: e.target.value })}
              />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div className="form-group">
                <label className="form-label">Work Mode</label>
                <select
                  className="form-select"
                  value={editingItem.work_mode || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, work_mode: e.target.value })}
                >
                  <option value="">Unspecified</option>
                  <option value="Remote">Remote</option>
                  <option value="Hybrid">Hybrid</option>
                  <option value="On-site">On-site</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Stipend Display</label>
                <input
                  className="form-input"
                  value={editingItem.stipend_display || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, stipend_display: e.target.value })}
                />
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div className="form-group">
                <label className="form-label">Location</label>
                <input
                  className="form-input"
                  value={editingItem.location || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, location: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Deadline (YYYY-MM-DD)</label>
                <input
                  className="form-input"
                  value={editingItem.application_deadline || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, application_deadline: e.target.value })}
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Skills</label>
              <input
                className="form-input"
                value={editingItem.skills || ''}
                onChange={(e) => setEditingItem({ ...editingItem, skills: e.target.value })}
              />
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
