import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../services/api';
import InternshipCard from '../../components/InternshipCard';
import Modal from '../../components/Modal';
import Toast from '../../components/Toast';
import { CardSkeleton } from '../../components/Skeleton';
import EmptyState from '../../components/EmptyState';
import { useAuth } from '../../context/AuthContext';

export default function Home() {
  const [stats, setStats] = useState({ students: 0, companies: 0, internships: 0, applications: 0, placements: 0 });
  const [companies, setCompanies] = useState([]);
  const [featuredInternships, setFeaturedInternships] = useState([]);
  const [loadingInternships, setLoadingInternships] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedInternship, setSelectedInternship] = useState(null);
  const [coverLetter, setCoverLetter] = useState('');
  const [toast, setToast] = useState({ message: '', type: 'success' });
  const [applying, setApplying] = useState(false);

  const { user, role } = useAuth();
  const navigate = useNavigate();

  const categories = ['All', 'Software Development', 'Data & AI', 'Design', 'Business & Marketing'];

  useEffect(() => {
    let isMounted = true;
    api.getStats()
      .then(data => { if (isMounted) setStats(data); })
      .catch(() => {});

    api.getCompanies()
      .then(data => { if (isMounted) setCompanies(data.companies || []); })
      .catch(() => {});

    return () => { isMounted = false; };
  }, []);

  useEffect(() => {
    let isMounted = true;
    setLoadingInternships(true);
    const params = selectedCategory !== 'All' ? { category: selectedCategory, limit: 6 } : { limit: 6 };
    api.getInternships(params)
      .then(data => {
        if (isMounted) {
          setFeaturedInternships(data.internships || []);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (isMounted) setLoadingInternships(false);
      });

    return () => { isMounted = false; };
  }, [selectedCategory]);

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

  return (
    <div className="home-page animate-fade">
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />

      {/* 1. Hero Section */}
      <section className="hero-section">
        <div className="container">
          <div className="hero-pill-badge">
            <span className="hero-pill-dot" />
            <span>Centralized Internship Management Platform</span>
          </div>

          <h1 className="heading-display hero-title">
            Where Ambition <br />
            Meets Opportunity. <br />
            <span className="hero-title-accent">Seamlessly.</span>
          </h1>

          <p className="hero-subtitle">
            A centralized, enterprise-grade platform connecting students, companies, and academic administrators throughout the complete internship lifecycle.
          </p>

          <div className="hero-cta-group">
            <Link to="/internships" className="btn-hero-primary">
              Browse Internships →
            </Link>
            <Link to="/register" className="btn-hero-secondary">
              Create Free Account
            </Link>
          </div>

          {/* 2. Product Preview */}
          <div className="product-preview-container">
            <div className="preview-window">
              <div className="preview-topbar">
                <div className="preview-dot preview-dot-red" />
                <div className="preview-dot preview-dot-amber" />
                <div className="preview-dot preview-dot-green" />
                <span style={{ fontSize: '0.75rem', color: '#9CA3AF', marginLeft: '12px' }}>
                  gb8-ims.internal/student/dashboard
                </span>
              </div>

              <div className="preview-body">
                {/* Mock Sidebar */}
                <div style={{ background: '#FAFAFA', borderRadius: '10px', padding: '16px', border: '1px solid #E5E7EB' }}>
                  <div style={{ fontWeight: 800, fontSize: '0.875rem', marginBottom: '16px', color: '#111827' }}>GB8 IMS</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.8125rem' }}>
                    <div style={{ padding: '6px 10px', background: 'rgba(37,99,235,0.08)', color: '#2563EB', borderRadius: '6px', fontWeight: 600 }}>Dashboard</div>
                    <div style={{ padding: '6px 10px', color: '#6B7280' }}>Internships</div>
                    <div style={{ padding: '6px 10px', color: '#6B7280' }}>Applications</div>
                    <div style={{ padding: '6px 10px', color: '#6B7280' }}>Placement Record</div>
                    <div style={{ padding: '6px 10px', color: '#6B7280' }}>Certificate</div>
                  </div>
                </div>

                {/* Mock Dashboard Body */}
                <div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', marginBottom: '16px' }}>
                    <div style={{ padding: '14px', background: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: '8px' }}>
                      <span style={{ fontSize: '0.7rem', color: '#6B7280', textTransform: 'uppercase' }}>Applications</span>
                      <div style={{ fontSize: '1.5rem', fontWeight: 800 }}>{stats.applications ?? 0}</div>
                    </div>
                    <div style={{ padding: '14px', background: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: '8px' }}>
                      <span style={{ fontSize: '0.7rem', color: '#6B7280', textTransform: 'uppercase' }}>Approved</span>
                      <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#10B981' }}>{stats.placements ?? 0}</div>
                    </div>
                    <div style={{ padding: '14px', background: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: '8px' }}>
                      <span style={{ fontSize: '0.7rem', color: '#6B7280', textTransform: 'uppercase' }}>Active Listings</span>
                      <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#2563EB' }}>{stats.internships ?? 0}</div>
                    </div>
                  </div>

                  <div style={{ padding: '16px', background: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: '8px' }}>
                    <div style={{ fontSize: '0.8125rem', fontWeight: 700, marginBottom: '8px' }}>Active Placement: TechNova Solutions</div>
                    <div style={{ fontSize: '0.75rem', color: '#6B7280' }}>Full Stack Engineer Intern • Ongoing • Certificate Pending Completion</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Real Database Statistics Strip */}
      <section className="stats-strip">
        <div className="container">
          <div className="stats-grid">
            <div className="stat-item">
              <div className="stat-num">{stats.students || 0}</div>
              <div className="stat-label">Registered Students</div>
            </div>
            <div className="stat-item">
              <div className="stat-num">{stats.companies || 0}</div>
              <div className="stat-label">Hiring Companies</div>
            </div>
            <div className="stat-item">
              <div className="stat-num">{stats.internships || 0}</div>
              <div className="stat-label">Active Internships</div>
            </div>
            <div className="stat-item">
              <div className="stat-num">{stats.applications || 0}</div>
              <div className="stat-label">Total Applications</div>
            </div>
            <div className="stat-item">
              <div className="stat-num">{stats.placements || 0}</div>
              <div className="stat-label">Confirmed Placements</div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Company Trust Strip */}
      <section className="companies-section">
        <div className="container">
          <div className="companies-label">Sample Hiring Partners & Participating Organizations</div>
          <div className="companies-row">
            {companies.slice(0, 8).map(comp => (
              <div key={comp.id} className="company-logo-badge">
                <img
                  src={`/companies/${comp.company_name.toLowerCase().split(' ')[0]}.svg`}
                  alt={comp.company_name}
                  className="company-logo-icon"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = '/companies/technova.svg';
                  }}
                />
                <span className="company-logo-text">{comp.company_name}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Featured Internships & Category Filtering */}
      <section style={{ padding: '80px 0' }}>
        <div className="container">
          <div className="section-header">
            <div className="section-tag">Explore Opportunities</div>
            <h2 className="heading-1">Featured Internships</h2>
            <p className="body-large">
              Discover verified opportunities across premier technology and business sectors.
            </p>
          </div>

          <div className="category-strip">
            {categories.map(cat => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`category-pill ${selectedCategory === cat ? 'active' : ''}`}
              >
                {cat}
              </button>
            ))}
          </div>

          {loadingInternships ? (
            <CardSkeleton count={6} />
          ) : featuredInternships.length === 0 ? (
            <EmptyState
              icon="search"
              title="No internships found in this category"
              description="Check back soon or explore other industry categories."
              actionText="View All Internships"
              onAction={() => setSelectedCategory('All')}
            />
          ) : (
            <div className="internships-grid">
              {featuredInternships.map(internship => (
                <InternshipCard
                  key={internship.id}
                  internship={internship}
                  onApply={handleApplyClick}
                />
              ))}
            </div>
          )}

          <div style={{ textAlign: 'center', marginTop: '48px' }}>
            <Link to="/internships" className="btn btn-secondary btn-lg">
              View All {stats.internships ? `${stats.internships} ` : ''}Internships →
            </Link>
          </div>
        </div>
      </section>

      {/* 6. How GB8 Works */}
      <section className="workflow-section">
        <div className="container">
          <div className="section-header">
            <div className="section-tag">End-to-End Workflow</div>
            <h2 className="heading-1">How GB8 Works</h2>
            <p className="body-large">
              A transparent, structured four-step journey from application to verified certification.
            </p>
          </div>

          <div className="workflow-steps-grid">
            <div className="step-card">
              <div className="step-num">01</div>
              <h3 className="step-title">Profile & Resume</h3>
              <p className="step-desc">
                Register as a student, build your academic profile, specify skills, and upload your verified PDF resume.
              </p>
            </div>
            <div className="step-card">
              <div className="step-num">02</div>
              <h3 className="step-title">Discover & Apply</h3>
              <p className="step-desc">
                Browse verified company listings, filter by category and location, and submit targeted applications.
              </p>
            </div>
            <div className="step-card">
              <div className="step-num">03</div>
              <h3 className="step-title">Review & Selection</h3>
              <p className="step-desc">
                Employers review candidate profiles and resumes. On approval, an official placement record is created.
              </p>
            </div>
            <div className="step-card">
              <div className="step-num">04</div>
              <h3 className="step-title">Completion & Cert</h3>
              <p className="step-desc">
                Upon internship completion, the employer marks completion and an official verifiable certificate is issued.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Dark SaaS CTA */}
      <section className="container">
        <div className="dark-cta-section">
          <div className="dark-cta-content">
            <h2 className="dark-cta-title">Ready to Begin Your Internship Journey?</h2>
            <p className="dark-cta-subtitle">
              Join students and employers collaborating on the GB8 Internship Management System.
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', flexWrap: 'wrap' }}>
              <Link to="/register" className="btn btn-primary btn-lg" style={{ borderRadius: 'var(--radius-full)' }}>
                Create Student Account
              </Link>
              <Link to="/login" className="btn btn-secondary btn-lg" style={{ borderRadius: 'var(--radius-full)', background: 'transparent', color: '#FFFFFF', borderColor: 'rgba(255,255,255,0.2)' }}>
                Employer Sign In
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Application Modal */}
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
            <label htmlFor="modal-cover-letter" className="form-label">Cover Letter / Note (Optional)</label>
            <textarea
              id="modal-cover-letter"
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
