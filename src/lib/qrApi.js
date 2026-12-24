import { auth } from '../firebase';

async function authHeaders() {
  const user = auth?.currentUser;
  if (!user) throw new Error('Sign in required to manage dynamic QR codes.');
  const token = await user.getIdToken();
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

export function buildShortQrUrl(slug) {
  if (typeof window === 'undefined') return `https://www.pikfinder.com/q/${slug}`;
  const host = window.location.hostname;
  const isLocal = host === 'localhost' || host === '127.0.0.1';
  const origin = isLocal ? window.location.origin : 'https://www.pikfinder.com';
  return `${origin}/q/${slug}`;
}

export function isValidPublicHttpsUrl(raw) {
  try {
    const u = new URL(String(raw || '').trim());
    if (u.protocol !== 'https:') return false;
    const host = u.hostname.toLowerCase();
    if (!host || host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) return false;
    if (!host.includes('.')) return false;
    return true;
  } catch {
    return false;
  }
}

export async function listMyQrCodes() {
  const res = await fetch('/api/qr', { headers: await authHeaders() });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Could not load your QR codes.');
  return data.codes || [];
}

export async function createDynamicQrCode({ name, destination }) {
  const res = await fetch('/api/qr', {
    method: 'POST',
    headers: await authHeaders(),
    body: JSON.stringify({ name, destination }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Could not create dynamic QR code.');
  return data.code;
}

export async function updateDynamicQrCode({ slug, name, destination, paused }) {
  const payload = { slug };
  if (name !== undefined) payload.name = name;
  if (destination !== undefined) payload.destination = destination;
  if (typeof paused === 'boolean') payload.paused = paused;

  const res = await fetch('/api/qr', {
    method: 'PATCH',
    headers: await authHeaders(),
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Could not update dynamic QR code.');
  return data.code;
}

export async function deleteDynamicQrCode(slug) {
  const res = await fetch(`/api/qr?slug=${encodeURIComponent(slug)}`, {
    method: 'DELETE',
    headers: await authHeaders(),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Could not delete dynamic QR code.');
  return true;
}
