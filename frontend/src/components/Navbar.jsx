import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Icon from './Icons';

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, role, logout } = useAuth();
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const getDashboardUrl = () => {
    if (role === 'admin') return '/admin/dashboard';
    if (role === 'company') return '/company/dashboard';
    if (role === 'student') return '/student/dashboard';
    return '/login';
  };

  return (
    <header className="navbar-wrapper">
      <nav className={`navbar-capsule ${scrolled ? 'scrolled' : ''}`}>
        {/* Left: Brand Logo */}
        <Link to="/" className="brand-logo" aria-label="GB8 IMS Home">
          <svg width="28" height="28" viewBox="0 0 32 32" fill="none">
            <rect width="32" height="32" rx="8" fill="#0D0D0D"/>
            <path d="M16 6L24 10.5V21.5L16 26L8 21.5V10.5L16 6Z" stroke="#2563EB" strokeWidth="2.2" strokeLinejoin="round"/>
            <circle cx="16" cy="16" r="3" fill="#3B82F6"/>
          </svg>
          <span>GB8</span>
          <span className="brand-badge">IMS</span>
        </Link>

        {/* Center: Desktop Navigation Links */}
        <ul className="nav-links">
          <li>
            <Link to="/" className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}>
              Home
            </Link>
          </li>
          <li>
            <Link to="/internships" className={`nav-link ${location.pathname === '/internships' ? 'active' : ''}`}>
              Browse Internships
            </Link>
          </li>
          <li>
            <Link to="/about" className={`nav-link ${location.pathname === '/about' ? 'active' : ''}`}>
              About Us
            </Link>
          </li>
          <li>
            <Link to="/contact" className={`nav-link ${location.pathname === '/contact' ? 'active' : ''}`}>
              Contact
            </Link>
          </li>
        </ul>

        {/* Right: Actions */}
        <div className="nav-actions">
          {user ? (
            <>
              <Link to={getDashboardUrl()} className="btn-nav-primary">
                Portal Dashboard →
              </Link>
              <button onClick={logout} className="btn-nav-ghost" type="button">
                Sign Out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-nav-ghost">
                Sign In
              </Link>
              <Link to="/register" className="btn-nav-primary">
                Get Started
              </Link>
            </>
          )}
        </div>

        {/* Mobile Toggle Button */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="nav-mobile-toggle"
          aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileMenuOpen}
        >
          <Icon name={mobileMenuOpen ? 'x' : 'menu'} size={22} />
        </button>
      </nav>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="navbar-mobile-drawer animate-slide-up">
          <ul className="navbar-mobile-links">
            <li>
              <Link
                to="/"
                className={`mobile-nav-link ${location.pathname === '/' ? 'active' : ''}`}
                onClick={() => setMobileMenuOpen(false)}
              >
                Home
              </Link>
            </li>
            <li>
              <Link
                to="/internships"
                className={`mobile-nav-link ${location.pathname === '/internships' ? 'active' : ''}`}
                onClick={() => setMobileMenuOpen(false)}
              >
                Browse Internships
              </Link>
            </li>
            <li>
              <Link
                to="/about"
                className={`mobile-nav-link ${location.pathname === '/about' ? 'active' : ''}`}
                onClick={() => setMobileMenuOpen(false)}
              >
                About Us
              </Link>
            </li>
            <li>
              <Link
                to="/contact"
                className={`mobile-nav-link ${location.pathname === '/contact' ? 'active' : ''}`}
                onClick={() => setMobileMenuOpen(false)}
              >
                Contact Support
              </Link>
            </li>
          </ul>

          <div className="mobile-drawer-actions">
            {user ? (
              <>
                <Link
                  to={getDashboardUrl()}
                  className="btn-nav-primary"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Portal Dashboard →
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setMobileMenuOpen(false);
                  }}
                  className="btn-nav-ghost"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="btn-nav-ghost"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="btn-nav-primary"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Create Free Account
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
