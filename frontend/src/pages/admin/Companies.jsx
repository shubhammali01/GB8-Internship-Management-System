import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import Toast from '../../components/Toast';
import EmptyState from '../../components/EmptyState';
import { TableSkeleton } from '../../components/Skeleton';

export default function AdminCompanies() {
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const fetchCompanies = async () => {
    try {
      setLoading(true);
      const data = await api.getAdminCompanies();
      setCompanies(data.companies || []);
    } catch {
      setToast({ message: 'Failed to load company directory.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCompanies();
  }, []);

  const handleToggle = async (userId) => {
    try {
      const res = await api.toggleCompanyStatus(userId);
      setToast({ message: res.message, type: 'success' });
      fetchCompanies();
    } catch (err) {
      setToast({ message: err.message || 'Action failed.', type: 'error' });
    }
  };

  const filtered = companies.filter(c =>
    (c.company_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (c.industry || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (c.email || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="animate-fade">
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />

      <div className="portal-page-header">
        <div>
          <h1 className="portal-page-title">Manage Registered Companies</h1>
          <p className="portal-page-subtitle">
            Directory of verified employers, listings volume, and account activation controls.
          </p>
        </div>
      </div>

      <div className="surface-card" style={{ padding: '16px 20px', marginBottom: '24px' }}>
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search employers by company name or sector..."
          className="form-input"
          style={{ maxWidth: '400px' }}
          aria-label="Search employers directory"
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
              title="No Companies Found"
              description={searchTerm ? `No employer organizations match "${searchTerm}".` : "No registered companies in the system."}
              actionLabel={searchTerm ? "Clear Search" : undefined}
              onAction={searchTerm ? () => setSearchTerm('') : undefined}
              icon="building"
            />
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Company Name</th>
                  <th scope="col">Industry</th>
                  <th scope="col">Contact Email</th>
                  <th scope="col">Active Postings</th>
                  <th scope="col">Candidate Apps</th>
                  <th scope="col">Account Status</th>
                  <th scope="col">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(c => (
                  <tr key={c.id}>
                    <td style={{ fontWeight: 600 }}>{c.company_name}</td>
                    <td>{c.industry || 'Technology'}</td>
                    <td>{c.email}</td>
                    <td><strong>{c.listings_count || 0}</strong> posted</td>
                    <td><strong>{c.applicants_count || 0}</strong> applicants</td>
                    <td>
                      <span className={`badge ${c.is_active ? 'badge-success' : 'badge-danger'}`}>
                        {c.is_active ? 'Active' : 'Deactivated'}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        onClick={() => handleToggle(c.user_id)}
                        className="btn btn-secondary btn-sm"
                      >
                        {c.is_active ? 'Deactivate' : 'Activate'}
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
