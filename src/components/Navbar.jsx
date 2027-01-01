import UpdatesBell from './UpdatesBell';
import { createPortal } from 'react-dom';
import { useContext, useState, useEffect, useRef } from 'react';
import { NavLink, Link, useNavigate, useLocation } from 'react-router-dom';
import { MagnifyingGlass, List, X, CaretDown } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import Logo from './Logo';
import ThemeToggle from './ThemeToggle';
import { AppContext } from '../context/AppContext';
import { Button, IconButton } from './ui/Button';

function productLink(path) {
  const host = {'/studio':'studio','/pdf-editor':'pdf','/community':'pikcircle'}[path];
  if (!host || typeof window === 'undefined' || window.parent !== window ||
      !['www.pikfinder.com','pikfinder.com'].includes(window.location.hostname)) return path;
  return 'https://'+host+'.pikfinder.com/'+(window.location.hostname==='pikfinder.com'?'?pfHost=apex':'');
}

const TOOLS_MENU = {
  prepare: [
    { label: 'Smart Batch Processor', desc: 'Bulk resize, compress, convert & ZIP', to: '/tools/smart-batch-processor' },
    { label: 'PikFinder WebKit', desc: 'Responsive srcset, AVIF/WebP & favicons', to: '/tools/pikfinder-webkit' },
    { label: 'Product Image Studio', desc: 'AI cutouts, white/custom bg & SKU export', to: '/tools/product-image-studio' },
    { label: 'Image to Link', desc: 'Upload a photo and copy its public URL', to: '/tools/image-to-link' },
    { label: 'Compress Image', desc: 'Exact KB limits or quality slider', to: '/tools/compress-image' },
    { label: 'Background Remover', desc: 'Cutouts inside your browser', to: '/tools/background-remover' },
    { label: 'All Free Tools', desc: 'Browse complete image and PDF index', to: '/tools' },
  ],
  make: [
    { label: 'Exam Form Kit', desc: 'Exact KB photos, signatures and A4 prints', to: '/exam-form-kit' },
    { label: 'ATS Resume Maker', desc: 'Job-specific resume PDFs', to: '/ats-resume-maker' },
    { label: 'Certificates & ID Cards', desc: 'Print up to 100 from Excel', to: '/bulk-certificates-id-cards' },
    { label: 'Marriage Biodata Maker', desc: 'Hindi, Punjabi and English PDF designs', to: '/marriage-biodata-maker' },
    { label: 'Pik PDF Editor', desc: 'Edit, sign and export PDFs', to: '/pdf-editor' },
    { label: 'PikVideo', desc: 'Edit video, cut clips and create reels', to: '/video-editor' },
    { label: 'Pik Studio', desc: 'Canvas design editor, PNG/SVG/PDF export', to: '/studio' },
    { label: 'Templates', desc: 'Quotes, invoices, cards, certificates', to: '/templates' },
    { label: 'Documents', desc: 'Batch documents from records or CSV', to: '/business-automation' },
    { label: 'QR Code Generator', desc: 'Static print codes and managed dynamic links', to: '/tools/qr-code-generator' },
  ],
};

const SOLUTIONS_MENU = {
  business: [
    { label: 'PikFinder for Zoho', desc: 'Turn Zoho CRM deals into branded quote PDFs', to: '/pikfinder-for-zoho' },
    { label: 'Document Automation', desc: 'Batch invoices, certificates, and quotes from CSV', to: '/business-automation' },
    { label: 'Templates', desc: 'Editable quote, invoice, and social layouts', to: '/templates' },
  ],
  ecosystem: [
    { label: 'Developers API', desc: 'REST endpoints and API key management', to: '/developers' },
    { label: 'Plugins & Figma', desc: 'Figma plugin and Pik.ai (in development)', to: '/plugins' },
    { label: 'MCP Hub', desc: 'Connect AI assistants to PikFinder search', to: '/mcp' },
    { label: 'Blog', desc: 'Guides, tutorials, and product updates', to: '/blog' },
    { label: 'Community', desc: 'Explore shared creator work', to: '/community' },
  ],
};

const WORKSPACE_LINKS = [
  { label: 'Dashboard', to: '/dashboard' },
  { label: 'Pik Studio', to: '/studio' },
  { label: 'Documents', to: '/business' },
  { label: 'Templates', to: '/templates' },
  { label: 'My QR Codes', to: '/qr-codes' },
  { label: 'Collections', to: '/collections' },
  { label: 'Settings', to: '/settings' },
];

