import React from 'react';
import { Link } from 'react-router-dom';
import Badge from './Badge';
import Icon from './Icons';

export default function InternshipCard({ internship, onApply, hasApplied }) {
  if (!internship) return null;

  const companyLogo = internship.logo
    ? `/api/uploads/logos/${internship.logo}`
    : `/companies/${(internship.company_name || 'technova').toLowerCase().split(' ')[0]}.svg`;

  const skillsList = (internship.skills || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean)
    .slice(0, 3);

  return (
    <div className="internship-card">
      <div>
        <div className="card-top">
          <div className="company-meta">
            <img
              src={companyLogo}
              alt={internship.company_name}
              className="company-logo-img"
              onError={(e) => {
                e.target.onerror = null;
                e.target.src = '/companies/technova.svg';
              }}
            />
            <div>
              <h4 style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-text)' }}>
                {internship.company_name}
              </h4>
              <span style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                <Icon name="map-pin" size={12} style={{ color: 'var(--color-text-muted)' }} />
                {internship.location || 'Remote'}
              </span>
            </div>
          </div>
          <Badge status={internship.status || 'active'} text={internship.category || 'Engineering'} />
        </div>

        <h3 className="card-title">{internship.title}</h3>
        <p className="card-desc">{internship.description}</p>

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
          <span className="stipend-text">{internship.stipend || 'Unpaid'}</span>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <Link
            to={`/internships/${internship.id}`}
            className="btn btn-secondary btn-sm"
          >
            Details
          </Link>
          {onApply && (
            <button
              type="button"
              onClick={() => onApply(internship)}
              disabled={hasApplied}
              className={`btn btn-sm ${hasApplied ? 'btn-secondary' : 'btn-primary'}`}
            >
              {hasApplied ? 'Applied' : 'Apply'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
