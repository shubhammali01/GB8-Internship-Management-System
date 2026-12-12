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
  const [states, setStates] = useState([]);
  const [cities, setCities] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [keyword, setKeyword] = useState('');
  const [category, setCategory] = useState('All');
  const [selectedLocation, setSelectedLocation] = useState('');
  const [workMode, setWorkMode] = useState('');
  const [stipendType, setStipendType] = useState('');
  const [selectedState, setSelectedState] = useState('');
  const [selectedCity, setSelectedCity] = useState('');
  const [skillsFilter, setSkillsFilter] = useState('');
  const [sourceType, setSourceType] = useState('all');
  const [sourceSector, setSourceSector] = useState('');
  const [sortBy, setSortBy] = useState('latest');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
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
      if (workMode) params.work_mode = workMode;
      if (stipendType) params.stipend_type = stipendType;
      if (selectedState) params.state = selectedState;
      if (selectedCity) params.city = selectedCity;
      if (skillsFilter) params.skills = skillsFilter;
      if (sourceType && sourceType !== 'all') params.source_type = sourceType;
      if (sourceSector) params.source_sector = sourceSector;
      if (sortBy) params.sort = sortBy;
      params.page = page;
      params.per_page = 9;
      if (duration) params.duration = duration;

      const data = await api.getInternships(params);
      setInternships(data.internships || []);
      setTotalPages(data.total_pages || 1);
      setTotalCount(data.total ?? (data.internships || []).length);
      if (data.locations) setLocations(data.locations);
      if (data.states) setStates(data.states);
      if (data.cities) setCities(data.cities);
    } catch {
      setToast({ message: 'Failed to load internships.', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [keyword, category, selectedLocation, workMode, stipendType, selectedState, selectedCity, skillsFilter, sourceType, sourceSector, sortBy, page, duration]);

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
    setWorkMode('');
    setStipendType('');
    setSelectedState('');
    setSelectedCity('');
    setSkillsFilter('');
    setSourceType('all');
    setSourceSector('');
    setSortBy('latest');
    setPage(1);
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
              value={workMode}
              onChange={(e) => setWorkMode(e.target.value)}
              className="form-select"
              aria-label="Filter by work mode"
            >
              <option value="">All Work Modes</option>
              <option value="Remote">Remote</option>
              <option value="Hybrid">Hybrid</option>
              <option value="On-site">On-site</option>
            </select>

            <select
              value={stipendType}
              onChange={(e) => setStipendType(e.target.value)}
              className="form-select"
              aria-label="Filter by stipend type"
            >
              <option value="">Paid &amp; Unpaid</option>
              <option value="Paid">Paid</option>
              <option value="Unpaid">Unpaid</option>
            </select>

            <select
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              className="form-select"
              aria-label="Filter by location"
            >
              <option value="">All India (Locations)</option>
              {locations.map(loc => (
                <option key={loc} value={loc}>{loc}</option>
              ))}
            </select>

            <select
              value={selectedState}
              onChange={(e) => setSelectedState(e.target.value)}
              className="form-select"
              aria-label="Filter by state"
            >
              <option value="">All States</option>
              {states.map(st => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>

            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="form-select"
              aria-label="Filter by city"
            >
              <option value="">All Cities</option>
              {cities.map(ct => (
                <option key={ct} value={ct}>{ct}</option>
              ))}
            </select>

            <input
              type="text"
              value={skillsFilter}
              onChange={(e) => setSkillsFilter(e.target.value)}
              placeholder="Filter by skill (e.g. Python, React)"
              className="form-input"
              aria-label="Filter by skill"
            />

            <select
              value={sourceType}
              onChange={(e) => { setSourceType(e.target.value); setPage(1); }}
              className="form-select"
              aria-label="Filter by source"
            >
              <option value="all">All Sources</option>
              <option value="external">External Verified (SWAYAM Plus)</option>
              <option value="internal">GB8 Partner Companies</option>
            </select>

            <select
              value={sourceSector}
              onChange={(e) => { setSourceSector(e.target.value); setPage(1); }}
              className="form-select"
              aria-label="Filter by government or private"
            >
              <option value="">Government &amp; Private</option>
              <option value="Government">Government / Official</option>
              <option value="Private">Private Companies</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => { setSortBy(e.target.value); setPage(1); }}
              className="form-select"
              aria-label="Sort opportunities"
            >
              <option value="latest">Sort: Latest</option>
              <option value="deadline">Sort: Earliest Deadline</option>
              <option value="stipend_high">Sort: Highest Stipend</option>
            </select>

            <select
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              className="form-select"
              aria-label="Filter by duration"
            >
              <option value="">Any Duration</option>
              <option value="3 Months">3 Months</option>
              <option value="4 Months">4 Months</option>
              <option value="6 Months">6 Months</option>
              <option value="12 Months">12 Months</option>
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
          <>
            <div style={{ marginBottom: '16px', fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>
              Showing <strong>{internships.length}</strong> of <strong>{totalCount}</strong> verified opportunities
            </div>
            <div className="internships-grid">
              {internships.map(internship => (
                <InternshipCard
                  key={internship.listing_key || internship.id}
                  internship={internship}
                  onApply={handleApplyClick}
                />
              ))}
            </div>
            {totalPages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '12px', marginTop: '36px' }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={page <= 1}
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                >
                  ← Previous
                </button>
                <span style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>
                  Page <strong>{page}</strong> of <strong>{totalPages}</strong>
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                >
                  Next →
                </button>
              </div>
            )}
          </>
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
