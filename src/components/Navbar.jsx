import React, { useContext, useState, useEffect } from 'react';
import { NavLink, Link, useNavigate, useLocation } from 'react-router-dom';
import { Heart, List, X, CaretDown, ArrowRight } from '@phosphor-icons/react';
import Logo from './Logo';
import { AppContext } from '../context/AppContext';
import ThemeToggle from './ThemeToggle';
import { SOCIAL_LINKS } from './Footer';
import { useTranslation } from 'react-i18next';
import { PAYMENTS_ENABLED } from '../config/features';

const NAV_ITEMS = [
  { to: '/', labelKey: 'nav.discover', fallback: 'Discover', end: true },
  { to: '/tools', labelKey: 'nav.free_tools', fallback: 'Free Tools' },
  { to: '/templates', labelKey: 'nav.templates', fallback: 'Templates' },
  { to: '/studio', labelKey: 'nav.studio', fallback: 'Studio', badge: 'Beta' },
  { to: '/business-automation', labelKey: 'nav.documents', fallback: 'Documents', badge: 'New' },
  { to: '/community', labelKey: 'nav.community', fallback: 'Community' },
  { to: '/blog', labelKey: 'nav.blog', fallback: 'Blog' },
  ...(PAYMENTS_ENABLED ? [{ to: '/products', labelKey: 'nav.pricing', fallback: 'Pricing' }] : []),
];

