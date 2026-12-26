import {Author} from './People';
// src/community/PostCard.jsx
import { useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Heart,
  ChatCircle,
  BookmarkSimple,
  ShareNetwork,
  DotsThree,
  ArrowSquareOut,
  Trash,
  WarningCircle,
  LinkSimple,
  PencilSimple
} from '@phosphor-icons/react';
import { AppContext } from '../context/AppContext';
import {
  POST_TYPES,
  COMMUNITY_CATEGORIES,
  toggleLikePost,
  isPostLikedByUser,
  toggleSavePost,
  isPostSavedByUser,
  deleteCommunityPost
} from './communityService';
import { useToast } from '../components/Toast';
import ReportModal from './ReportModal';
import EditPostModal from './EditPostModal';
import { formatRelativeTime } from './timeUtils';

export default function PostCard({ post, onDelete = () => {}, onUpdate = () => {}, onTagClick = () => {} }) {
  const { isLoggedIn, user, toggleAuthModal } = useContext(AppContext);
  const toast = useToast();
  const navigate = useNavigate();

  const [currentPost, setCurrentPost] = useState(post);
  const [isLiked, setIsLiked] = useState(() => isPostLikedByUser(post.postId, user?.uid));
  const [likeCount, setLikeCount] = useState(post.likeCount || 0);
  const [isSaved, setIsSaved] = useState(() => isPostSavedByUser(post.postId, user?.uid));
  const [saveCount, setSaveCount] = useState(post.saveCount || 0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const isOwner = user?.uid === currentPost.authorId;
  const postTypeInfo = POST_TYPES.find(t => t.id === currentPost.type) || POST_TYPES[0];
  const catInfo = COMMUNITY_CATEGORIES.find(c => c.id === currentPost.category);

  const handleLike = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isLoggedIn) {
      toggleAuthModal('login');
      return;
    }
    // Optimistic UI
    const prevLiked = isLiked;
    const prevCount = likeCount;
    setIsLiked(!prevLiked);
    setLikeCount(prevCount + (prevLiked ? -1 : 1));

    try {
      const res = await toggleLikePost(post.postId, user);
      setIsLiked(res.isLiked);
      setLikeCount(res.likeCount);
    } catch (err) {
      setIsLiked(prevLiked);
      setLikeCount(prevCount);
      toast(err.message || 'Like failed', 'error');
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isLoggedIn) {
      toggleAuthModal('login');
      return;
    }
    const prevSaved = isSaved;
    const prevCount = saveCount;
    setIsSaved(!prevSaved);
    setSaveCount(prevCount + (prevSaved ? -1 : 1));

    try {
      const res = await toggleSavePost(post.postId, user);
      setIsSaved(res.isSaved);
      setSaveCount(res.saveCount);
      toast(res.isSaved ? 'Post saved to your bookmarks!' : 'Post removed from saved.', 'info');
    } catch (err) {
      setIsSaved(prevSaved);
      setSaveCount(prevCount);
      toast(err.message || 'Save failed', 'error');
    }
  };

  const handleShare = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const url = `${window.location.origin}/community/post/${post.postId}`;
    if (navigator.share) {
      navigator.share({ title: post.title, url }).catch(() => {});
    } else {
      navigator.clipboard.writeText(url);
      toast('Post link copied to clipboard!', 'success');
    }
  };

  const handleDelete = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this post?')) return;
    setIsDeleting(true);
    try {
      await deleteCommunityPost(post.postId, user.uid);
      toast('Post deleted successfully.', 'info');
      onDelete(post.postId);
    } catch (err) {
      toast(err.message || 'Could not delete post', 'error');
      setIsDeleting(false);
    }
  };

  return (
    <article className="pikcircle-post-card" aria-label={post.title}>
      {reportOpen && (
        <ReportModal
          targetType="post"
          targetId={currentPost.postId}
          onClose={() => setReportOpen(false)}
        />
      )}

      {/* Edit Post Modal */}
      {editOpen && (
        <EditPostModal
          post={currentPost}
          isOpen={editOpen}
          onClose={() => setEditOpen(false)}
          onPostUpdated={(updated) => {
            setCurrentPost(updated);
            onUpdate(updated);
          }}
        />
      )}

      {/* Header with Author and Type badge */}
      <div className="pikcircle-post-header">
        <div className="pikcircle-author-meta">
          <Link to={`/community/profile/${"id-"+currentPost.authorId}`}>
            <img
              src={currentPost.authorAvatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
              alt={currentPost.authorName}
              className="pikcircle-user-avatar"
              loading="lazy"
            />
          </Link>
          <div className="pikcircle-author-info">
            <Link to={`/community/profile/${"id-"+currentPost.authorId}`} className="pikcircle-author-name">
              <Author uid={currentPost.authorId} name={currentPost.authorName}/>
            </Link>
            <div className="pikcircle-author-handle">
              <span><Author uid={currentPost.authorId} handle/></span>
              <span>•</span>
              <time dateTime={new Date(currentPost.createdAt).toISOString()}>{formatRelativeTime(currentPost.createdAt)}</time>
            </div>
          </div>
        </div>

        <div className="pikcircle-post-badges-wrap">
          <span
            className="pikcircle-type-badge"
            style={{
              backgroundColor: `${postTypeInfo.color}18`,
              color: postTypeInfo.color,
              border: `1px solid ${postTypeInfo.color}35`
            }}
          >
            {postTypeInfo.badge}
          </span>
          {catInfo && (
            <span className="pikcircle-cat-badge">
              {catInfo.label}
            </span>
          )}

          <div className="pikcircle-menu-wrapper">
            <button
              type="button"
              className="pikcircle-dots-btn"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label="Post options"
            >
              <DotsThree size={20} weight="bold" />
            </button>

            {menuOpen && (
              <div className="pikcircle-dropdown-menu" onClick={() => setMenuOpen(false)}>
                <button type="button" className="pikcircle-menu-item" onClick={handleShare}>
                  <LinkSimple size={16} /> Copy Link
                </button>
                {isOwner && (
                  <button
                    type="button"
                    className="pikcircle-menu-item"
                    onClick={() => setEditOpen(true)}
                  >
                    <PencilSimple size={16} /> Edit Post
                  </button>
                )}
                {isOwner && (
                  <button
                    type="button"
                    className="pikcircle-menu-item danger"
                    onClick={handleDelete}
                    disabled={isDeleting}
                  >
                    <Trash size={16} /> Delete Post
                  </button>
                )}
                <button
                  type="button"
                  className="pikcircle-menu-item"
                  onClick={() => setReportOpen(true)}
                >
                  <WarningCircle size={16} /> Report
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Title */}
      <Link to={`/community/post/${currentPost.postId}`} className="pikcircle-post-title">
        {currentPost.title}
      </Link>

      {/* Content body */}
      <p className="pikcircle-post-body">
        {currentPost.content}
      </p>

      {/* Image Attachments */}
      {currentPost.imageAttachments && currentPost.imageAttachments.length > 0 && (
        <div className={`pikcircle-images-gallery ${currentPost.imageAttachments.length === 1 ? 'single' : 'double'}`}>
          {currentPost.imageAttachments.map((img, idx) => (
            <div
              key={idx}
              className="pikcircle-image-wrapper"
              onClick={() => navigate(`/community/post/${currentPost.postId}`)}
            >
              <img
                src={img.url}
                alt={img.alt || currentPost.title}
                loading="lazy"
              />
            </div>
          ))}
        </div>
      )}

      {/* External Resource Card */}
      {currentPost.resourceUrl && (
        <a
          href={currentPost.resourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="pikcircle-resource-card"
        >
          <div className="pikcircle-resource-info">
            <ArrowSquareOut size={20} weight="bold" style={{ color: 'var(--primary)', flexShrink: 0 }} />
            <div className="pikcircle-resource-link">{currentPost.resourceUrl}</div>
          </div>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-subtle)' }}>Visit Link ↗</span>
        </a>
      )}

      {/* Tags */}
      {currentPost.tags && currentPost.tags.length > 0 && (
        <div className="pikcircle-tags-row">
          {currentPost.tags.map((tag) => (
            <button
              key={tag}
              type="button"
              className="pikcircle-tag-chip"
              onClick={() => onTagClick(tag)}
            >
              #{tag}
            </button>
          ))}
        </div>
      )}

      {/* Action Bar */}
      <div className="pikcircle-post-actions">
        <div className="pikcircle-action-group">
          {/* Like */}
          <button
            type="button"
            className={`pikcircle-action-btn like-btn ${isLiked ? 'active' : ''}`}
            onClick={handleLike}
            title={isLiked ? 'Unlike' : 'Like'}
          >
            <Heart size={18} weight={isLiked ? 'fill' : 'bold'} />
            <span>{likeCount}</span>
          </button>

          {/* Comment */}
          <Link
            to={`/community/post/${currentPost.postId}#comments`}
            className="pikcircle-action-btn"
            title="Join discussion"
          >
            <ChatCircle size={18} weight="bold" />
            <span>{currentPost.commentCount || 0}</span>
          </Link>
        </div>

        <div className="pikcircle-action-group">
          {/* Save */}
          <button
            type="button"
            className={`pikcircle-action-btn save-btn ${isSaved ? 'active' : ''}`}
            onClick={handleSave}
            title={isSaved ? 'Remove from saved' : 'Save post'}
          >
            <BookmarkSimple size={18} weight={isSaved ? 'fill' : 'bold'} />
          </button>

          {/* Share */}
          <button
            type="button"
            className="pikcircle-action-btn"
            onClick={handleShare}
            title="Share post"
          >
            <ShareNetwork size={18} weight="bold" />
          </button>
        </div>
      </div>
    </article>
  );
}
