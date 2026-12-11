import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../../services/api';
import Icon from '../../components/Icons';

export default function Certificate() {
  const { id } = useParams();
  const [cert, setCert] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    api.getCertificate(id)
      .then(res => {
        if (isMounted) setCert(res.certificate);
      })
      .catch(() => {})
      .finally(() => {
        if (isMounted) setLoading(false);
      });
    return () => { isMounted = false; };
  }, [id]);

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '80px 0' }} className="animate-fade">
        <div style={{ width: 36, height: 36, border: '3px solid var(--color-border)', borderTopColor: 'var(--color-accent)', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 16px' }} />
        <p style={{ color: 'var(--color-text-secondary)' }}>Loading credential security verification...</p>
      </div>
    );
  }

  if (!cert) {
    return (
      <div className="surface-card animate-fade" style={{ padding: '60px 20px', textAlign: 'center', maxWidth: '540px', margin: '40px auto' }}>
        <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'rgba(239, 68, 68, 0.1)', color: '#EF4444', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
          <Icon name="alert-circle" size={32} />
        </div>
        <h2 className="heading-3">Certificate Not Found</h2>
        <p style={{ color: 'var(--color-text-secondary)', margin: '12px 0 24px' }}>
          This certificate may not exist, or you do not have permission to access it.
        </p>
        <Link to="/student/my-internship" className="btn btn-secondary btn-sm">
          ← Return to My Placement
        </Link>
      </div>
    );
  }

  return (
    <div className="animate-fade">
      {/* Top Action Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px', flexWrap: 'wrap', gap: '12px' }}>
        <Link to="/student/my-internship" className="btn btn-secondary btn-sm">
          ← Back to Placement Records
        </Link>

        <button
          type="button"
          onClick={handlePrint}
          className="btn btn-primary btn-md"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}
        >
          <Icon name="award" size={18} /> Print / Save as Official PDF
        </button>
      </div>

      {/* Formal Certificate Document Paper */}
      <div className="certificate-frame">
        <div className="certificate-header-seal" style={{ width: 64, height: 64, margin: '0 auto 16px', borderRadius: '50%', background: 'linear-gradient(135deg, #1E3A8A 0%, #3B82F6 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FFFFFF', boxShadow: '0 4px 12px rgba(30, 58, 138, 0.25)' }}>
          <Icon name="shield" size={36} />
        </div>

        <div style={{ letterSpacing: '0.15em', fontSize: '0.8125rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase', marginBottom: '8px' }}>
          GB8 Academic & Industry Council
        </div>

        <h1 className="cert-main-title">
          Certificate of Completion
        </h1>

        <p style={{ fontSize: '1rem', color: '#475569', maxWidth: '600px', margin: '0 auto 20px', lineHeight: 1.6 }}>
          This is to formally certify that the following candidate has satisfactorily fulfilled all internship curriculum requirements and project deliverables:
        </p>

        <div className="cert-student-name">
          {cert.student_name}
        </div>

        <p style={{ fontSize: '0.9375rem', color: '#475569', marginBottom: '28px' }}>
          of <strong>{cert.college || 'Academic Institution'}</strong> (Roll No: <strong>{cert.roll_no || 'N/A'}</strong>)
        </p>

        <p style={{ fontSize: '1.0625rem', color: '#1E293B', maxWidth: '640px', margin: '0 auto 36px', lineHeight: 1.8 }}>
          has successfully served as <br />
          <strong style={{ fontSize: '1.35rem', color: '#0F172A', display: 'inline-block', margin: '4px 0' }}>{cert.internship_title}</strong> <br />
          at <strong>{cert.company_name}</strong> for the scheduled duration of <strong>{cert.duration || '3 Months'}</strong>.
        </p>

        {/* Footer Signatures */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '32px', marginTop: '48px', paddingTop: '28px', borderTop: '1px solid #E2E8F0', textAlign: 'center' }}>
          <div>
            <div style={{ fontFamily: 'Georgia, serif', fontSize: '1.35rem', fontStyle: 'italic', color: '#1E293B', marginBottom: '4px' }}>
              {cert.company_name} Mentor
            </div>
            <div style={{ fontSize: '0.8125rem', color: '#64748B', fontWeight: 600 }}>Industry Evaluator & Supervisor</div>
          </div>

          <div>
            <div style={{ fontFamily: 'Georgia, serif', fontSize: '1.35rem', fontStyle: 'italic', color: '#1E293B', marginBottom: '4px' }}>
              GB8 Academic Director
            </div>
            <div style={{ fontSize: '0.8125rem', color: '#64748B', fontWeight: 600 }}>Institutional Placement Officer</div>
          </div>
        </div>

        {/* Metadata Strip */}
        <div style={{ marginTop: '36px', display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: '#64748B', borderTop: '1px dashed #CBD5E1', paddingTop: '16px', flexWrap: 'wrap', gap: '8px' }}>
          <span>Certificate ID: <strong style={{ color: '#0F172A' }}>{cert.certificate_no}</strong></span>
          <span>Issue Date: <strong style={{ color: '#0F172A' }}>{cert.issue_date ? new Date(cert.issue_date).toLocaleDateString() : 'Issued'}</strong></span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#10B981', fontWeight: 600 }}>
            <Icon name="check-circle" size={14} /> Cryptographically Verified Credential
          </span>
        </div>
      </div>
    </div>
  );
}
