import React from 'react';
import { Link } from 'react-router-dom';
import Badge from './Badge';
import Icon from './Icons';
import { getUploadUrl } from '../services/api';

export default function InternshipCard({ internship, onApply, hasApplied }) {
  if (!internship) return null;

  const isExternal = Boolean(internship.is_external);
  const companyLogo = internship.logo
    ? getUploadUrl('logos', internship.logo)
    : (!isExternal ? `/companies/${(internship.company_name || 'technova').toLowerCase().split(' ')[0]}.svg` : null);
  const employerInitial = (internship.company_name || 'E').trim().charAt(0).toUpperCase();

  const skillsList = (internship.skills || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean)
    .slice(0, 3);

  const detailUrl = isExternal
    ? `/internships/external/${internship.id}`
    : `/internships/${internship.id}`;

  const verifiedDate = internship.source_verified_at
    ? new Date(internship.source_verified_at).toLocaleDateString()
    : null;

  return (
    <div className="internship-card">
      <div>
        <div className="card-top">
          <div className="company-meta">
            {companyLogo ? (
              <img
                src={companyLogo}
                alt={internship.company_name}
                className="company-logo-img"
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.style.display = 'none';
                }}
              />
            ) : (
              <div
                className="company-logo-img"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'var(--color-accent-subtle)',
                  color: 'var(--color-accent)',
                  fontWeight: 700,
                  fontSize: '0.95rem'
                }}
                aria-hidden="true"
              >
                {employerInitial}
              </div>
            )}
            <div>
              <h4 style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-text)' }}>
                {internship.company_name}
              </h4>
              <span style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                <Icon name="map-pin" size={12} style={{ color: 'var(--color-text-muted)' }} />
                {internship.location || internship.work_mode || 'India'}
              </span>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
            <Badge status={internship.status || 'active'} text={internship.category || 'Engineering'} />
            {isExternal && (
              <span className="badge badge-info" style={{ fontSize: '0.68rem' }}>
                External • {internship.source_platform}
              </span>
            )}
          </div>
        </div>

        <h3 className="card-title">{internship.title}</h3>
        <p className="card-desc">{internship.description || 'Verified opportunity published on official portal.'}</p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', fontSize: '0.75rem', color: 'var(--color-text-secondary)', marginBottom: '10px' }}>
          {internship.work_mode && <span>Mode: <strong>{internship.work_mode}</strong></span>}
          <span>Duration: <strong>{internship.duration || 'Not disclosed'}</strong></span>
          <span>Deadline: <strong>{internship.application_deadline || 'Not disclosed'}</strong></span>
        </div>

        {isExternal && verifiedDate && (
          <div style={{ fontSize: '0.72rem', color: 'var(--color-success)', display: 'inline-flex', alignItems: 'center', gap: '4px', marginBottom: '10px' }}>
            <Icon name="check-circle" size={12} />
            <span>Verified source ({internship.source_platform}) • {verifiedDate}</span>
          </div>
        )}

        {skillsList.length > 0 && (
          <div className="card-tags">
            {skillsList.map((skill, idx) => (
              <span key={idx} className="tag-pill">{skill}</span>
            ))}
          </div>
        )}
      </div>

      <div className="card-footer">
        <div>
          <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Stipend</span>
          <span className="stipend-text">{internship.stipend || 'Not disclosed'}</span>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <Link
            to={detailUrl}
            className="btn btn-secondary btn-sm"
          >
            Details
          </Link>
          {isExternal ? (
            <a
              href={internship.official_apply_url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary btn-sm"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
            >
              Apply on Official Source ↗
            </a>
          ) : (
            onApply && (
              <button
                type="button"
                onClick={() => onApply(internship)}
                disabled={hasApplied}
                className={`btn btn-sm ${hasApplied ? 'btn-secondary' : 'btn-primary'}`}
              >
                {hasApplied ? 'Applied' : 'Apply'}
              </button>
            )
          )}
        </div>
      </div>
    </div>
  );
}
