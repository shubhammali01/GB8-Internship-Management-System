import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { api } from '../../services/api';
import Toast from '../../components/Toast';

export default function CreateInternship() {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    skills: '',
    category: 'Software Development',
    duration: '3 Months',
    location: 'Remote',
    stipend: '₹15,000 / month',
    openings: 2,
    start_date: '',
    end_date: '',
    application_deadline: '',
  });

  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState({ message: '', type: 'success' });
  const navigate = useNavigate();

  const categories = [
    'Software Development',
    'Data & AI',
    'Design',
    'Business & Marketing',
    'Cybersecurity',
    'Cloud & DevOps'
  ];

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title || !formData.description) {
      setToast({ message: 'Title and description are required.', type: 'error' });
      return;
    }

    try {
      setLoading(true);
      await api.createCompanyInternship(formData);
      setToast({ message: 'Internship listing created successfully!', type: 'success' });
      setTimeout(() => {
        navigate('/company/internships');
      }, 1000);
    } catch (err) {
      setToast({ message: err.message || 'Failed to create internship.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-fade">
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />

      <div className="portal-page-header">
        <div>
          <h1 className="portal-page-title">Post New Internship</h1>
          <p className="portal-page-subtitle">
            Publish an opportunity to the student catalog with role requirements, deadlines, and learning outcomes.
          </p>
        </div>

        <Link to="/company/internships" className="btn btn-secondary btn-sm">
          ← Cancel and Return
        </Link>
      </div>

      <div className="surface-card" style={{ maxWidth: '840px', padding: '36px' }}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="create-title" className="form-label">Position Title *</label>
            <input
              id="create-title"
              type="text"
              name="title"
              required
              value={formData.title}
              onChange={handleChange}
              className="form-input"
              placeholder="e.g. Frontend Engineer Intern (React)"
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '20px' }}>
            <div className="form-group">
              <label htmlFor="create-category" className="form-label">Job Category *</label>
              <select
                id="create-category"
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
              <label htmlFor="create-location" className="form-label">Location / Work Mode *</label>
              <input
                id="create-location"
                type="text"
                name="location"
                required
                value={formData.location}
                onChange={handleChange}
                className="form-input"
                placeholder="e.g. Remote / Bengaluru / Hybrid"
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="create-description" className="form-label">Role Description & Responsibilities *</label>
            <textarea
              id="create-description"
              name="description"
              required
              rows="5"
              value={formData.description}
              onChange={handleChange}
              className="form-textarea"
              placeholder="Detail the daily learning outcomes, project scope, and expectations..."
            />
          </div>

          <div className="form-group">
            <label htmlFor="create-skills" className="form-label">Required Skills (Comma-separated)</label>
            <input
              id="create-skills"
              type="text"
              name="skills"
              value={formData.skills}
              onChange={handleChange}
              className="form-input"
              placeholder="e.g. React, JavaScript, REST APIs, Git"
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '20px' }}>
            <div className="form-group">
              <label htmlFor="create-stipend" className="form-label">Stipend</label>
              <input
                id="create-stipend"
                type="text"
                name="stipend"
                value={formData.stipend}
                onChange={handleChange}
                className="form-input"
                placeholder="e.g. ₹15,000 / mo or Unpaid"
              />
            </div>

            <div className="form-group">
              <label htmlFor="create-duration" className="form-label">Duration</label>
              <input
                id="create-duration"
                type="text"
                name="duration"
                value={formData.duration}
                onChange={handleChange}
                className="form-input"
                placeholder="e.g. 3 Months / 6 Months"
              />
            </div>

            <div className="form-group">
              <label htmlFor="create-openings" className="form-label">Open Positions</label>
              <input
                id="create-openings"
                type="number"
                min="1"
                name="openings"
                value={formData.openings}
                onChange={handleChange}
                className="form-input"
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
            <div className="form-group">
              <label htmlFor="create-deadline" className="form-label">Application Deadline</label>
              <input
                id="create-deadline"
                type="date"
                name="application_deadline"
                value={formData.application_deadline}
                onChange={handleChange}
                className="form-input"
              />
            </div>

            <div className="form-group">
              <label htmlFor="create-start" className="form-label">Anticipated Start Date</label>
              <input
                id="create-start"
                type="date"
                name="start_date"
                value={formData.start_date}
                onChange={handleChange}
                className="form-input"
              />
            </div>

            <div className="form-group">
              <label htmlFor="create-end" className="form-label">Anticipated End Date</label>
              <input
                id="create-end"
                type="date"
                name="end_date"
                value={formData.end_date}
                onChange={handleChange}
                className="form-input"
              />
            </div>
          </div>

          <div style={{ display: 'flex', gap: '12px', marginTop: '24px', flexWrap: 'wrap' }}>
            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary btn-lg"
            >
              {loading ? 'Publishing...' : 'Publish Internship Opportunity'}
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
