import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../services/api';
import InternshipCard from '../../components/InternshipCard';
import Modal from '../../components/Modal';
import Toast from '../../components/Toast';
import { CardSkeleton } from '../../components/Skeleton';
import EmptyState from '../../components/EmptyState';
import { useAuth } from '../../context/AuthContext';

export default function Internships() {
  const [internships, setInternships] = useState([]);
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [keyword, setKeyword] = useState('');
  const [category, setCategory] = useState('All');
  const [selectedLocation, setSelectedLocation] = useState('');
  const [duration, setDuration] = useState('');

  // Modal & Apply
  const [selectedInternship, setSelectedInternship] = useState(null);
  const [coverLetter, setCoverLetter] = useState('');
  const [applying, setApplying] = useState(false);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const { user, role } = useAuth();
  const navigate = useNavigate();

  const categories = ['All', 'Software Development', 'Data & AI', 'Design', 'Business & Marketing'];

  const fetchListings = useCallback(async () => {
    try {
      setLoading(true);
      const params = {};
      if (keyword) params.q = keyword;
      if (category && category !== 'All') params.category = category;
      if (selectedLocation) params.location = selectedLocation;
      if (duration) params.duration = duration;

      const data = await api.getInternships(params);
      setInternships(data.internships || []);
      if (data.locations) setLocations(data.locations);
    } catch {
      setToast({ message: 'Failed to load internships.', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [keyword, category, selectedLocation, duration]);

  useEffect(() => {
    fetchListings();
  }, [fetchListings]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchListings();
  };

  const handleApplyClick = (internship) => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (role !== 'student') {
      setToast({ message: 'Only registered students can apply for internships.', type: 'error' });
      return;
    }
    setSelectedInternship(internship);
  };

  const handleApplySubmit = async (e) => {
    e.preventDefault();
    if (!selectedInternship) return;

    try {
      setApplying(true);
      await api.applyInternship(selectedInternship.id, { cover_letter: coverLetter });
      setToast({ message: 'Your application has been submitted successfully!', type: 'success' });
      setSelectedInternship(null);
      setCoverLetter('');
    } catch (err) {
      setToast({ message: err.message || 'Failed to submit application.', type: 'error' });
    } finally {
      setApplying(false);
    }
  };

  const handleResetFilters = () => {
    setKeyword('');
    setCategory('All');
    setSelectedLocation('');
    setDuration('');
  };

  return (
    <div style={{ paddingTop: '120px', paddingBottom: '80px' }} className="animate-fade">
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />

      <div className="container">
        {/* Page Header */}
        <div className="section-header" style={{ marginBottom: '32px' }}>
          <div className="section-tag">Explore Opportunities</div>
          <h1 className="heading-1">Browse Available Internships</h1>
          <p className="body-large">
            Filter by industry, role, location, or keyword to find your ideal placement.
          </p>
        </div>

        {/* Filter Bar */}
        <div className="surface-card" style={{ padding: '20px', marginBottom: '40px' }}>
          <form
            onSubmit={handleSearchSubmit}
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '12px',
              alignItems: 'center'
            }}
          >
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Search by title, skills, company..."
              className="form-input"
              style={{ gridColumn: 'span 2' }}
            />

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="form-select"
            >
              {categories.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            <select
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              className="form-select"
            >
              <option value="">All Locations</option>
              {locations.map(loc => (
                <option key={loc} value={loc}>{loc}</option>
              ))}
            </select>

            <select
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              className="form-select"
            >
              <option value="">Any Duration</option>
              <option value="3 Months">3 Months</option>
              <option value="6 Months">6 Months</option>
            </select>

            <button type="submit" className="btn btn-dark btn-md" style={{ width: '100%' }}>
              Search
            </button>
          </form>
        </div>

        {/* Listings Grid */}
        {loading ? (
          <CardSkeleton count={6} />
        ) : internships.length === 0 ? (
          <EmptyState
            icon="search"
            title="No Internships Match Your Criteria"
            description="Try clearing filters or searching for different keywords to view open opportunities."
            actionText="Reset Filters"
            onAction={handleResetFilters}
          />
        ) : (
          <div className="internships-grid">
            {internships.map(internship => (
              <InternshipCard
                key={internship.id}
                internship={internship}
                onApply={handleApplyClick}
              />
            ))}
          </div>
        )}
      </div>

      {/* Apply Modal */}
      <Modal
        isOpen={Boolean(selectedInternship)}
        onClose={() => setSelectedInternship(null)}
        title={`Apply to ${selectedInternship?.title || 'Internship'}`}
        footer={
          <>
            <button
              type="button"
              onClick={() => setSelectedInternship(null)}
              className="btn btn-secondary btn-md"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleApplySubmit}
              disabled={applying}
              className="btn btn-primary btn-md"
            >
              {applying ? 'Submitting...' : 'Confirm Application'}
            </button>
          </>
        }
      >
        <div>
          <p style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', marginBottom: '16px' }}>
            Applying to <strong>{selectedInternship?.company_name}</strong> for <strong>{selectedInternship?.title}</strong>.
            Your academic profile, contact details, and current resume will be submitted to the employer.
          </p>

          <div className="form-group">
            <label htmlFor="cover-letter-input" className="form-label">Cover Letter / Note (Optional)</label>
            <textarea
              id="cover-letter-input"
              value={coverLetter}
              onChange={(e) => setCoverLetter(e.target.value)}
              placeholder="Briefly state your relevant skills and interest in this position..."
              className="form-textarea"
              rows="4"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
