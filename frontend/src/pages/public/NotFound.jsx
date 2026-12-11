import React from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../components/Icons';

export default function NotFound() {
  return (
    <div style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '140px 20px 80px' }}>
      <div className="surface-card animate-fade" style={{ padding: '60px 40px', maxWidth: '540px', width: '100%' }}>
        <div style={{ width: 80, height: 80, borderRadius: '50%', background: 'rgba(99, 102, 241, 0.1)', color: 'var(--color-accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
          <Icon name="alert-circle" size={44} />
        </div>
        <div style={{ fontSize: '3.5rem', fontWeight: 900, color: 'var(--color-accent)', lineHeight: 1, letterSpacing: '-0.03em' }}>
          404
        </div>
        <h1 className="heading-2" style={{ margin: '16px 0 8px' }}>Page Not Found</h1>
        <p style={{ color: 'var(--color-text-secondary)', marginBottom: '28px', lineHeight: 1.6 }}>
          The link or page you are trying to reach does not exist, has been removed, or has been relocated to another address.
        </p>
        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link to="/" className="btn btn-primary btn-md">
            ← Return to Homepage
          </Link>
          <Link to="/internships" className="btn btn-secondary btn-md">
            Explore Internships
          </Link>
        </div>
      </div>
    </div>
  );
}
