import {useSeo} from '../hooks/useSeo';
// src/community/CommunityLayout.jsx
import { useState } from 'react';
import { Outlet, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  House,
  Compass,
  PlusCircle,
  BookmarkSimple,
  Bell
} from '@phosphor-icons/react';
import CommunitySidebar from './CommunitySidebar';
import {CircleFrame,People} from './People';
import './community.css';
import './circle.css';
import './feed.css';

export default function CommunityLayout() {
  const [, setActiveCategory] = useState('all');
  const [selectedTag, setSelectedTag] = useState('');
  const location = useLocation();
  const explore=location.pathname==='/community/explore';
  const feed=location.pathname==='/community';
  useSeo({
    title:explore?'Explore Community Posts | PikFinder':feed?'PikCircle | Design Feedback and Creative Community':'PikCircle | PikFinder',
    description:explore?'Discover recent projects, design topics and public creator profiles.':'Find a creator by name or @username. Share a project, ask for feedback and follow designers whose work you want to see.',
    canonical:'https://www.pikfinder.com'+location.pathname
  });
  const navigate = useNavigate();

  // If user clicks a category on sidebar, navigate to /community with cat filter
  const handleSelectCategory = (catId) => {
    setActiveCategory(catId);
    navigate(catId==='all'?'/community':'/community?cat='+encodeURIComponent(catId));
  };

  const isCreatePage = location.pathname.includes('/community/create');

  return (
    <div className="pikcircle-root">
      <div className="pikcircle-container"><CircleFrame>
        {/* Mobile Quick Navigation Bar */}
        <div className="pikcircle-mobile-nav-bar" role="navigation" aria-label="Mobile Navigation">
          <NavLink
            to="/community"
            end
            className={({ isActive }) => `pikcircle-mobile-nav-pill ${isActive ? 'active' : ''}`}
          >
            <House size={16} weight="fill" />
            <span>Feed</span>
          </NavLink>
          <NavLink
            to="/community/explore"
            className={({ isActive }) => `pikcircle-mobile-nav-pill ${isActive ? 'active' : ''}`}
          >
            <Compass size={16} weight="fill" />
            <span>Explore</span>
          </NavLink>
          <NavLink
            to="/community/create"
            className={({ isActive }) => `pikcircle-mobile-nav-pill ${isActive ? 'active' : ''}`}
          >
            <PlusCircle size={16} weight="fill" />
            <span>New Post</span>
          </NavLink>
          <NavLink
            to="/community/saved"
            className={({ isActive }) => `pikcircle-mobile-nav-pill ${isActive ? 'active' : ''}`}
          >
            <BookmarkSimple size={16} weight="fill" />
            <span>Saved</span>
          </NavLink>
          <NavLink
            to="/community/notifications"
            className={({ isActive }) => `pikcircle-mobile-nav-pill ${isActive ? 'active' : ''}`}
          >
            <Bell size={16} weight="fill" />
            <span>Alerts</span>
          </NavLink>
        </div>

        {/* 3-Column Community Grid */}
        <div className={isCreatePage?"pikcircle-layout-grid pc-writing":"pikcircle-layout-grid"}>
          {/* Left Navigation & Category Sidebar */}
          <CommunitySidebar
            activeCategory={new URLSearchParams(location.search).get('cat')||'all'}
            onSelectCategory={handleSelectCategory}
          />

          {/* Main Content Area */}
          <main className="pikcircle-main-col" id="pikcircle-main-content">
            <Outlet key={location.pathname}
              context={{
                activeCategory:'all',
                setActiveCategory,
                selectedTag,
                setSelectedTag
              }}
            />
          </main>

          {/* Right Discovery & Spotlight Sidebar */}
          {!isCreatePage && (
            <People/>
          )}
        </div>
      </CircleFrame></div>
    </div>
  );
}
