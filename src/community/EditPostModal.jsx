// src/community/EditPostModal.jsx
import { useState, useRef, useContext } from 'react';
import {
  X,
  UploadSimple
} from '@phosphor-icons/react';
import { AppContext } from '../context/AppContext';
import {
  COMMUNITY_CATEGORIES,
  updateCommunityPost,
  uploadCommunityImage
} from './communityService';
import { useToast } from '../components/Toast';

export default function EditPostModal({ post, isOpen = true, onClose, onPostUpdated, onUpdated }) {
  const { user } = useContext(AppContext);
  const toast = useToast();
  const fileInputRef = useRef(null);

  const [title, setTitle] = useState(post?.title || '');
  const [content, setContent] = useState(post?.content || '');
  const [category, setCategory] = useState(post?.category || 'ui-ux');
  const [tags, setTags] = useState(post?.tags || []);
  const [tagInput, setTagInput] = useState('');
  const [resourceUrl, setResourceUrl] = useState(post?.resourceUrl || '');
  const [imageAttachments, setImageAttachments] = useState(post?.imageAttachments || []);
  const [uploadProgress, setUploadProgress] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen || !post) return null;

  const handleAddTag = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const clean = tagInput.trim().replace(/^#/, '');
      if (clean && !tags.includes(clean) && tags.length < 6) {
        setTags([...tags, clean]);
        setTagInput('');
      }
    }
  };

  const removeTag = (tagToRemove) => {
    setTags(tags.filter((t) => t !== tagToRemove));
  };

  const handleFileSelect = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setErrorMsg('');

    for (const file of files) {
      try {
        setUploadProgress(15);
        const uploaded = await uploadCommunityImage(file, (prog) => setUploadProgress(prog));
        setImageAttachments((prev) => [...prev, uploaded]);
      } catch (err) {
        setErrorMsg(err.message || 'Image upload failed');
        toast(err.message || 'Image upload failed', 'error');
      } finally {
        setUploadProgress(null);
      }
    }
  };

  const removeImage = (index) => {
    setImageAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!title.trim()) {
      setErrorMsg('Post title cannot be empty.');
      return;
    }
    if (title.trim().length > 200) {
      setErrorMsg('Title cannot exceed 200 characters.');
      return;
    }

    setIsSubmitting(true);
    try {
      const updated = await updateCommunityPost(
        post.postId,
        {
          title: title.trim(),
          content: content.trim(),
          category,
          tags,
          imageAttachments,
          resourceUrl: resourceUrl.trim()
        },
        user
      );

      toast('Post updated successfully!', 'success');
      if (typeof onPostUpdated === 'function') onPostUpdated(updated);
      if (typeof onUpdated === 'function') onUpdated(updated);
      onClose();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to update post.');
      toast(err.message || 'Failed to update post.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="pikcircle-modal-overlay" onClick={onClose}>
      <div
        className="pikcircle-modal-card"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: '640px' }}
      >
        <div className="pikcircle-modal-header">
          <h3>Edit Post</h3>
          <button type="button" className="pikcircle-dots-btn" onClick={onClose}>
            <X size={20} weight="bold" />
          </button>
        </div>

        {errorMsg && (
          <div
            style={{
              padding: '10px 14px',
              borderRadius: '8px',
              background: 'rgba(239, 68, 68, 0.12)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              color: '#ef4444',
              fontSize: '0.86rem',
              marginBottom: '16px'
            }}
          >
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Title */}
          <div className="pikcircle-form-group">
            <label className="pikcircle-form-label">
              Title <span style={{ color: 'var(--primary)' }}>*</span>
            </label>
            <input
              type="text"
              className="pikcircle-text-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={200}
              required
            />
          </div>

          {/* Category */}
          <div className="pikcircle-form-group">
            <label className="pikcircle-form-label">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="pikcircle-text-input"
              style={{ cursor: 'pointer' }}
            >
              {COMMUNITY_CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          {/* Content */}
          <div className="pikcircle-form-group">
            <label className="pikcircle-form-label">Post Details</label>
            <textarea
              className="pikcircle-comment-textarea"
              rows={5}
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />
          </div>

          {/* Tags */}
          <div className="pikcircle-form-group">
            <label className="pikcircle-form-label">Tags (press Enter or comma)</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '8px' }}>
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="pikcircle-tag-chip"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                >
                  #{tag}
                  <button
                    type="button"
                    onClick={() => removeTag(tag)}
                    style={{ background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0 }}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            {tags.length < 6 && (
              <input
                type="text"
                className="pikcircle-text-input"
                placeholder="Add tag..."
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleAddTag}
              />
            )}
          </div>

          {/* Image Attachments */}
          <div className="pikcircle-form-group">
            <label className="pikcircle-form-label">Attachments ({imageAttachments.length})</label>
            {imageAttachments.length > 0 && (
              <div className="pikcircle-preview-grid" style={{ marginBottom: '10px' }}>
                {imageAttachments.map((img, idx) => (
                  <div key={idx} className="pikcircle-preview-item">
                    <img src={img.url} alt={`Preview ${idx}`} />
                    <button
                      type="button"
                      className="pikcircle-remove-preview-btn"
                      onClick={() => removeImage(idx)}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              className="pikcircle-action-pill-btn"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadProgress !== null}
            >
              <UploadSimple size={16} />
              <span>{uploadProgress !== null ? `Uploading (${uploadProgress}%)...` : 'Upload Images'}</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
              multiple
              style={{ display: 'none' }}
              onChange={handleFileSelect}
            />
          </div>

          {/* Resource URL */}
          <div className="pikcircle-form-group">
            <label className="pikcircle-form-label">Resource / External Link</label>
            <input
              type="url"
              className="pikcircle-text-input"
              value={resourceUrl}
              onChange={(e) => setResourceUrl(e.target.value)}
              placeholder="https://..."
            />
          </div>

          {/* Action buttons */}
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '10px' }}>
            <button type="button" className="pikcircle-action-pill-btn" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="pikcircle-compose-btn"
              style={{ width: 'auto', padding: '10px 24px' }}
            >
              {isSubmitting ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
