import React from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../components/Icons';

export default function About() {
  return (
    <div style={{ paddingTop: '140px', paddingBottom: '90px' }} className="animate-fade">
      <div className="container" style={{ maxWidth: '900px' }}>
        <div className="section-header" style={{ textAlign: 'left', marginBottom: '40px' }}>
          <div className="section-tag">About The Platform</div>
          <h1 className="heading-1" style={{ marginBottom: '16px' }}>
            Empowering Careers Through Structured Internships
          </h1>
          <p className="body-large">
            GB8 Internship Management System (IMS) is an institutional web platform designed to streamline student experiential learning, corporate talent acquisition, and academic administration.
          </p>
        </div>

        <div className="surface-card" style={{ padding: '40px', marginBottom: '32px' }}>
          <h2 className="heading-2" style={{ marginBottom: '16px' }}>Project Mission & Synopsis</h2>
          <p style={{ color: 'var(--color-text-secondary)', lineHeight: 1.7, marginBottom: '20px' }}>
            Internships form the crucial bridge between university curricula and industry practice. Historically, internship workflows have been fractured across email threads, manual paperwork, and disconnected tracking spreadsheets.
          </p>
          <p style={{ color: 'var(--color-text-secondary)', lineHeight: 1.7 }}>
            GB8 IMS centralizes this ecosystem: enabling students to build verified profiles, apply for curated industry roles, receive timely status updates, and earn authenticated completion certificates—all under the oversight of university administrators.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px', marginBottom: '48px' }}>
          <div className="surface-card" style={{ padding: '28px' }}>
            <div style={{ width: 48, height: 48, borderRadius: 'var(--radius-md)', background: 'rgba(37,99,235,0.1)', color: 'var(--color-accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>
              <Icon name="graduation-cap" size={24} />
            </div>
            <h3 className="heading-3" style={{ marginBottom: '8px' }}>For Students</h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', lineHeight: 1.5 }}>
              Centralized application tracking, direct employer review, and tamper-resistant digital certificates.
            </p>
          </div>

          <div className="surface-card" style={{ padding: '28px' }}>
            <div style={{ width: 48, height: 48, borderRadius: 'var(--radius-md)', background: 'rgba(16,185,129,0.1)', color: 'var(--color-success)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>
              <Icon name="building" size={24} />
            </div>
            <h3 className="heading-3" style={{ marginBottom: '8px' }}>For Employers</h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', lineHeight: 1.5 }}>
              Curated opportunity publishing, fast candidate resume inspection, and one-click completion verification.
            </p>
          </div>

          <div className="surface-card" style={{ padding: '28px' }}>
            <div style={{ width: 48, height: 48, borderRadius: 'var(--radius-md)', background: 'rgba(139,92,246,0.1)', color: '#8B5CF6', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>
              <Icon name="shield" size={24} />
            </div>
            <h3 className="heading-3" style={{ marginBottom: '8px' }}>For Administrators</h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', lineHeight: 1.5 }}>
              Institutional placement analytics, student and company account governance, and application auditing.
            </p>
          </div>
        </div>

        <div className="surface-card" style={{ padding: '40px', background: '#FAFAFA', textAlign: 'center' }}>
          <h3 className="heading-2" style={{ marginBottom: '12px' }}>Experience GB8 IMS Today</h3>
          <p style={{ color: 'var(--color-text-secondary)', marginBottom: '24px', maxWidth: '520px', margin: '0 auto 24px' }}>
            Explore open opportunities or register your employer profile to recruit student talent.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', flexWrap: 'wrap' }}>
            <Link to="/internships" className="btn btn-primary btn-md">
              Browse Internships
            </Link>
            <Link to="/register" className="btn btn-secondary btn-md">
              Create Account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
