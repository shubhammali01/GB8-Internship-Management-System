import React, { useState, useEffect } from 'react';
import { api, getUploadUrl } from '../../services/api';
import Toast from '../../components/Toast';
import Icon from '../../components/Icons';
import { useAuth } from '../../context/AuthContext';

export default function StudentProfile() {
  const { refreshUser } = useAuth();
  const [profile, setProfile] = useState({ user: {}, student: {} });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const [formData, setFormData] = useState({
    name: '',
    mobile: '',
    college: '',
    course: '',
    year: '',
    roll_no: '',
    skills: '',
    address: ''
  });

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const data = await api.getStudentProfile();
      setProfile(data);
      const s = data.student || {};
      const u = data.user || {};
      setFormData({
        name: u.name || '',
        mobile: s.mobile || '',
        college: s.college || '',
        course: s.course || '',
        year: s.year || '',
        roll_no: s.roll_no || '',
        skills: s.skills || '',
        address: s.address || ''
      });
    } catch {
      setToast({ message: 'Failed to load student profile.', type: 'error' });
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
      await api.updateStudentProfile(formData);
      setToast({ message: 'Profile details saved successfully!', type: 'success' });
      await refreshUser();
      fetchProfile();
    } catch (err) {
      setToast({ message: err.message || 'Failed to save profile.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const data = new FormData();
    data.append('file', file);
    data.append('type', 'avatar');

    try {
      setUploadingAvatar(true);
      await api.uploadStudentFile(data);
      setToast({ message: 'Profile photo updated.', type: 'success' });
      await refreshUser();
      fetchProfile();
    } catch (err) {
      setToast({ message: err.message || 'Avatar upload failed.', type: 'error' });
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleResumeUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const data = new FormData();
    data.append('file', file);
    data.append('type', 'resume');

    try {
      setUploadingResume(true);
      await api.uploadStudentFile(data);
      setToast({ message: 'Resume uploaded successfully.', type: 'success' });
      fetchProfile();
    } catch (err) {
      setToast({ message: err.message || 'Resume upload failed.', type: 'error' });
    } finally {
      setUploadingResume(false);
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '60px 0' }}>
        <div style={{ width: 32, height: 32, border: '3px solid var(--color-border)', borderTopColor: 'var(--color-accent)', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 12px' }} />
        <p style={{ color: 'var(--color-text-secondary)' }}>Loading student profile...</p>
      </div>
    );
  }

  const student = profile.student || {};
  const user = profile.user || {};

  return (
    <div className="animate-fade">
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />

      <div className="portal-page-header">
        <div>
          <h1 className="portal-page-title">Profile & Resume</h1>
          <p className="portal-page-subtitle">
            Keep your credentials, academic institution, and resume document up to date for employers.
          </p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '32px', alignItems: 'start' }}>
        {/* Left Side: Avatar & Resume Cards */}
        <div>
          {/* Avatar Card */}
          <div className="surface-card" style={{ padding: '32px', textAlign: 'center', marginBottom: '24px' }}>
            <div style={{ width: '100px', height: '100px', borderRadius: '50%', margin: '0 auto 16px', background: 'var(--color-accent)', color: '#FFFFFF', fontSize: '2.5rem', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', border: '2px solid var(--color-border)' }}>
              {student.profile_photo ? (
                <img
                  src={getUploadUrl('profile', student.profile_photo)}
                  alt="Avatar"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                (user.name || 'S').charAt(0).toUpperCase()
              )}
            </div>

            <h3 className="heading-3">{user.name}</h3>
            <p style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)', marginBottom: '16px' }}>{user.email}</p>

            <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer', display: 'inline-block' }}>
              {uploadingAvatar ? 'Uploading...' : 'Change Photo'}
              <input
                type="file"
                accept=".png,.jpg,.jpeg,.webp"
                onChange={handleAvatarUpload}
                style={{ display: 'none' }}
                aria-label="Upload profile photo"
              />
            </label>
          </div>

          {/* Resume Card */}
          <div className="surface-card" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <Icon name="file-text" size={20} />
              <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>Curriculum Vitae / Resume</h3>
            </div>
            {student.resume ? (
              <div style={{ marginBottom: '16px' }}>
                <p style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)', marginBottom: '8px', wordBreak: 'break-all' }}>
                  Current Document: <strong>{student.resume}</strong>
                </p>
                <a
                  href={getUploadUrl('resumes', student.resume)}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-secondary btn-sm"
                  style={{ display: 'inline-flex', width: '100%', justifyContent: 'center', alignItems: 'center', gap: '6px' }}
                >
                  <Icon name="external-link" size={14} /> View / Download Document
                </a>
              </div>
            ) : (
              <p style={{ fontSize: '0.8125rem', color: 'var(--color-danger)', marginBottom: '12px' }}>
                No resume uploaded yet. Upload your PDF resume so prospective employers can review your qualifications.
              </p>
            )}

            <label className="btn btn-dark btn-sm" style={{ cursor: 'pointer', display: 'flex', width: '100%', justifyContent: 'center' }}>
              {uploadingResume ? 'Uploading...' : student.resume ? 'Replace Resume (PDF)' : 'Upload Resume (PDF)'}
              <input
                type="file"
                accept=".pdf,.doc,.docx"
                onChange={handleResumeUpload}
                style={{ display: 'none' }}
                aria-label="Upload resume document"
              />
            </label>
          </div>
        </div>

        {/* Right Side: Edit Form */}
        <div className="surface-card" style={{ padding: '36px' }}>
          <h2 className="heading-3" style={{ marginBottom: '24px' }}>Academic & Personal Information</h2>

          <form onSubmit={handleSubmit}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
              <div className="form-group">
                <label htmlFor="student-name" className="form-label">Full Name</label>
                <input
                  id="student-name"
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  className="form-input"
                />
              </div>

              <div className="form-group">
                <label htmlFor="student-mobile" className="form-label">Mobile Number</label>
                <input
                  id="student-mobile"
                  type="text"
                  name="mobile"
                  value={formData.mobile}
                  onChange={handleChange}
                  className="form-input"
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
              <div className="form-group">
                <label htmlFor="student-college" className="form-label">College / University</label>
                <input
                  id="student-college"
                  type="text"
                  name="college"
                  value={formData.college}
                  onChange={handleChange}
                  className="form-input"
                />
              </div>

              <div className="form-group">
                <label htmlFor="student-course" className="form-label">Course / Degree</label>
                <input
                  id="student-course"
                  type="text"
                  name="course"
                  value={formData.course}
                  onChange={handleChange}
                  className="form-input"
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
              <div className="form-group">
                <label htmlFor="student-roll-no" className="form-label">Roll Number</label>
                <input
                  id="student-roll-no"
                  type="text"
                  name="roll_no"
                  value={formData.roll_no}
                  onChange={handleChange}
                  className="form-input"
                />
              </div>

              <div className="form-group">
                <label htmlFor="student-year" className="form-label">Academic Year</label>
                <input
                  id="student-year"
                  type="text"
                  name="year"
                  value={formData.year}
                  onChange={handleChange}
                  className="form-input"
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="student-skills" className="form-label">Skills & Tech Stack (Comma Separated)</label>
              <input
                id="student-skills"
                type="text"
                name="skills"
                value={formData.skills}
                onChange={handleChange}
                className="form-input"
                placeholder="e.g. React, JavaScript, Node.js, Python, MySQL"
              />
            </div>

            <div className="form-group">
              <label htmlFor="student-address" className="form-label">Address / Location</label>
              <textarea
                id="student-address"
                name="address"
                rows="3"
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
