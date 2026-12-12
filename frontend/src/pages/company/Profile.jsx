import React, { useState, useEffect } from 'react';
import { api, getUploadUrl } from '../../services/api';
import Toast from '../../components/Toast';
import { useAuth } from '../../context/AuthContext';

export default function CompanyProfile() {
  const { refreshUser } = useAuth();
  const [profile, setProfile] = useState({ user: {}, company: {} });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const [formData, setFormData] = useState({
    company_name: '',
    phone: '',
    website: '',
    industry: '',
    address: '',
    description: ''
  });

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const data = await api.getCompanyProfile();
      setProfile(data);
      const c = data.company || {};
      setFormData({
        company_name: c.company_name || '',
        phone: c.phone || '',
        website: c.website || '',
        industry: c.industry || '',
        address: c.address || '',
        description: c.description || ''
      });
    } catch {
      setToast({ message: 'Failed to load company profile.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      await api.updateCompanyProfile(formData);
      setToast({ message: 'Company profile updated successfully!', type: 'success' });
      await refreshUser();
      fetchProfile();
    } catch (err) {
      setToast({ message: err.message || 'Failed to update company.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const data = new FormData();
    data.append('logo', file);

    try {
      setUploadingLogo(true);
      await api.uploadCompanyLogo(data);
      setToast({ message: 'Company logo updated successfully.', type: 'success' });
      await refreshUser();
      fetchProfile();
    } catch (err) {
      setToast({ message: err.message || 'Logo upload failed.', type: 'error' });
    } finally {
      setUploadingLogo(false);
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '60px 0' }}>
        <div style={{ width: 32, height: 32, border: '3px solid var(--color-border)', borderTopColor: 'var(--color-accent)', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 12px' }} />
        <p style={{ color: 'var(--color-text-secondary)' }}>Loading company profile...</p>
      </div>
    );
  }

  const company = profile.company || {};
  const logoUrl = company.logo
    ? getUploadUrl('logos', company.logo)
    : `/companies/${(company.company_name || 'technova').toLowerCase().split(' ')[0]}.svg`;

  return (
    <div className="animate-fade">
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />

      <div className="portal-page-header">
        <div>
          <h1 className="portal-page-title">Company Profile</h1>
          <p className="portal-page-subtitle">
            Update your organization branding, website, and industry overview visible to student candidates.
          </p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '32px', alignItems: 'start' }}>
        {/* Logo Card */}
        <div className="surface-card" style={{ padding: '32px', textAlign: 'center' }}>
          <div style={{ width: '110px', height: '110px', margin: '0 auto 16px', borderRadius: 'var(--radius-lg)', background: '#FAFAFA', border: '1px solid var(--color-border)', padding: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <img
              src={logoUrl}
              alt={`${company.company_name} Logo`}
              style={{ width: '100%', height: '100%', objectFit: 'contain' }}
              onError={(e) => {
                e.target.onerror = null;
                e.target.src = '/companies/technova.svg';
              }}
            />
          </div>

          <h2 className="heading-3">{company.company_name}</h2>
          <p style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)', marginBottom: '16px' }}>{company.industry || 'Technology'}</p>

          <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer', display: 'inline-block' }}>
            {uploadingLogo ? 'Uploading...' : 'Upload Brand Logo'}
            <input
              type="file"
              accept=".png,.jpg,.jpeg,.webp,.svg"
              onChange={handleLogoUpload}
              style={{ display: 'none' }}
              aria-label="Upload company brand logo"
            />
          </label>
        </div>

        {/* Form Card */}
        <div className="surface-card" style={{ padding: '36px' }}>
          <h2 className="heading-3" style={{ marginBottom: '24px' }}>Organization Details</h2>

          <form onSubmit={handleSubmit}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
              <div className="form-group">
                <label htmlFor="company-name" className="form-label">Company Legal / Trading Name</label>
                <input
                  id="company-name"
                  type="text"
                  name="company_name"
                  value={formData.company_name}
                  onChange={handleChange}
                  className="form-input"
                />
              </div>

              <div className="form-group">
                <label htmlFor="company-industry" className="form-label">Industry Sector</label>
                <input
                  id="company-industry"
                  type="text"
                  name="industry"
                  value={formData.industry}
                  onChange={handleChange}
                  className="form-input"
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
              <div className="form-group">
                <label htmlFor="company-website" className="form-label">Official Website</label>
                <input
                  id="company-website"
                  type="url"
                  name="website"
                  value={formData.website}
                  onChange={handleChange}
                  className="form-input"
                  placeholder="https://company.example"
                />
              </div>

              <div className="form-group">
                <label htmlFor="company-phone" className="form-label">Contact Phone</label>
                <input
                  id="company-phone"
                  type="text"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  className="form-input"
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="company-description" className="form-label">Company Overview / Description</label>
              <textarea
                id="company-description"
                name="description"
                rows="4"
                value={formData.description}
                onChange={handleChange}
                className="form-textarea"
                placeholder="Describe your organization mission, tech culture, and internship environment..."
              />
            </div>

            <div className="form-group">
              <label htmlFor="company-address" className="form-label">Office Headquarters Address</label>
              <textarea
                id="company-address"
                name="address"
                rows="2"
                value={formData.address}
                onChange={handleChange}
                className="form-textarea"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="btn btn-primary btn-md"
              style={{ marginTop: '12px' }}
            >
              {saving ? 'Saving...' : 'Save Profile Changes'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
