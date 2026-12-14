// src/community/timeUtils.js

/**
 * Format timestamp into human-readable relative time.
 * @param {number|string|Date} ts
 * @returns {string}
 */
export function formatRelativeTime(ts) {
  if (!ts) return '';
  const now = Date.now();
  const diff = now - Number(ts);
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}