export default function Navbar() {
  const { t, i18n } = useTranslation();
  const { isLoggedIn, user, canAccessAdmin, toggleAuthModal, logoutUser } = useContext(AppContext);
  const navigate = useNavigate();
  const location = useLocation();

  const headerRef = useRef(null);
  const toolsMenuRef = useRef(null);
  const solutionsMenuRef = useRef(null);
  const accountMenuRef = useRef(null);
  const mobileSheetRef = useRef(null);
  const mobileSearchInputRef = useRef(null);

  const [toolsOpen, setToolsOpen] = useState(false);
  const [solutionsOpen, setSolutionsOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [mobileQuery, setMobileQuery] = useState('');

  const routeKey = `${location.pathname}${location.search}`;
  const isSearchRoute = location.pathname === '/search';
  const [lastRouteKey, setLastRouteKey] = useState(routeKey);
  if (routeKey !== lastRouteKey) {
    setLastRouteKey(routeKey);
    if (toolsOpen) setToolsOpen(false);
    if (solutionsOpen) setSolutionsOpen(false);
    if (accountOpen) setAccountOpen(false);
    if (mobileMenuOpen) setMobileMenuOpen(false);
    if (mobileSearchOpen) setMobileSearchOpen(false);
  }

  useEffect(() => {
    const el = headerRef.current;
    if (!el) return undefined;
    const updateHeight = () => {
      const h = el.offsetHeight;
      if (h > 0) {
        document.documentElement.style.setProperty('--header-h', `${h}px`);
        document.documentElement.style.setProperty('--nav-height', `${h}px`);
      }
    };
    updateHeight();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(updateHeight);
    ro.observe(el);
    return () => ro.disconnect();
  }, [mobileSearchOpen]);

  useEffect(() => {
    const onPointerDown = (e) => {
      if (toolsOpen && toolsMenuRef.current && !toolsMenuRef.current.contains(e.target)) {
        setToolsOpen(false);
      }
      if (solutionsOpen && solutionsMenuRef.current && !solutionsMenuRef.current.contains(e.target)) {
        setSolutionsOpen(false);
      }
      if (accountOpen && accountMenuRef.current && !accountMenuRef.current.contains(e.target)) {
        setAccountOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [toolsOpen, solutionsOpen, accountOpen]);

  useEffect(() => {
    if (!mobileMenuOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      const sheet = mobileSheetRef.current;
      const first = sheet?.querySelector('button, [href]');
      first?.focus();
    }, 20);

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        return;
      }
      if (e.key === 'Tab' && mobileSheetRef.current) {
        const focusables = [...mobileSheetRef.current.querySelectorAll('a[href], button:not([disabled]), select:not([disabled])')];
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    const onEsc = (e) => {
      if (e.key === 'Escape') {
        setToolsOpen(false);
        setSolutionsOpen(false);
        setAccountOpen(false);
      }
    };
    const onResize = () => {
      if (window.innerWidth >= 1024) {
        setMobileMenuOpen(false);
        setMobileSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onEsc);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('keydown', onEsc);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  const handleMobileSearchSubmit = (e) => {
    e.preventDefault();
    const term = mobileQuery.trim();
    setMobileSearchOpen(false);
    navigate(term ? `/search?q=${encodeURIComponent(term)}&type=photo` : '/search');
  };

  return (
    <header ref={headerRef} className="site-header" role="banner">
      <a href="#main-content" className="sr-only focus:not-sr-only" style={{ position: 'absolute', left: 12, top: 8, zIndex: 1000 }}>
        Skip to main content
      </a>

      <div className="site-header-inner">
        <Link to="/" className="site-brand" aria-label="PikFinder Home" translate="no">
          <Logo size={28} animated={false} />
        </Link>

        {/* Primary nav: Discover, Tools, Studio, Solutions */}
        <nav className="site-nav" aria-label="Main navigation">
          <div className="site-nav-item">
            <NavLink to="/search" className={({ isActive }) => `site-nav-link ${isActive ? 'active' : ''}`}>
              Discover
            </NavLink>
          </div>

          <div className="site-nav-item" ref={toolsMenuRef}>
            <button
              type="button"
              className={`site-nav-link ${location.pathname.startsWith('/tools') ? 'active' : ''}`}
              aria-expanded={toolsOpen}
              aria-haspopup="true"
              onClick={() => {
                setSolutionsOpen(false);
                setToolsOpen((o) => !o);
              }}
            >
              <span>Tools</span>
              <CaretDown size={13} weight="bold" aria-hidden="true" />
            </button>

            {toolsOpen && (
              <div className="site-tools-popover" role="region" aria-label="Tools and workflows">
                <div className="site-popover-col">
                  <h3>Prepare files</h3>
                  {TOOLS_MENU.prepare.map((item) => (
                    <Link key={item.to} to={productLink(item.to)} className="site-popover-link" onClick={() => setToolsOpen(false)}>
                      {item.label}
                      <span>{item.desc}</span>
                    </Link>
                  ))}
                </div>
                <div className="site-popover-col">
                  <h3>Make</h3>
                  {TOOLS_MENU.make.map((item) => (
                    <Link key={item.to} to={productLink(item.to)} className="site-popover-link" onClick={() => setToolsOpen(false)}>
                      {item.label}
                      <span>{item.desc}</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="site-nav-item">
            <NavLink to={productLink("/studio")} className={({ isActive }) => `site-nav-link ${isActive ? 'active' : ''}`}>
              Pik Studio
            </NavLink>
          </div>

          <div className="site-nav-item" ref={solutionsMenuRef}>
            <button
              type="button"
              className={`site-nav-link ${['/pikfinder-for-zoho', '/developers', '/plugins', '/mcp', '/business-automation'].includes(location.pathname) ? 'active' : ''}`}
              aria-expanded={solutionsOpen}
              aria-haspopup="true"
              onClick={() => {
                setToolsOpen(false);
                setSolutionsOpen((o) => !o);
              }}
            >
              <span>Solutions</span>
              <CaretDown size={13} weight="bold" aria-hidden="true" />
            </button>

            {solutionsOpen && (
              <div className="site-tools-popover" role="region" aria-label="Solutions and ecosystem">
                <div className="site-popover-col">
                  <h3>Business &amp; Zoho</h3>
                  {SOLUTIONS_MENU.business.map((item) => (
                    <Link key={item.to} to={productLink(item.to)} className="site-popover-link" onClick={() => setSolutionsOpen(false)}>
                      {item.label}
                      <span>{item.desc}</span>
                    </Link>
                  ))}
                </div>
                <div className="site-popover-col">
                  <h3>Developers &amp; Resources</h3>
                  {SOLUTIONS_MENU.ecosystem.map((item) => (
                    <Link key={item.to} to={productLink(item.to)} className="site-popover-link" onClick={() => setSolutionsOpen(false)}>
                      {item.label}
                      <span>{item.desc}</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </nav>

        {isLoggedIn && <UpdatesBell />}
        <div className="site-header-actions">
          <ThemeToggle />

          <select
            value={i18n.resolvedLanguage?.split('-')[0] || 'en'}
            onChange={(e) => i18n.changeLanguage(e.target.value)}
            className="site-lang-select"
            aria-label="Language"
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

          {!isLoggedIn ? (
            <>
              <Button variant="tertiary" size="md" onClick={() => toggleAuthModal('login')}>
                {t('nav.log_in', 'Log in')}
              </Button>
              <Button variant="primary" size="md" onClick={() => toggleAuthModal('signup')}>
                Get started free
              </Button>
            </>
          ) : (
            <>
              <Link to="/dashboard" className="lt-btn lt-btn-secondary lt-btn-md">
                Workspace
              </Link>
              <div className="site-avatar-wrap" ref={accountMenuRef}>
                <button
                  type="button"
                  className="site-avatar-btn"
                  aria-label="Account menu"
                  aria-expanded={accountOpen}
                  aria-haspopup="menu"
                  onClick={() => setAccountOpen((o) => !o)}
                >
                  <span className="site-avatar-mark">
                    {user?.photoURL ? (
                      <img src={user.photoURL} alt={user.name || 'Account'} />
                    ) : (
                      (user?.name || 'U').charAt(0).toUpperCase()
                    )}
                  </span>
                  <CaretDown size={13} aria-hidden="true" />
                </button>

                {accountOpen && (
                  <div className="site-account-menu" role="menu">
                    {canAccessAdmin&&<Link to="/admin" role="menuitem" onClick={()=>setAccountOpen(false)}>Admin Dashboard</Link>}
                    {WORKSPACE_LINKS.map((item) => (
                      <Link key={item.to} to={productLink(item.to)} role="menuitem" onClick={() => setAccountOpen(false)}>
                        {item.label}
                      </Link>
                    ))}
                    <button
                      type="button"
                      role="menuitem"
                      style={{ borderTop: '1px solid var(--rule)', marginTop: 4, paddingTop: 8, color: 'var(--danger)' }}
                      onClick={() => {
                        setAccountOpen(false);
                        logoutUser();
                      }}
                    >
                      Log out
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        <div className="site-mobile-actions">
          {/* Search page has its own query bar; no duplicate trigger there. */}
          {!isSearchRoute && (
          <IconButton
            label={mobileSearchOpen ? 'Close search' : 'Open search'}
            aria-expanded={mobileSearchOpen}
            onClick={() => {
              setMobileSearchOpen((o) => {
                const next = !o;
                if (next) window.setTimeout(() => mobileSearchInputRef.current?.focus(), 40);
                return next;
              });
            }}
          >
            {mobileSearchOpen ? <X size={18} aria-hidden="true" /> : <MagnifyingGlass size={18} aria-hidden="true" />}
          </IconButton>
          )}

          <ThemeToggle />

          <IconButton
            label="Open navigation menu"
            aria-controls={mobileMenuOpen ? "mobile-navigation" : undefined}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen(true)}
          >
            <List size={24} weight="bold" aria-hidden="true" />
          </IconButton>
        </div>
      </div>

      {mobileSearchOpen && !isSearchRoute && (
        <div className="site-mobile-searchbar">
          <form onSubmit={handleMobileSearchSubmit} role="search" aria-label="Search stock media">
            <label htmlFor="mobile-header-search" className="sr-only">Search photos, videos, or icons</label>
            <input
              ref={mobileSearchInputRef}
              id="mobile-header-search"
              type="search"
              className="lt-input"
              placeholder="Search photos, videos, icons…"
              value={mobileQuery}
              onChange={(e) => setMobileQuery(e.target.value)}
            />
            <Button type="submit" variant="primary" size="md">
              Search
            </Button>
          </form>
        </div>
      )}

      {mobileMenuOpen && createPortal(
        <div
          id="mobile-navigation" ref={mobileSheetRef}
          className="site-mobile-sheet"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <div className="site-mobile-sheet-head">
            <Link to="/" className="site-brand" onClick={() => setMobileMenuOpen(false)}>
              <Logo size={26} animated={false} />
            </Link>
            <IconButton label="Close navigation menu" onClick={() => setMobileMenuOpen(false)}>
              <X size={20} aria-hidden="true" />
            </IconButton>
          </div>

          <nav className="site-mobile-nav-list" aria-label="Primary mobile links">
            <NavLink to="/search" className="site-mobile-nav-link" onClick={() => setMobileMenuOpen(false)}>
              Discover
            </NavLink>
            <NavLink to="/marriage-biodata-maker" className="site-mobile-nav-link" onClick={() => setMobileMenuOpen(false)}>Marriage Biodata Maker</NavLink>
            <NavLink to="/tools" className="site-mobile-nav-link" onClick={() => setMobileMenuOpen(false)}>
              Free Tools
            </NavLink>
            <NavLink to="/video-editor" className="site-mobile-nav-link" onClick={() => setMobileMenuOpen(false)}>PikVideo</NavLink>
            <NavLink to={productLink("/studio")} className="site-mobile-nav-link" onClick={() => setMobileMenuOpen(false)}>
              Pik Studio
            </NavLink>
            <NavLink to="/pikfinder-for-zoho" className="site-mobile-nav-link" onClick={() => setMobileMenuOpen(false)}>
              PikFinder for Zoho
            </NavLink>
          </nav>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 20 }}>
            <Link to={productLink("/community")} className="lt-btn lt-btn-secondary lt-btn-md" onClick={() => setMobileMenuOpen(false)}>
              Community
            </Link>
            <Link to="/templates" className="lt-btn lt-btn-secondary lt-btn-md" onClick={() => setMobileMenuOpen(false)}>
              Templates
            </Link>
            <Link to="/business-automation" className="lt-btn lt-btn-secondary lt-btn-md" onClick={() => setMobileMenuOpen(false)}>
              Documents
            </Link>
            <Link to="/qr-codes" className="lt-btn lt-btn-secondary lt-btn-md" onClick={() => setMobileMenuOpen(false)}>
              QR Codes
            </Link>
          </div>

          <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
            {!isLoggedIn ? (
              <>
                <Button variant="primary" size="lg" onClick={() => { setMobileMenuOpen(false); toggleAuthModal('signup'); }}>
                  {t('nav.sign_up', 'Sign up')}
                </Button>
                <Button variant="secondary" size="lg" onClick={() => { setMobileMenuOpen(false); toggleAuthModal('login'); }}>
                  {t('nav.log_in', 'Log in')}
                </Button>
              </>
            ) : (
              <>
                <Link to="/dashboard" className="lt-btn lt-btn-primary lt-btn-lg" onClick={() => setMobileMenuOpen(false)}>
                  Open Workspace
                </Link>
                <Link to="/settings" className="lt-btn lt-btn-secondary lt-btn-lg" onClick={() => setMobileMenuOpen(false)}>
                  Settings
                </Link>
                <Button variant="destructive" size="md" onClick={() => { setMobileMenuOpen(false); logoutUser(); }}>
                  Log out
                </Button>
              </>
            )}
          </div>
        </div>,
        document.body
      )}
    </header>
  );
}