export default function Navbar() {
  const { t, i18n } = useTranslation();
  const { isLoggedIn, user, toggleAuthModal, logoutUser, favorites } = useContext(AppContext);
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  // Close the mobile menu whenever the route changes.
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  // Lock body scroll while the mobile menu is open.
  useEffect(() => {
    if (menuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  // Support ESC keyboard interaction to close mobile drawer
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && menuOpen) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [menuOpen]);

  // Close menu if window resizes to desktop breakpoint to prevent permanent scroll lock
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024 && menuOpen) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [menuOpen]);

  return (
    <header className="navbar" role="banner">
      <div className="navbar-inner">
        {/* Brand / Logo (Left) */}
        <Link to="/" className="navbar-brand" aria-label="PikFinder Homepage">
          <Logo size={32} />
        </Link>

        {/* Desktop Navigation Links (Center Group) */}
        <nav className="navbar-nav" aria-label="Main Navigation">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `nav-link-item ${isActive ? 'active' : ''}`}
            >
              <span>{t(item.labelKey, item.fallback)}</span>
              {item.badge && <span className="nav-badge">{item.badge}</span>}
            </NavLink>
          ))}
        </nav>

        {/* Desktop Header Actions (Right Group) */}
        <div className="navbar-actions">
          <ThemeToggle className="navbar-theme-btn" />

          <div className="navbar-lang-wrapper" title="Change Language">
            <select
              value={i18n.resolvedLanguage?.split('-')[0] || 'en'}
              onChange={(e) => i18n.changeLanguage(e.target.value)}
              className="navbar-lang-select"
              aria-label="Select language"
            >
              <option value="en">EN</option>
              <option value="es">ES</option>
              <option value="hi">HI</option>
              <option value="de">DE</option>
              <option value="pl">PL</option>
              <option value="fr">FR</option>
              <option value="it">IT</option>
              <option value="ur">UR</option>
              <option value="ro">RO</option>
            </select>
            <CaretDown size={11} weight="bold" className="navbar-lang-caret" />
          </div>

          {!isLoggedIn ? (
            <div className="navbar-auth-group">
              <button
                type="button"
                className="navbar-btn-login"
                onClick={() => toggleAuthModal('login')}
              >
                {t('nav.log_in')}
              </button>
              <button
                type="button"
                className="navbar-btn-signup"
                onClick={() => toggleAuthModal('signup')}
              >
                <span>{t('nav.sign_up')}</span>
                <ArrowRight size={14} weight="bold" />
              </button>
            </div>
          ) : (
            <div className="navbar-user-group">
              <Link to="/dashboard" className="navbar-btn-dashboard">
                <span>Dashboard</span>
              </Link>
              <button
                type="button"
                className="navbar-btn-fav"
                title={t('nav.my_favorites')}
                onClick={() => navigate('/favorites')}
              >
                <Heart weight="fill" size={17} />
                {favorites.length > 0 && (
                  <span className="fav-count-badge">{favorites.length}</span>
                )}
              </button>
              <div
                className="avatar-circle"
                title={user?.name ? `${user.name} (Click to open Dashboard)` : 'User'}
                onClick={() => navigate('/dashboard')}
                style={{ cursor: 'pointer' }}
              >
                {user?.photoURL ? (
                  <img src={user.photoURL} alt="" />
                ) : (
                  user?.name ? user.name.charAt(0).toUpperCase() : 'U'
                )}
              </div>
            </div>
          )}
        </div>

        {/* Mobile controls (Shown under 1024px) */}
        <div className="nav-mobile-controls">
          {!isLoggedIn ? (
            <button
              type="button"
              className="navbar-mobile-btn-signup"
              onClick={() => toggleAuthModal('signup')}
            >
              <span>{t('nav.sign_up')}</span>
            </button>
          ) : (
            <div
              className="avatar-circle avatar-circle-sm"
              title={user?.name ? `${user.name} (Click to open Dashboard)` : 'User'}
              onClick={() => navigate('/dashboard')}
              style={{ cursor: 'pointer' }}
            >
              {user?.photoURL ? (
                <img src={user.photoURL} alt="" />
              ) : (
                user?.name ? user.name.charAt(0).toUpperCase() : 'U'
              )}
            </div>
          )}
          <ThemeToggle className="navbar-theme-btn" />
          <button
            type="button"
            className="nav-hamburger"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? <X weight="bold" size={20} /> : <List weight="bold" size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <div
        className={`mobile-menu ${menuOpen ? 'open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="Mobile Navigation"
      >
        <div className="mobile-menu-header">
          <Link to="/" className="navbar-brand" onClick={() => setMenuOpen(false)}>
            <Logo size={28} />
          </Link>
          <button
            type="button"
            className="mobile-menu-close"
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
          >
            <X weight="bold" size={20} />
          </button>
        </div>

        <div className="mobile-menu-links">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `mobile-nav-item ${isActive ? 'active' : ''}`}
              onClick={() => setMenuOpen(false)}
            >
              <span>{t(item.labelKey, item.fallback)}</span>
              {item.badge && <span className="nav-badge">{item.badge}</span>}
            </NavLink>
          ))}
          <div className="mobile-menu-divider" />
          <NavLink
            to="/about"
            className={({ isActive }) => `mobile-nav-item ${isActive ? 'active' : ''}`}
            onClick={() => setMenuOpen(false)}
          >
            <span>{t('nav.about_us')}</span>
          </NavLink>
          {isLoggedIn && (
            <NavLink
              to="/favorites"
              className={({ isActive }) => `mobile-nav-item ${isActive ? 'active' : ''}`}
              onClick={() => setMenuOpen(false)}
            >
              <span>{t('nav.my_favorites')}</span>
              {favorites.length > 0 && (
                <span className="fav-count-badge static">{favorites.length}</span>
              )}
            </NavLink>
          )}
        </div>

        <div className="mobile-menu-footer">
          <div className="mobile-menu-lang">
            <span className="mobile-lang-label">Language</span>
            <div className="navbar-lang-wrapper full-width">
              <select
                value={i18n.resolvedLanguage?.split('-')[0] || 'en'}
                onChange={(e) => i18n.changeLanguage(e.target.value)}
                className="navbar-lang-select full-width"
                aria-label="Select language"
              >
                <option value="en">English (EN)</option>
                <option value="es">Español (ES)</option>
                <option value="hi">हिन्दी (HI)</option>
                <option value="de">Deutsch (DE)</option>
                <option value="pl">Polski (PL)</option>
                <option value="fr">Français (FR)</option>
                <option value="it">Italiano (IT)</option>
                <option value="ur">اردو (UR)</option>
                <option value="ro">Română (RO)</option>
              </select>
              <CaretDown size={12} weight="bold" className="navbar-lang-caret" />
            </div>
          </div>

          {!isLoggedIn ? (
            <div className="mobile-auth">
              <button
                type="button"
                className="btn-outline mobile-btn-login"
                onClick={() => {
                  setMenuOpen(false);
                  toggleAuthModal('login');
                }}
              >
                {t('nav.log_in')}
              </button>
              <button
                type="button"
                className="btn-primary mobile-btn-signup"
                onClick={() => {
                  setMenuOpen(false);
                  toggleAuthModal('signup');
                }}
              >
                <span>{t('nav.sign_up')}</span>
                <ArrowRight size={15} weight="bold" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="btn-outline mobile-btn-logout"
              onClick={() => {
                setMenuOpen(false);
                logoutUser();
              }}
            >
              {t('nav.log_out')}
            </button>
          )}

          <div className="mobile-menu-social">
            {SOCIAL_LINKS.map(({ label, href, Icon }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                title={label}
                aria-label={label}
              >
                <Icon size={20} />
              </a>
            ))}
          </div>
        </div>
      </div>

      {menuOpen && (
        <div
          className="mobile-menu-backdrop"
          onClick={() => setMenuOpen(false)}
          aria-hidden="true"
        />
      )}
    </header>
  );
}
