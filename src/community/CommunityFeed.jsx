import { useState, useEffect, useContext } from 'react';
import { useSearchParams, useNavigate, useOutletContext } from 'react-router-dom';
import {
  MagnifyingGlass,
  ArrowUpRight,
  Image as ImageIcon,
  ChatCircleDots,
  Question,
  ArrowClockwise,
  XCircle,
  Funnel
} from '@phosphor-icons/react';
import { AppContext } from '../context/AppContext';
import {
  fetchCommunityPosts,
  COMMUNITY_CATEGORIES
} from './communityService';
import PostCard from './PostCard';

const FEED_TABS = [
  { id: 'for-you', label: 'For You' },
  { id: 'latest', label: 'Latest' },
  { id: 'following', label: 'Following' },
  { id: 'popular', label: 'Popular' },
  { id: 'unanswered', label: 'Unanswered' },
];

export default function CommunityFeed() {
  const { isLoggedIn, user, toggleAuthModal } = useContext(AppContext);
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const outletCtx = useOutletContext() || {};

  const activeTab = searchParams.get('tab') || 'for-you';
  const activeCategory = searchParams.get('cat') || outletCtx.activeCategory || 'all';
  const tagParam = searchParams.get('tag') || outletCtx.selectedTag || '';

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [feedError,fail]=useState(false);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
      setPage(1);
    }, 280);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Load posts whenever filters change
  useEffect(() => {
    let isCurrent = true;
    fail(false);
    fetchCommunityPosts({
      category: activeCategory,
      tab: activeTab,
      searchQuery: tagParam ? `#${tagParam}` : debouncedQuery,
      page: 1,
      limitCount: 8,
      currentUserId: user?.uid
    })
      .then((res) => {
        if (!isCurrent) return;
        setPosts(res.posts);
        setHasMore(res.hasMore);
        setPage(1);
        setLoading(false);
      })
      .catch((err) => {
        if (!isCurrent) return;
        fail(true); setPosts([]);console.error('[PikCircle] Error loading posts:', err);
        setLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [activeTab, activeCategory, debouncedQuery, tagParam, user?.uid]);

  const handleLoadMore = async () => {
    setIsLoadingMore(true);
    try {
      const nextPage = page + 1;
      const res = await fetchCommunityPosts({
        category: activeCategory,
        tab: activeTab,
        searchQuery: tagParam ? `#${tagParam}` : debouncedQuery,
        page: nextPage,
        limitCount: 8,
        currentUserId: user?.uid
      });
      setPosts((prev) => [...prev, ...res.posts]);
      setHasMore(res.hasMore);
      setPage(nextPage);
    } catch (err) {
      console.error('[PikCircle] Error loading more posts:', err);
    } finally {
      setIsLoadingMore(false);
    }
  };

  const handleTabChange = (newTab) => {
    if(newTab===activeTab)return;
    setLoading(true);
    setPage(1);
    const newParams = new URLSearchParams(searchParams);
    if (newTab === 'for-you') {
      newParams.delete('tab');
    } else {
      newParams.set('tab', newTab);
    }
    setSearchParams(newParams);
  };

  const handleCategoryChange = (catId) => {
    setLoading(true);
    if (outletCtx.setActiveCategory) outletCtx.setActiveCategory(catId);
    setPage(1);
    const newParams = new URLSearchParams(searchParams);
    if (catId === 'all') {
      newParams.delete('cat');
    } else {
      newParams.set('cat', catId);
    }
    setSearchParams(newParams);
  };

  const handleTagClick = (tag) => {
    const clean = tag.replace(/^#/, '');
    if (outletCtx.setSelectedTag) outletCtx.setSelectedTag(clean);
    const newParams = new URLSearchParams(searchParams);
    newParams.set('tag', clean);
    setSearchParams(newParams);
  };

  const clearTagFilter = () => {
    if (outletCtx.setSelectedTag) outletCtx.setSelectedTag('');
    const newParams = new URLSearchParams(searchParams);
    newParams.delete('tag');
    setSearchParams(newParams);
  };

  const handlePostDeleted = (deletedPostId) => {
    setPosts((prev) => prev.filter((p) => p.postId !== deletedPostId));
  };

  const handleQuickComposerClick = (type) => {
    if (!isLoggedIn) {
      toggleAuthModal('login');
      return;
    }
    navigate('/community/create?type='+type);
  };

  const currentCatObj = COMMUNITY_CATEGORIES.find((c) => c.id === activeCategory);

  return (
    <div className="pikcircle-feed-wrapper">
      <h1 className="pc-sr">Community feed</h1>
      {/* Feed Filter Header */}
      {feedError&&<p role="alert">Feed unavailable. <button onClick={()=>window.location.reload()}>Reload</button></p>}
      <div className="pikcircle-feed-header">
        <div className="pikcircle-feed-tabs-row">
          {/* Tabs */}
          <div className="pikcircle-feed-tabs" role="tablist">
            {FEED_TABS.map((tab) => (
              <button
                key={tab.id}
                role="tab"
                aria-selected={activeTab === tab.id}
                type="button"
                className={`pikcircle-tab-btn ${activeTab === tab.id ? 'active' : ''}`}
                onClick={() => handleTabChange(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search Bar */}
          <div className="pikcircle-search-input-wrap">
            <MagnifyingGlass size={16} weight="bold" style={{ color: 'var(--text-muted)' }} />
            <input
              type="text"
              placeholder="Search posts"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search community posts"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                <XCircle size={15} weight="fill" />
              </button>
            )}
          </div>
        </div>

        {/* Active Filters Bar if tag or specific category is selected */}
        {(tagParam || (activeCategory && activeCategory !== 'all')) && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '12px', flexWrap: 'wrap', paddingTop: '10px', borderTop: '1px solid var(--border)' }}>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Funnel size={13} weight="bold" /> Filtering by:
            </span>

            {activeCategory && activeCategory !== 'all' && (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '3px 9px',
                  borderRadius: '999px',
                  background: 'rgba(139, 92, 246, 0.12)',
                  color: 'var(--primary)',
                  fontSize: '0.8rem',
                  fontWeight: '600'
                }}
              >
                <span>Category: {currentCatObj?.label || activeCategory}</span>
                <button
                  type="button"
                  onClick={() => handleCategoryChange('all')}
                  style={{ background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0 }}
                  title="Remove category filter"
                >
                  <XCircle size={14} weight="fill" />
                </button>
              </div>
            )}

            {tagParam && (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '3px 9px',
                  borderRadius: '999px',
                  background: 'rgba(236, 72, 153, 0.12)',
                  color: '#ec4899',
                  fontSize: '0.8rem',
                  fontWeight: '600'
                }}
              >
                <span>#{tagParam}</span>
                <button
                  type="button"
                  onClick={clearTagFilter}
                  style={{ background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0 }}
                  title="Clear tag filter"
                >
                  <XCircle size={14} weight="fill" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {!loading&&!feedError&&!posts.length&&!debouncedQuery&&!tagParam&&activeCategory==='all'&&activeTab==='for-you'&&
        <section className="pc-art">
          <div><small>PIKCIRCLE / SHOWCASE</small><h2>What are you<br/>working on?</h2>
          <p>Share a project, from the first sketch to the final design.</p>
          <button onClick={()=>handleQuickComposerClick('showcase')}>Share your work <ArrowUpRight size={17}/></button></div>
          <svg viewBox="0 0 300 300" aria-hidden="true">
            <g transform="rotate(14 150 150)"><rect x="82" y="33" width="190" height="238" rx="8" fill="#b2acff"/>
            {Array.from({length:11},(_,i)=><path key={i} d={'M'+(96+i*15)+' 47v210'} stroke="#6351ee" strokeWidth="6"/>)}</g>
            <g transform="rotate(-12 140 150)"><rect x="36" y="50" width="185" height="225" rx="8" fill="#fff3dc"/>
            <circle cx="129" cy="153" r="74" fill="#ff643e"/>
            <path d="M49 231L129 105 209 231Z" fill="#232143"/>
            <circle cx="129" cy="187" r="32" fill="#e0ff98"/>
            <path d="M51 65h29M51 258h155" stroke="#232143" strokeWidth="4"/></g>
            <g transform="translate(216 72)">{Array.from({length:10},(_,i)=><rect key={i} x="-6" y="-51" width="12" height="102" transform={'rotate('+i*18+')'} fill="#e1ff98"/>)}</g>
          </svg>
        </section>}
      <div className="pc-start">
        <button onClick={()=>handleQuickComposerClick('showcase')}><ImageIcon size={21}/> Showcase</button>
        <button onClick={()=>handleQuickComposerClick('feedback')}><ChatCircleDots size={21}/> Get feedback</button>
        <button onClick={()=>handleQuickComposerClick('question')}><Question size={21}/> Ask a question</button>
      </div>

      {/* Loading Skeleton */}
      {loading && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="pikcircle-post-card"
              style={{ minHeight: '180px', opacity: 0.6, animation: 'pulse 1.4s ease-in-out infinite' }}
            >
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center', marginBottom: '16px' }}>
                <div style={{ width: '42px', height: '42px', borderRadius: '50%', background: 'var(--border)' }} />
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div style={{ width: '120px', height: '14px', borderRadius: '4px', background: 'var(--border)' }} />
                  <div style={{ width: '80px', height: '10px', borderRadius: '4px', background: 'var(--border)' }} />
                </div>
              </div>
              <div style={{ width: '70%', height: '20px', borderRadius: '4px', background: 'var(--border)', marginBottom: '12px' }} />
              <div style={{ width: '100%', height: '14px', borderRadius: '4px', background: 'var(--border)', marginBottom: '8px' }} />
              <div style={{ width: '90%', height: '14px', borderRadius: '4px', background: 'var(--border)' }} />
            </div>
          ))}
        </div>
      )}

      {/* Posts List */}
      {!loading && posts.length > 0 && (
        <div className="pikcircle-posts-stream">
          {posts.map((post) => (
            <PostCard
              key={post.postId}
              post={post}
              onDelete={handlePostDeleted}
              onTagClick={handleTagClick}
            />
          ))}

          {/* Load More Button */}
          {hasMore && (
            <div style={{ textAlign: 'center', marginTop: '24px', marginBottom: '30px' }}>
              <button
                type="button"
                className="pikcircle-action-pill-btn"
                style={{ padding: '12px 28px', fontSize: '0.92rem', borderRadius: '999px' }}
                onClick={handleLoadMore}
                disabled={isLoadingMore}
              >
                {isLoadingMore ? (
                  <>
                    <ArrowClockwise size={18} className="spin" />
                    <span>Loading more inspiration...</span>
                  </>
                ) : (
                  <span>Load More Posts</span>
                )}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Empty State */}
      {!loading && !feedError && posts.length === 0 && (activeTab!=="for-you"||debouncedQuery||tagParam||activeCategory!=="all") && (
        <div className="pikcircle-empty-box">
          <ChatCircleDots className="pikcircle-empty-icon" weight="duotone" />
          <h3 className="pikcircle-empty-title">
            {activeTab === 'following'
              ? 'No posts from creators you follow yet'
              : 'No community posts found'}
          </h3>
          <p className="pikcircle-empty-desc">
            {activeTab === 'following'
              ? 'Open a creator profile and follow them to see their work here.'
              : debouncedQuery || tagParam
              ? 'Try searching for different keywords or clear your active tag and category filters.'
              : 'Be the first creator to start a conversation, share a design showcase, or ask a question!'}
          </p>

          <div style={{ display: 'flex', gap: '10px' }}>
            {(tagParam || debouncedQuery || (activeCategory && activeCategory !== 'all')) && (
              <button
                type="button"
                className="pikcircle-action-pill-btn"
                onClick={() => {
                  setSearchQuery('');setSearchParams({});
                }}
              >
                Reset All Filters
              </button>
            )}

          </div>
        </div>
      )}
    </div>
  );
}
