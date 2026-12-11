import React, { useState } from 'react';
import { api } from '../../services/api';
import Toast from '../../components/Toast';
import Icon from '../../components/Icons';

export default function Contact() {
  const [formData, setFormData] = useState({ name: '', email: '', subject: '', message: '' });
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState({ message: '', type: 'success' });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.message) {
      setToast({ message: 'Please fill in all required fields.', type: 'error' });
      return;
    }

    try {
      setLoading(true);
      const res = await api.sendContact(formData);
      setToast({ message: res.message || 'Message sent successfully!', type: 'success' });
      setSubmitted(true);
      setFormData({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      setToast({ message: err.message || 'Error submitting message.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ paddingTop: '140px', paddingBottom: '90px' }} className="animate-fade">
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />

      <div className="container" style={{ maxWidth: '800px' }}>
        <div className="section-header" style={{ marginBottom: '36px', textAlign: 'center' }}>
          <div className="section-tag">Get in Touch</div>
          <h1 className="heading-1">Contact GB8 IMS Support</h1>
          <p className="body-large" style={{ maxWidth: '600px', margin: '0 auto' }}>
            Have questions regarding institutional onboarding, employer partnerships, or technical assistance? Our dedicated team is here to help.
          </p>
        </div>

        <div className="surface-card" style={{ padding: '40px' }}>
          {submitted ? (
            <div style={{ textAlign: 'center', padding: '40px 20px' }}>
              <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'rgba(16, 185, 129, 0.1)', color: '#10B981', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                <Icon name="check-circle" size={36} />
              </div>
              <h3 className="heading-2" style={{ marginBottom: '12px' }}>Message Received</h3>
              <p style={{ color: 'var(--color-text-secondary)', marginBottom: '24px', maxWidth: '440px', margin: '0 auto 24px' }}>
                Thank you for contacting GB8 IMS. Our academic coordinator team will follow up via your email shortly.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="btn btn-secondary btn-md"
              >
                Send Another Note
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
                <div className="form-group">
                  <label htmlFor="contact-name" className="form-label">Your Name *</label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="form-input"
                    placeholder="Enter your full name"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="contact-email" className="form-label">Email Address *</label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="form-input"
                    placeholder="your.name@college.edu"
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="contact-subject" className="form-label">Subject</label>
                <input
                  id="contact-subject"
                  type="text"
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  className="form-input"
                  placeholder="Inquiry topic or issue description"
                />
              </div>

              <div className="form-group">
                <label htmlFor="contact-message" className="form-label">Message *</label>
                <textarea
                  id="contact-message"
                  required
                  rows="5"
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  className="form-textarea"
                  placeholder="How can our support team assist you?"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary btn-lg"
                style={{ width: '100%', marginTop: '12px' }}
              >
                {loading ? 'Sending Message...' : 'Send Message'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
