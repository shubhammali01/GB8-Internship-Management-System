import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../../services/api';
import InternshipCard from '../../components/InternshipCard';
import Modal from '../../components/Modal';
import Toast from '../../components/Toast';
import EmptyState from '../../components/EmptyState';
import { CardSkeleton } from '../../components/Skeleton';

export default function StudentBrowse() {
  const [internships, setInternships] = useState([]);
  const [loading, setLoading] = useState(true);
  const [keyword, setKeyword] = useState('');
  const [category, setCategory] = useState('All');

  const [selectedInternship, setSelectedInternship] = useState(null);
  const [coverLetter, setCoverLetter] = useState('');
  const [applying, setApplying] = useState(false);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const categories = ['All', 'Software Development', 'Data & AI', 'Design', 'Business & Marketing'];

  const fetchListings = useCallback(async () => {
    try {
      setLoading(true);
      const params = {};
      if (keyword) params.q = keyword;
      if (category && category !== 'All') params.category = category;

      const data = await api.getStudentInternships(params);
      setInternships(data.internships || []);
    } catch {
      setToast({ message: 'Failed to fetch internships.', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [keyword, category]);

  useEffect(() => {
    fetchListings();
  }, [fetchListings]);

  const handleApplySubmit = async (e) => {
    e.preventDefault();
    if (!selectedInternship) return;

    try {
      setApplying(true);
      await api.applyInternship(selectedInternship.id, { cover_letter: coverLetter });
      setToast({ message: 'Application submitted successfully!', type: 'success' });
      setSelectedInternship(null);
      setCoverLetter('');
      fetchListings();
    } catch (err) {
      setToast({ message: err.message || 'Application failed.', type: 'error' });
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="animate-fade">
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />

      <div className="portal-page-header">
        <div>
          <h1 className="portal-page-title">Browse Internships</h1>
          <p className="portal-page-subtitle">
            Explore and apply directly using your current student profile and uploaded resume.
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="surface-card" style={{ padding: '20px', marginBottom: '32px' }}>
        <form onSubmit={(e) => { e.preventDefault(); fetchListings(); }} style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Search titles, skills, or companies..."
            className="form-input"
            style={{ flex: 1, minWidth: '240px' }}
            aria-label="Search keywords"
          />

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="form-select"
            style={{ width: '220px' }}
            aria-label="Filter by industry category"
          >
            {categories.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <button type="submit" className="btn btn-dark btn-md">
            Filter Results
          </button>
        </form>
      </div>

      {/* Listings Grid */}
      {loading ? (
        <CardSkeleton count={6} />
      ) : internships.length === 0 ? (
        <EmptyState
          title="No Internships Found"
          description="We couldn't find any positions matching your search criteria. Try adjusting your filters or search keywords."
          actionLabel="Clear Filters"
          onAction={() => { setKeyword(''); setCategory('All'); }}
          icon="search"
        />
      ) : (
        <div className="internships-grid">
          {internships.map(item => (
            <InternshipCard
              key={item.id}
              internship={item}
              hasApplied={Boolean(item.user_app_id)}
              onApply={() => setSelectedInternship(item)}
            />
          ))}
        </div>
      )}

      {/* Apply Modal */}
      <Modal
        isOpen={Boolean(selectedInternship)}
        onClose={() => setSelectedInternship(null)}
        title={`Apply to ${selectedInternship?.title || 'Internship'}`}
        footer={
          <>
            <button type="button" onClick={() => setSelectedInternship(null)} className="btn btn-secondary btn-md">
              Cancel
            </button>
            <button type="button" onClick={handleApplySubmit} disabled={applying} className="btn btn-primary btn-md">
              {applying ? 'Submitting...' : 'Confirm Submission'}
            </button>
          </>
        }
      >
        <div>
          <p style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', marginBottom: '16px', lineHeight: 1.6 }}>
            Submit an application to <strong>{selectedInternship?.company_name}</strong>. Your academic details and resume will be automatically attached to this submission.
          </p>

          <div className="form-group">
            <label htmlFor="cover-letter-input" className="form-label">Cover Letter / Note to Recruiter (Optional)</label>
            <textarea
              id="cover-letter-input"
              value={coverLetter}
              onChange={(e) => setCoverLetter(e.target.value)}
              placeholder="Highlight relevant course projects, technical interests, or reasons you are excited about this position..."
              className="form-textarea"
              rows="4"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
