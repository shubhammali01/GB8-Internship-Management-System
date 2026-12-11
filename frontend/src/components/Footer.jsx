import React from 'react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="global-footer">
      <div className="container">
        <div className="footer-grid">
          {/* Brand Col */}
          <div>
            <div className="brand-logo" style={{ color: '#111111' }}>
              <svg width="28" height="28" viewBox="0 0 32 32" fill="none">
                <rect width="32" height="32" rx="8" fill="#0D0D0D"/>
                <path d="M16 6L24 10.5V21.5L16 26L8 21.5V10.5L16 6Z" stroke="#2563EB" strokeWidth="2.2" strokeLinejoin="round"/>
                <circle cx="16" cy="16" r="3" fill="#3B82F6"/>
              </svg>
              <span>GB8 IMS</span>
            </div>
            <p className="footer-brand-desc">
              A centralized modern internship platform connecting ambitious students, pioneering companies, and academic administrators throughout the complete internship lifecycle.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="footer-col-title">Platform</h4>
            <ul className="footer-nav">
              <li><Link to="/internships">Browse Internships</Link></li>
              <li><Link to="/register">Student Registration</Link></li>
              <li><Link to="/register">Employer Portal</Link></li>
              <li><Link to="/about">How It Works</Link></li>
            </ul>
          </div>

          {/* Company */}
          <div>
            <h4 className="footer-col-title">Company</h4>
            <ul className="footer-nav">
              <li><Link to="/about">About Us</Link></li>
              <li><Link to="/contact">Contact Support</Link></li>
              <li><Link to="/about">Our Mission</Link></li>
              <li><Link to="/about">Academic Partners</Link></li>
            </ul>
          </div>

          {/* Demonstration Access */}
          <div>
            <h4 className="footer-col-title">Demo Access</h4>
            <ul className="footer-nav">
              <li><Link to="/login">Student Demo</Link></li>
              <li><Link to="/login">Company Demo</Link></li>
              <li><Link to="/login">Admin Demo</Link></li>
              <li><span style={{ color: '#8A8A8A', fontSize: '0.8125rem' }}>BCA Capstone Project 2026</span></li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <p>© {new Date().getFullYear()} GB8 Internship Management System. All rights reserved.</p>
          <p>Built with React & Python Flask REST API & MySQL</p>
        </div>
      </div>
    </footer>
  );
}
