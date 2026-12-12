import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import { api, getUploadUrl } from '../../services/api';
import Badge from '../../components/Badge';
import Modal from '../../components/Modal';
import Toast from '../../components/Toast';
import Icon from '../../components/Icons';
import Skeleton from '../../components/Skeleton';
import { useAuth } from '../../context/AuthContext';

export default function InternshipDetail() {
  const { id } = useParams();
  const location = useLocation();
  const isExternalRoute = location.pathname.startsWith('/internships/external/');
  const [internship, setInternship] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [coverLetter, setCoverLetter] = useState('');
  const [applying, setApplying] = useState(false);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const { user, role } = useAuth();
  const navigate = useNavigate();

  const fetchDetail = useCallback(async () => {
    try {
      setLoading(true);
      const data = isExternalRoute
        ? await api.getExternalInternshipDetail(id)
        : await api.getInternshipDetail(id);
      setInternship(data.internship);
    } catch {
      setToast({ message: 'Internship not found or expired.', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [id, isExternalRoute]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  const handleApplyClick = () => {
    if (!user) {
      navigate('/login');
      return;
    }
    setIsModalOpen(true);
  };

  const handleApplySubmit = async (e) => {
    e.preventDefault();
    try {
      setApplying(true);
      await api.applyInternship(id, { cover_letter: coverLetter });
      setToast({ message: 'Your application has been submitted successfully!', type: 'success' });
      setIsModalOpen(false);
      setCoverLetter('');
      fetchDetail();
    } catch (err) {
      setToast({ message: err.message || 'Failed to submit application.', type: 'error' });
    } finally {
      setApplying(false);
    }
  };

  if (loading) {
    return (
      <div style={{ paddingTop: '140px', paddingBottom: '100px' }} className="container">
        <div className="surface-card" style={{ padding: '36px', marginBottom: '32px' }}>
          <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
            <Skeleton width="64px" height="64px" borderRadius="12px" />
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <Skeleton width="50%" height="28px" />
              <Skeleton width="30%" height="16px" />
            </div>
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '32px' }}>
          <Skeleton height="320px" borderRadius="16px" />
          <Skeleton height="320px" borderRadius="16px" />
        </div>
      </div>
    );
  }

  if (!internship) {
    return (
      <div style={{ paddingTop: '160px', paddingBottom: '100px', textAlign: 'center' }}>
        <h2 className="heading-2">Listing Not Found</h2>
        <p style={{ color: 'var(--color-text-secondary)', marginTop: '8px', marginBottom: '24px' }}>
          This position may have closed or does not exist.
        </p>
        <Link to="/internships" className="btn btn-secondary btn-md">
          ← Return to Internships
        </Link>
      </div>
    );
  }

  const companyLogo = internship.logo
    ? getUploadUrl('logos', internship.logo)
    : `/companies/${(internship.company_name || 'technova').toLowerCase().split(' ')[0]}.svg`;

  const skillsList = (internship.skills || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);

  return (
    <div style={{ paddingTop: '130px', paddingBottom: '90px' }} className="animate-fade">
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />

      <div className="container" style={{ maxWidth: '1040px' }}>
        {/* Back Link */}
        <Link
          to="/internships"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            color: 'var(--color-text-secondary)',
            fontSize: '0.875rem',
            fontWeight: 500,
            marginBottom: '24px'
          }}
        >
          <Icon name="arrow-left" size={16} />
          <span>Back to all internships</span>
        </Link>

        {/* Header Card */}
        <div className="surface-card" style={{ padding: '36px', marginBottom: '32px' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '24px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
              <img
                src={companyLogo}
                alt={internship.company_name}
                style={{ width: '64px', height: '64px', borderRadius: 'var(--radius-md)', padding: '6px', background: '#FAFAFA', border: '1px solid var(--color-border)', objectFit: 'contain' }}
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = '/companies/technova.svg';
                }}
              />
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                  <h1 className="heading-2" style={{ margin: 0 }}>{internship.title}</h1>
                  <Badge status={internship.status} />
                  {internship.is_external && (
                    <span className="badge badge-info">External Opportunity • {internship.source_platform}</span>
                  )}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', color: 'var(--color-text-secondary)', fontSize: '0.9375rem', flexWrap: 'wrap' }}>
                  <span style={{ fontWeight: 600, color: 'var(--color-text)' }}>{internship.company_name}</span>
                  <span>•</span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <Icon name="map-pin" size={14} style={{ color: 'var(--color-text-muted)' }} />
                    {internship.location || 'Remote'}
                  </span>
                  <span>•</span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <Icon name="briefcase" size={14} style={{ color: 'var(--color-text-muted)' }} />
                    {internship.category || 'Software Development'}
                  </span>
                </div>
              </div>
            </div>

            {/* Apply Button */}
            <div>
              {internship.is_external ? (
                <a
                  href={internship.official_apply_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary btn-lg"
                >
                  Apply on Official Source ↗
                </a>
              ) : user ? (
                role === 'student' ? (
                  internship.has_applied ? (
                    <button type="button" disabled className="btn btn-secondary btn-lg" style={{ opacity: 0.8, gap: '6px' }}>
                      <Icon name="check-circle" size={18} style={{ color: 'var(--color-success)' }} />
                      <span>Application Submitted</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleApplyClick}
                      className="btn btn-primary btn-lg"
                    >
                      Apply Now →
                    </button>
                  )
                ) : (
                  <span style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>
                    Signed in as {role}
                  </span>
                )
              ) : (
                <Link to="/login" className="btn btn-primary btn-lg">
                  Sign In to Apply →
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Content Layout */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '32px' }}>
          {/* Main Info */}
          <div>
            <div className="surface-card" style={{ padding: '32px', marginBottom: '32px' }}>
              <h3 className="heading-3" style={{ marginBottom: '16px' }}>Position Overview</h3>
              <p style={{ color: 'var(--color-text-secondary)', lineHeight: 1.7, whiteSpace: 'pre-line' }}>
                {internship.description || 'Verified listing from official portal.'}
              </p>

              {internship.responsibilities && (
                <div style={{ marginTop: '24px' }}>
                  <h4 style={{ fontSize: '0.9375rem', fontWeight: 600, marginBottom: '10px' }}>Responsibilities</h4>
                  <p style={{ color: 'var(--color-text-secondary)', lineHeight: 1.65, whiteSpace: 'pre-line' }}>
                    {internship.responsibilities}
                  </p>
                </div>
              )}

              {internship.requirements && (
                <div style={{ marginTop: '24px' }}>
                  <h4 style={{ fontSize: '0.9375rem', fontWeight: 600, marginBottom: '10px' }}>Requirements &amp; Eligibility</h4>
                  <p style={{ color: 'var(--color-text-secondary)', lineHeight: 1.65, whiteSpace: 'pre-line' }}>
                    {internship.requirements}
                  </p>
                </div>
              )}

              {skillsList.length > 0 && (
                <div style={{ marginTop: '28px' }}>
                  <h4 style={{ fontSize: '0.9375rem', fontWeight: 600, marginBottom: '12px' }}>Required Skills & Technologies</h4>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {skillsList.map((sk, idx) => (
                      <span key={idx} className="tag-pill" style={{ padding: '6px 12px', fontSize: '0.8125rem' }}>
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Company About */}
            <div className="surface-card" style={{ padding: '32px' }}>
              <h3 className="heading-3" style={{ marginBottom: '16px' }}>About {internship.company_name}</h3>
              <p style={{ color: 'var(--color-text-secondary)', lineHeight: 1.6, marginBottom: '16px' }}>
                {internship.is_external
                  ? `This opportunity is published by ${internship.company_name} on ${internship.source_platform}. Applications are submitted directly on the official source portal.`
                  : (internship.company_desc || `${internship.company_name} is an active industry partner offering hands-on technical internships on GB8 IMS.`)}
              </p>
              {internship.is_external && internship.source_url ? (
                <a
                  href={internship.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: 'var(--color-accent)', fontWeight: 600, fontSize: '0.875rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  <span>View Official {internship.source_platform} Listing</span>
                  <Icon name="external-link" size={14} />
                </a>
              ) : internship.website && (
                <a
                  href={internship.website}
                  target="_blank"
                  rel="noreferrer"
                  style={{ color: 'var(--color-accent)', fontWeight: 600, fontSize: '0.875rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  <span>Visit Company Website</span>
                  <Icon name="external-link" size={14} />
                </a>
              )}
            </div>
          </div>

          {/* Key Facts Sidebar */}
          <div>
            <div className="surface-card" style={{ padding: '28px' }}>
              <h3 className="heading-3" style={{ marginBottom: '20px' }}>Key Details</h3>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', fontSize: '0.875rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--color-border-subtle)', paddingBottom: '10px' }}>
                  <span style={{ color: 'var(--color-text-secondary)' }}>Stipend</span>
                  <span style={{ fontWeight: 700 }}>{internship.stipend || 'Unpaid'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--color-border-subtle)', paddingBottom: '10px' }}>
                  <span style={{ color: 'var(--color-text-secondary)' }}>Duration</span>
                  <span style={{ fontWeight: 600 }}>{internship.duration || 'Flexible'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--color-border-subtle)', paddingBottom: '10px' }}>
                  <span style={{ color: 'var(--color-text-secondary)' }}>Openings</span>
                  <span style={{ fontWeight: 600 }}>{internship.openings != null ? `${internship.openings} Positions` : 'Unspecified'}</span>
                </div>
                {internship.work_mode && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--color-border-subtle)', paddingBottom: '10px' }}>
                    <span style={{ color: 'var(--color-text-secondary)' }}>Work Mode</span>
                    <span style={{ fontWeight: 600 }}>{internship.work_mode}</span>
                  </div>
                )}
                {internship.weekly_hours && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--color-border-subtle)', paddingBottom: '10px' }}>
                    <span style={{ color: 'var(--color-text-secondary)' }}>Weekly Hours</span>
                    <span style={{ fontWeight: 600 }}>{internship.weekly_hours} hrs/week</span>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--color-border-subtle)', paddingBottom: '10px' }}>
                  <span style={{ color: 'var(--color-text-secondary)' }}>{internship.is_external ? 'Source' : 'Industry'}</span>
                  <span style={{ fontWeight: 600 }}>{internship.is_external ? internship.source_platform : (internship.industry || 'Technology')}</span>
                </div>
                {internship.is_external && internship.source_verified_at && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--color-border-subtle)', paddingBottom: '10px' }}>
                    <span style={{ color: 'var(--color-text-secondary)' }}>Last Verified</span>
                    <span style={{ fontWeight: 600, color: 'var(--color-success)' }}>
                      {new Date(internship.source_verified_at).toLocaleDateString()}
                    </span>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--color-border-subtle)', paddingBottom: '10px' }}>
                  <span style={{ color: 'var(--color-text-secondary)' }}>Deadline</span>
                  <span style={{ fontWeight: 600, color: 'var(--color-danger)' }}>
                    {internship.application_deadline ? new Date(internship.application_deadline).toLocaleDateString() : 'Rolling basis'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Apply Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={`Apply to ${internship.title}`}
        footer={
          <>
            <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-secondary btn-md">
              Cancel
            </button>
            <button type="button" onClick={handleApplySubmit} disabled={applying} className="btn btn-primary btn-md">
              {applying ? 'Submitting...' : 'Submit Application'}
            </button>
          </>
        }
      >
        <div>
          <p style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', marginBottom: '16px' }}>
            Your verified student profile, roll number, college name, and current uploaded resume will be attached to this application for review by <strong>{internship.company_name}</strong>.
          </p>

          <div className="form-group">
            <label htmlFor="detail-cover-letter" className="form-label">Cover Note to Hiring Manager (Optional)</label>
            <textarea
              id="detail-cover-letter"
              value={coverLetter}
              onChange={(e) => setCoverLetter(e.target.value)}
              placeholder="Highlight why you're a great fit for this internship..."
              className="form-textarea"
              rows="4"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
