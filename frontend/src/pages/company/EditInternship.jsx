import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '../../services/api';
import Toast from '../../components/Toast';

export default function EditInternship() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    skills: '',
    category: 'Software Development',
    duration: '',
    location: '',
    stipend: '',
    openings: 1,
    start_date: '',
    end_date: '',
    application_deadline: '',
    status: 'active'
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const categories = [
    'Software Development',
    'Data & AI',
    'Design',
    'Business & Marketing',
    'Cybersecurity',
    'Cloud & DevOps'
  ];

  useEffect(() => {
    let isMounted = true;
    api.getCompanyInternship(id)
      .then(res => {
        if (!isMounted) return;
        const item = res.internship;
        setFormData({
          title: item.title || '',
          description: item.description || '',
          skills: item.skills || '',
          category: item.category || 'Software Development',
          duration: item.duration || '',
          location: item.location || '',
          stipend: item.stipend || '',
          openings: item.openings || 1,
          start_date: item.start_date ? item.start_date.split('T')[0] : '',
          end_date: item.end_date ? item.end_date.split('T')[0] : '',
          application_deadline: item.application_deadline ? item.application_deadline.split('T')[0] : '',
          status: item.status || 'active'
        });
      })
      .catch(() => setToast({ message: 'Failed to load internship.', type: 'error' }))
      .finally(() => {
        if (isMounted) setLoading(false);
      });
    return () => { isMounted = false; };
  }, [id]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      await api.updateCompanyInternship(id, formData);
      setToast({ message: 'Internship updated successfully!', type: 'success' });
      setTimeout(() => navigate('/company/internships'), 1000);
    } catch (err) {
      setToast({ message: err.message || 'Failed to update internship.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '60px 0' }}>
        <div style={{ width: 32, height: 32, border: '3px solid var(--color-border)', borderTopColor: 'var(--color-accent)', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 12px' }} />
        <p style={{ color: 'var(--color-text-secondary)' }}>Loading opportunity data...</p>
      </div>
    );
  }

  return (
    <div className="animate-fade">
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />

      <div className="portal-page-header">
        <div>
          <h1 className="portal-page-title">Edit Internship Listing</h1>
          <p className="portal-page-subtitle">
            Update opportunity details or toggle active/inactive status.
          </p>
        </div>

        <Link to="/company/internships" className="btn btn-secondary btn-sm">
          ← Cancel
        </Link>
      </div>

      <div className="surface-card" style={{ maxWidth: '840px', padding: '36px' }}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="edit-title" className="form-label">Position Title</label>
            <input
              id="edit-title"
              type="text"
              name="title"
              required
              value={formData.title}
              onChange={handleChange}
              className="form-input"
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
            <div className="form-group">
              <label htmlFor="edit-category" className="form-label">Job Category</label>
              <select
                id="edit-category"
                name="category"
                value={formData.category}
                onChange={handleChange}
                className="form-select"
              >
                {categories.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="edit-status" className="form-label">Listing Status</label>
              <select
                id="edit-status"
                name="status"
                value={formData.status}
                onChange={handleChange}
                className="form-select"
              >
                <option value="active">Active (Visible)</option>
                <option value="inactive">Inactive (Hidden)</option>
                <option value="completed">Completed (Archived)</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="edit-location" className="form-label">Location / Mode</label>
              <input
                id="edit-location"
                type="text"
                name="location"
                value={formData.location}
                onChange={handleChange}
                className="form-input"
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="edit-desc" className="form-label">Role Description</label>
            <textarea
              id="edit-desc"
              name="description"
              required
              rows="5"
              value={formData.description}
              onChange={handleChange}
              className="form-textarea"
            />
          </div>

          <div className="form-group">
            <label htmlFor="edit-skills" className="form-label">Required Skills</label>
            <input
              id="edit-skills"
              type="text"
              name="skills"
              value={formData.skills}
              onChange={handleChange}
              className="form-input"
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '20px' }}>
            <div className="form-group">
              <label htmlFor="edit-stipend" className="form-label">Stipend</label>
              <input
                id="edit-stipend"
                type="text"
                name="stipend"
                value={formData.stipend}
                onChange={handleChange}
                className="form-input"
              />
            </div>

            <div className="form-group">
              <label htmlFor="edit-duration" className="form-label">Duration</label>
              <input
                id="edit-duration"
                type="text"
                name="duration"
                value={formData.duration}
                onChange={handleChange}
                className="form-input"
              />
            </div>

            <div className="form-group">
              <label htmlFor="edit-openings" className="form-label">Openings</label>
              <input
                id="edit-openings"
                type="number"
                min="1"
                name="openings"
                value={formData.openings}
                onChange={handleChange}
                className="form-input"
              />
            </div>
          </div>

          <div style={{ display: 'flex', gap: '12px', marginTop: '24px', flexWrap: 'wrap' }}>
            <button
              type="submit"
              disabled={saving}
              className="btn btn-primary btn-lg"
            >
              {saving ? 'Saving Changes...' : 'Save Updates'}
            </button>
            <Link to="/company/internships" className="btn btn-secondary btn-lg">
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
