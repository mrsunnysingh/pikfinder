import UpdatesBell from '../UpdatesBell';
import React, { useContext, useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MagnifyingGlass, List } from '@phosphor-icons/react';
import { AppContext } from '../../context/AppContext';
import ProfileDropdown from './ProfileDropdown';
import ThemeToggle from '../ThemeToggle';
export default function DashboardHeader({ onMenu = () => {} }) {
  const { user } = useContext(AppContext);
  const navigate = useNavigate();
  const [term, setTerm] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) setIsDropdownOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const submitSearch = (e) => {
    e.preventDefault();
    if (!term.trim()) return;
    navigate(`/search?q=${encodeURIComponent(term.trim())}`);
  };

  return (
    <header className="dashboard-header">
      <button type="button" className="dashboard-menu-btn" onClick={onMenu} aria-label="Open menu">
        <List weight="bold" />
      </button>
      <div className="header-left">
        <form className="dashboard-header-search" onSubmit={submitSearch}>
          <MagnifyingGlass aria-hidden="true" />
          <input
            type="search"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="Search PikFinder..."
            aria-label="Search PikFinder"
          />
        </form>
      </div>

      <div className="header-right">
        <UpdatesBell />
        <ThemeToggle />

        <div className="profile-menu-container" ref={dropdownRef}>
          <button
            type="button"
            className="avatar-circle"
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            aria-label="Open account menu"
          >
            {user?.photoURL ? <img src={user.photoURL} alt="" /> : (user?.name ? user.name.charAt(0).toUpperCase() : 'U')}
          </button>

          {isDropdownOpen && <ProfileDropdown onClose={() => setIsDropdownOpen(false)} />}
        </div>
      </div>
    </header>
  );
}
