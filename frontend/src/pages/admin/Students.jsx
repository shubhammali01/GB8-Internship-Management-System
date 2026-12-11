import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import Toast from '../../components/Toast';
import EmptyState from '../../components/EmptyState';
import { TableSkeleton } from '../../components/Skeleton';

export default function AdminStudents() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const fetchStudents = async () => {
    try {
      setLoading(true);
      const data = await api.getAdminStudents();
      setStudents(data.students || []);
    } catch {
      setToast({ message: 'Failed to load student accounts.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, []);

  const handleToggle = async (userId) => {
    try {
      const res = await api.toggleStudentStatus(userId);
      setToast({ message: res.message, type: 'success' });
      fetchStudents();
    } catch (err) {
      setToast({ message: err.message || 'Action failed.', type: 'error' });
    }
  };

  const filtered = students.filter(s =>
    (s.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (s.college || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (s.email || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="animate-fade">
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />

      <div className="portal-page-header">
        <div>
          <h1 className="portal-page-title">Manage Registered Students</h1>
          <p className="portal-page-subtitle">
            Directory of enrolled students across participating colleges, applications, and account statuses.
          </p>
        </div>
      </div>

      <div className="surface-card" style={{ padding: '16px 20px', marginBottom: '24px' }}>
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search students by name, email, or institution..."
          className="form-input"
          style={{ maxWidth: '400px' }}
          aria-label="Search students directory"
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
              title="No Students Found"
              description={searchTerm ? `No student accounts match "${searchTerm}".` : "No registered students in the system."}
              actionLabel={searchTerm ? "Clear Search" : undefined}
              onAction={searchTerm ? () => setSearchTerm('') : undefined}
              icon="users"
            />
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Student Name</th>
                  <th scope="col">College / Course</th>
                  <th scope="col">Roll No</th>
                  <th scope="col">Submissions</th>
                  <th scope="col">Certificates</th>
                  <th scope="col">Account Status</th>
                  <th scope="col">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(s => (
                  <tr key={s.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{s.name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>{s.email}</div>
                    </td>
                    <td>
                      <div>{s.college || 'N/A'}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>{s.course || 'Degree'}</div>
                    </td>
                    <td>{s.roll_no || 'N/A'}</td>
                    <td><strong>{s.app_count || 0}</strong> applied</td>
                    <td><strong>{s.cert_count || 0}</strong> certs</td>
                    <td>
                      <span className={`badge ${s.is_active ? 'badge-success' : 'badge-danger'}`}>
                        {s.is_active ? 'Active' : 'Deactivated'}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        onClick={() => handleToggle(s.user_id)}
                        className="btn btn-secondary btn-sm"
                      >
                        {s.is_active ? 'Deactivate' : 'Activate'}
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
