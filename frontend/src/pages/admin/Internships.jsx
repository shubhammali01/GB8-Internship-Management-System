import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import Badge from '../../components/Badge';
import Toast from '../../components/Toast';
import EmptyState from '../../components/EmptyState';
import { TableSkeleton } from '../../components/Skeleton';

export default function AdminInternships() {
  const [internships, setInternships] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const fetchInternships = async () => {
    try {
      setLoading(true);
      const data = await api.getAdminInternships();
      setInternships(data.internships || []);
    } catch {
      setToast({ message: 'Failed to load internships oversight.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInternships();
  }, []);

  const handleToggle = async (id) => {
    try {
      const res = await api.toggleInternshipStatus(id);
      setToast({ message: res.message, type: 'success' });
      fetchInternships();
    } catch (err) {
      setToast({ message: err.message || 'Action failed.', type: 'error' });
    }
  };

  const filtered = internships.filter(i =>
    (i.title || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (i.company_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (i.category || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="animate-fade">
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />

      <div className="portal-page-header">
        <div>
          <h1 className="portal-page-title">Internships Oversight</h1>
          <p className="portal-page-subtitle">
            Global monitoring of all corporate opportunities posted across the platform.
          </p>
        </div>
      </div>

      <div className="surface-card" style={{ padding: '16px 20px', marginBottom: '24px' }}>
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search by title, company, or category..."
          className="form-input"
          style={{ maxWidth: '400px' }}
          aria-label="Search internship postings"
        />
      </div>

      <div className="surface-card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: '24px' }}>
            <TableSkeleton rows={6} columns={7} />
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: '40px 20px' }}>
            <EmptyState
              title="No Opportunities Found"
              description={searchTerm ? `No listings match "${searchTerm}".` : "No internship opportunities posted."}
              actionLabel={searchTerm ? "Clear Search" : undefined}
              onAction={searchTerm ? () => setSearchTerm('') : undefined}
              icon="briefcase"
            />
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Opportunity Title</th>
                  <th scope="col">Company</th>
                  <th scope="col">Category</th>
                  <th scope="col">Location</th>
                  <th scope="col">Submissions</th>
                  <th scope="col">Listing Status</th>
                  <th scope="col">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(item => (
                  <tr key={item.id}>
                    <td style={{ fontWeight: 600 }}>{item.title}</td>
                    <td>{item.company_name}</td>
                    <td>{item.category || 'Software Development'}</td>
                    <td>{item.location || 'Remote'}</td>
                    <td><strong>{item.app_count || 0}</strong> applicants</td>
                    <td><Badge status={item.status} /></td>
                    <td>
                      <button
                        type="button"
                        onClick={() => handleToggle(item.id)}
                        className="btn btn-secondary btn-sm"
                      >
                        {item.status === 'active' ? 'Deactivate' : 'Activate'}
                      </button>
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
