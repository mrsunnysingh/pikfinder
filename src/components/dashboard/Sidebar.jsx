import React, { useContext } from 'react';
import { NavLink } from 'react-router-dom';
import Logo from '../Logo';
import { AppContext } from '../../context/AppContext';
import {
  House,
  Images, FilmStrip,
  MagnifyingGlass,
  Wrench,
  PaintBrush,
  QrCode,
  FolderSimple,
  Heart,
  FilePdf,
  Buildings,
  UsersThree,
  Gear,
  ChartLineUp,
  X,
} from '@phosphor-icons/react';
import ThemeToggle from '../ThemeToggle';


export default function Sidebar({ open = false, onClose = () => {} }) {
  const { canAccessAdmin:isAdmin,hasPro } = useContext(AppContext);
  const linkClass = ({ isActive }) => (isActive ? 'nav-item active' : 'nav-item');

  return (
    <aside className={`dashboard-sidebar modern-sidebar${open ? ' open' : ''}`} aria-label="Dashboard Navigation">
      <div className="sidebar-header">
        <NavLink to="/" className="logo" onClick={onClose} title="PikFinder Home">
          <Logo size={28} />
        </NavLink>
        <button type="button" className="sidebar-close" onClick={onClose} aria-label="Close menu">
          <X weight="bold" />
        </button>
      </div>

      <div className="sidebar-scrollable">
        <div className="sidebar-section-label">{hasPro?'Creator Pro':'Workspace'}</div>
        <nav className="sidebar-nav">
          {isAdmin && (
            <NavLink to="/admin" className={linkClass} onClick={onClose}>
              <ChartLineUp size={18} aria-hidden="true" /> <span>Admin Dashboard</span>
            </NavLink>
          )}
          <NavLink to="/dashboard" className={linkClass} end onClick={onClose}>
            <House size={18} aria-hidden="true" /> <span>Overview</span>
          </NavLink>
          <NavLink to="/dashboard/carousel" className={linkClass} onClick={onClose}>
            <Images size={18} aria-hidden="true" /> <span>Carousel designer · Pro</span>
          </NavLink>
          <NavLink to="/dashboard/social-exports" className={linkClass} onClick={onClose}>
            <Images size={18} aria-hidden="true" /> <span>Social exports · Pro</span>
          </NavLink>
          <NavLink to="/search" className={linkClass} onClick={onClose}>
            <MagnifyingGlass size={18} aria-hidden="true" /> <span>Discover / Search</span>
          </NavLink>
          <NavLink to="/tools" className={linkClass} onClick={onClose}>
            <Wrench size={18} aria-hidden="true" /> <span>Free Tools</span>
          </NavLink>
          <NavLink to="/video-editor" className={linkClass} onClick={onClose}><FilmStrip size={18} aria-hidden="true"/><span>PikVideo</span></NavLink>
          <NavLink to="/studio" className={linkClass} onClick={onClose}>
            <PaintBrush size={18} aria-hidden="true" /> <span>Studio</span>
          </NavLink>
          <NavLink to="/qr-codes" className={linkClass} onClick={onClose}>
            <QrCode size={18} aria-hidden="true" /> <span>My QR Codes</span>
          </NavLink>
          <NavLink to="/collections" className={linkClass} onClick={onClose}>
            <FolderSimple size={18} aria-hidden="true" /> <span>Saved &amp; Collections</span>
          </NavLink>
          <NavLink to="/favorites" className={linkClass} onClick={onClose}>
            <Heart size={18} aria-hidden="true" /> <span>Favorites</span>
          </NavLink>
        </nav>

        <div className="sidebar-section-label">More Tools</div>
        <nav className="sidebar-nav">
          <NavLink to="/pdf-editor" className={linkClass} onClick={onClose}>
            <FilePdf size={18} aria-hidden="true" /> <span>PDF Editor</span>
          </NavLink>
          <NavLink to="/business" className={linkClass} onClick={onClose}>
            <Buildings size={18} aria-hidden="true" /> <span>Document Generator</span>
          </NavLink>
          <NavLink to="/community" className={linkClass} onClick={onClose}>
            <UsersThree size={18} aria-hidden="true" /> <span>Community</span>
          </NavLink>
          <NavLink to="/settings" className={linkClass} onClick={onClose}>
            <Gear size={18} aria-hidden="true" /> <span>Settings</span>
          </NavLink>

        </nav>
      </div>

      <div className="sidebar-footer-controls">
        <ThemeToggle />
      </div>
    </aside>
  );
}
