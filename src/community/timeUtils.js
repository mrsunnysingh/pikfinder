function parseTime(value) {
  if (value == null) return;
  try {
    let ms;
    if (typeof value.toMillis === 'function') ms = value.toMillis();
    else if (typeof value.toDate === 'function') ms = value.toDate().getTime();
    else if (value instanceof Date) ms = value.getTime();
    else if (typeof value === 'object') {
      const seconds = value.seconds ?? value._seconds;
      if (seconds == null) return;
      ms = Number(seconds) * 1000 + Number(value.nanoseconds ?? value._nanoseconds ?? 0) / 1e6;
    } else if (typeof value === 'string' && value.trim()) {
      ms = Number.isFinite(Number(value)) ? Number(value) : Date.parse(value);
    } else if (typeof value === 'number') ms = value;
    if (Number.isFinite(ms) && Math.abs(ms) <= 8.64e15) return new Date(ms);
  } catch { return undefined; }
}

export function isoTime(value) {
  return parseTime(value)?.toISOString();
}

export function formatRelativeTime(value) {
  const ts = parseTime(value);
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
