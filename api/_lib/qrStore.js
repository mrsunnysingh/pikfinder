import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { getAdminDb } from './firebaseAdmin.js';

const COLLECTION = 'dynamic_qr_codes';
const REPORTS_COLLECTION = 'qr_abuse_reports';
const SLUG_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz';

export function isValidSlug(slug) {
  return typeof slug === 'string' && /^[A-Za-z0-9_-]{4,24}$/.test(slug);
}

export function generateSlug(len = 7) {
  const bytes = crypto.randomBytes(len);
  let out = '';
  for (let i = 0; i < len; i++) {
    out += SLUG_ALPHABET[bytes[i] % SLUG_ALPHABET.length];
  }
  return out;
}

function isPrivateOrDisallowedIpv4(ip) {
  const parts = ip.split('.').map((p) => Number(p));
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return true;
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a >= 224) return true; // multicast/reserved
  return false;
}

function isPrivateOrDisallowedHost(rawHost) {
  if (!rawHost) return true;
  const host = rawHost.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
  if (!host) return true;
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.localdomain') ||
    host.endsWith('.arpa')
  ) {
    return true;
  }

  const ipVer = net.isIP(host);
  if (ipVer === 4) return isPrivateOrDisallowedIpv4(host);
  if (ipVer === 6) {
    if (host === '::' || host === '::1') return true;
    if (host.startsWith('fe80:') || host.startsWith('fc') || host.startsWith('fd')) return true;
    if (host.startsWith('::ffff:')) {
      const v4 = host.slice(7);
      if (net.isIP(v4) === 4) return isPrivateOrDisallowedIpv4(v4);
    }
    return true; // disallow raw IPv6 literals for dynamic QR destinations
  }

  // Must look like a public domain with a TLD (at least one dot, valid label chars, non-numeric TLD)
  const labels = host.split('.');
  if (labels.length < 2) return true;
  const tld = labels[labels.length - 1];
  if (!/^[a-z]{2,24}$/.test(tld)) return true;
  if (labels.some((l) => !l || l.length > 63 || !/^[a-z0-9-]+$/.test(l) || l.startsWith('-') || l.endsWith('-'))) {
    return true;
  }
  return false;
}

/**
 * Validate destination URL strictly:
 * - public HTTPS only
 * - no credentials (user:pass@)
 * - no private/loopback/local hosts or IP literals
 * - no self-redirect loops back into /q/*
 */
export function validateDestinationUrl(raw) {
  if (typeof raw !== 'string') {
    return { ok: false, error: 'Destination URL is required.' };
  }
  const trimmed = raw.trim();
  if (!trimmed) return { ok: false, error: 'Destination URL is required.' };
  if (trimmed.length > 2048) return { ok: false, error: 'Destination URL must be 2048 characters or fewer.' };

  let url;
  try {
    url = new URL(trimmed);
  } catch {
    return { ok: false, error: 'Enter a valid public HTTPS URL (for example, https://example.com).' };
  }

  if (url.protocol !== 'https:') {
    return { ok: false, error: 'Only HTTPS destination URLs are allowed.' };
  }
  if (url.username || url.password) {
    return { ok: false, error: 'Embedded credentials in URLs are not allowed.' };
  }
  if (isPrivateOrDisallowedHost(url.hostname)) {
    return { ok: false, error: 'Destination must be a public domain name over HTTPS (local or private addresses are blocked).' };
  }

  const hostLower = url.hostname.toLowerCase();
  if ((hostLower === 'pikfinder.com' || hostLower === 'www.pikfinder.com') && url.pathname.startsWith('/q/')) {
    return { ok: false, error: 'Destination cannot point back to a PikFinder short QR link.' };
  }

  return { ok: true, url: url.toString() };
}

export function sanitizeQrName(name) {
  const cleaned = String(name ?? '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, 80);
  return cleaned || 'Untitled QR Code';
}

export function createFirestoreQrStore() {
  const db = getAdminDb();
  if (!db) return null;

  return {
    async getBySlug(slug) {
      if (!isValidSlug(slug)) return null;
      const snap = await db.collection(COLLECTION).doc(slug).get();
      return snap.exists ? snap.data() : null;
    },
    async listByOwner(ownerUid) {
      const snap = await db.collection(COLLECTION).where('ownerUid', '==', ownerUid).get();
      const rows = [];
      snap.forEach((doc) => rows.push(doc.data()));
      rows.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      return rows;
    },
    async create(record) {
      await db.collection(COLLECTION).doc(record.slug).set(record);
      return record;
    },
    async update(slug, patch) {
      const ref = db.collection(COLLECTION).doc(slug);
      await ref.update(patch);
      const next = await ref.get();
      return next.exists ? next.data() : null;
    },
    async incrementScan(slug) {
      const snap = await db.collection(COLLECTION).doc(slug).get();
      if (!snap.exists) return;
      const cur = Number(snap.data()?.scanCount || 0);
      await db.collection(COLLECTION).doc(slug).update({
        scanCount: cur + 1,
        lastScannedAt: new Date().toISOString(),
      });
    },
    async delete(slug) {
      await db.collection(COLLECTION).doc(slug).delete();
    },
    async saveReport(report) {
      await db.collection(REPORTS_COLLECTION).add(report);
    },
  };
}

/** Isolated JSON-backed store for local automated tests or offline dev preview only. */
export function createLocalFileQrStore(filePath) {
  function readAll() {
    try {
      if (!fs.existsSync(filePath)) return { codes: {}, reports: [] };
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      return {
        codes: parsed.codes && typeof parsed.codes === 'object' ? parsed.codes : {},
        reports: Array.isArray(parsed.reports) ? parsed.reports : [],
      };
    } catch {
      return { codes: {}, reports: [] };
    }
  }
  function writeAll(data) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
  }

  return {
    async getBySlug(slug) {
      if (!isValidSlug(slug)) return null;
      return readAll().codes[slug] || null;
    },
    async listByOwner(ownerUid) {
      const rows = Object.values(readAll().codes).filter((c) => c.ownerUid === ownerUid);
      rows.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      return rows;
    },
    async create(record) {
      const db = readAll();
      db.codes[record.slug] = record;
      writeAll(db);
      return record;
    },
    async update(slug, patch) {
      const db = readAll();
      if (!db.codes[slug]) return null;
      db.codes[slug] = { ...db.codes[slug], ...patch };
      writeAll(db);
      return db.codes[slug];
    },
    async incrementScan(slug) {
      const db = readAll();
      if (!db.codes[slug]) return;
      db.codes[slug].scanCount = Number(db.codes[slug].scanCount || 0) + 1;
      db.codes[slug].lastScannedAt = new Date().toISOString();
      writeAll(db);
    },
    async delete(slug) {
      const db = readAll();
      delete db.codes[slug];
      writeAll(db);
    },
    async saveReport(report) {
      const db = readAll();
      db.reports.push(report);
      writeAll(db);
    },
  };
}

export function resolveQrStore() {
  const firestoreStore = createFirestoreQrStore();
  if (firestoreStore) return firestoreStore;

  const isProd = process.env.VERCEL === '1' || process.env.NODE_ENV === 'production';
  const testFile = process.env.PIKFINDER_LOCAL_QR_TEST_FILE;
  if (!isProd && testFile) {
    return createLocalFileQrStore(testFile);
  }
  return null;
}
