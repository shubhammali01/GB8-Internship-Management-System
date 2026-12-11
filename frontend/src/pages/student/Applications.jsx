import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import Badge from '../../components/Badge';
import EmptyState from '../../components/EmptyState';
import { TableSkeleton } from '../../components/Skeleton';

export default function StudentApplications() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');

  const fetchApps = useCallback(async () => {
    try {
      setLoading(true);
      const data = await api.getStudentApplications(filter);
      setApplications(data.applications || []);
    } catch {
      // Silently catch network errors or set empty list
      setApplications([]);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    fetchApps();
  }, [fetchApps]);

  const statuses = [
    { label: 'All Applications', val: '' },
    { label: 'Under Review', val: 'pending' },
    { label: 'Approved', val: 'approved' },
    { label: 'Completed', val: 'completed' },
    { label: 'Rejected', val: 'rejected' },
  ];

  return (
    <div className="animate-fade">
      <div className="portal-page-header">
        <div>
          <h1 className="portal-page-title">My Applications</h1>
          <p className="portal-page-subtitle">
            Track the status of all your submitted internship applications in real-time.
          </p>
        </div>

        <Link to="/student/internships" className="btn btn-primary btn-md">
          + Apply for Another Position
        </Link>
      </div>

      {/* Filter Tabs */}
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

      {/* Applications Table */}
      <div className="surface-card" style={{ padding: '0', overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: '24px' }}>
            <TableSkeleton rows={5} columns={6} />
          </div>
        ) : applications.length === 0 ? (
          <div style={{ padding: '40px 20px' }}>
            <EmptyState
              title="No Applications Found"
              description={filter ? `No applications currently match the "${filter}" status filter.` : "You have not submitted any applications yet."}
              actionLabel="Discover Open Internships"
              onAction={() => window.location.assign('/student/internships')}
              icon="file-text"
            />
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Opportunity</th>
                  <th scope="col">Company</th>
                  <th scope="col">Category</th>
                  <th scope="col">Stipend</th>
                  <th scope="col">Applied On</th>
                  <th scope="col">Status</th>
                  <th scope="col">Details</th>
                </tr>
              </thead>
              <tbody>
                {applications.map(app => (
                  <tr key={app.id}>
                    <td style={{ fontWeight: 600 }}>{app.title}</td>
                    <td>{app.company_name}</td>
                    <td>{app.category || 'Engineering'}</td>
                    <td>{app.stipend || 'Unpaid'}</td>
                    <td>{app.applied_at ? new Date(app.applied_at).toLocaleDateString() : 'N/A'}</td>
                    <td>
                      <Badge status={app.status} />
                    </td>
                    <td>
                      {app.status === 'approved' || app.status === 'completed' ? (
                        <Link to="/student/my-internship" className="btn btn-secondary btn-sm">
                          View Placement →
                        </Link>
                      ) : (
                        <Link to={`/internships/${app.internship_id}`} className="btn btn-secondary btn-sm">
                          View Post
                        </Link>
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
