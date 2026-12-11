import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import Badge from '../../components/Badge';
import Toast from '../../components/Toast';
import EmptyState from '../../components/EmptyState';
import { TableSkeleton } from '../../components/Skeleton';

export default function CompanyInternships() {
  const [internships, setInternships] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const fetchListings = async () => {
    try {
      setLoading(true);
      const data = await api.getCompanyInternships();
      setInternships(data.internships || []);
    } catch {
      setToast({ message: 'Failed to load company listings.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchListings();
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to deactivate or remove this internship listing?')) return;
    try {
      const res = await api.deleteCompanyInternship(id);
      setToast({ message: res.message || 'Internship removed.', type: 'success' });
      fetchListings();
    } catch (err) {
      setToast({ message: err.message || 'Action failed.', type: 'error' });
    }
  };

  return (
    <div className="animate-fade">
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />

      <div className="portal-page-header">
        <div>
          <h1 className="portal-page-title">Manage Internship Postings</h1>
          <p className="portal-page-subtitle">
            View, edit, or archive your company's active and historical internship listings.
          </p>
        </div>

        <Link to="/company/create-internship" className="btn btn-primary btn-md">
          + Post New Internship
        </Link>
      </div>

      <div className="surface-card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: '24px' }}>
            <TableSkeleton rows={5} columns={8} />
          </div>
        ) : internships.length === 0 ? (
          <div style={{ padding: '40px 20px' }}>
            <EmptyState
              title="No Internship Postings Yet"
              description="You haven't created any internship opportunities yet. Create your first posting to start receiving student applications."
              actionLabel="Create Your First Posting"
              onAction={() => window.location.assign('/company/create-internship')}
              icon="briefcase"
            />
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Title</th>
                  <th scope="col">Category</th>
                  <th scope="col">Location</th>
                  <th scope="col">Stipend</th>
                  <th scope="col">Total Apps</th>
                  <th scope="col">Pending</th>
                  <th scope="col">Status</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {internships.map(item => (
                  <tr key={item.id}>
                    <td style={{ fontWeight: 600 }}>{item.title}</td>
                    <td>{item.category || 'Software Development'}</td>
                    <td>{item.location || 'Remote'}</td>
                    <td>{item.stipend || 'Unpaid'}</td>
                    <td>
                      <Link to={`/company/applications?internship_id=${item.id}`} style={{ fontWeight: 600, color: 'var(--color-accent)' }}>
                        {item.total_apps || 0}
                      </Link>
                    </td>
                    <td>
                      <span className="badge badge-warning">{item.pending_apps || 0}</span>
                    </td>
                    <td><Badge status={item.status} /></td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <Link to={`/company/edit-internship/${item.id}`} className="btn btn-secondary btn-sm">
                          Edit
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          className="btn btn-secondary btn-sm"
                          style={{ color: 'var(--color-danger)' }}
                        >
                          Remove
                        </button>
                      </div>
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
