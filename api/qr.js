import { imageLinks } from './_lib/imageLinks.js';
import { applyCors, json } from './_lib/http.js';
import { requireUser } from './_lib/authUser.js';
import { rateLimit, clientIp } from './_lib/ratelimit.js';
import {
  resolveQrStore,
  validateDestinationUrl,
  sanitizeQrName,
  generateSlug,
  isValidSlug,
} from './_lib/qrStore.js';

function escHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function noCacheHeaders(res) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
}

function sendStatusPage(res, statusCode, { title, heading, message, slug, showReport = true }) {
  noCacheHeaders(res);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.statusCode = statusCode;
  const safeSlug = escHtml(slug || '');
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex, nofollow" />
  <title>${escHtml(title)} | PikFinder</title>
  <style>
    :root { color-scheme: light; }
    body {
      margin: 0; min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center;
      padding: 24px; background: #FAF9F6; color: #111118;
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, sans-serif;
    }
    .card {
      width: 100%; max-width: 480px; background: #FFFFFF; border: 1px solid #E6E3DC;
      border-radius: 16px; padding: 32px; box-sizing: border-box;
    }
    .brand { font-weight: 700; font-size: 15px; color: #5847D6; text-decoration: none; display: inline-block; margin-bottom: 18px; }
    h1 { margin: 0 0 10px; font-size: 24px; line-height: 1.2; letter-spacing: -0.02em; }
    p { margin: 0 0 22px; color: #5C5C68; line-height: 1.6; font-size: 15px; }
    .actions { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
    .btn {
      display: inline-block; padding: 10px 18px; border-radius: 10px; text-decoration: none;
      font-weight: 600; font-size: 14px; background: #5847D6; color: #FFFFFF;
    }
    .btn-outline {
      background: transparent; color: #111118; border: 1px solid #CFCBC1;
    }
    .report-link { display: inline-block; margin-top: 20px; font-size: 13px; color: #5C5C68; }
  </style>
</head>
<body>
  <main class="card">
    <a class="brand" href="/">PikFinder</a>
    <h1>${escHtml(heading)}</h1>
    <p>${escHtml(message)}</p>
    <div class="actions">
      <a class="btn" href="/tools/qr-code-generator">Create a QR code</a>
      <a class="btn btn-outline" href="/">Go to PikFinder</a>
    </div>
    ${showReport && safeSlug ? `<div><a class="report-link" href="/q/${encodeURIComponent(slug)}/report">Report abuse for /q/${safeSlug}</a></div>` : ''}
  </main>
</body>
</html>`;
  res.end(html);
}

function sendReportPage(res, slug) {
  noCacheHeaders(res);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.statusCode = 200;
  const safeSlug = escHtml(slug || '');
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex, nofollow" />
  <title>Report QR Code Abuse | PikFinder</title>
  <style>
    body {
      margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center;
      padding: 24px; background: #FAF9F6; color: #111118;
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, sans-serif;
    }
    .card {
      width: 100%; max-width: 480px; background: #FFFFFF; border: 1px solid #E6E3DC;
      border-radius: 16px; padding: 32px; box-sizing: border-box;
    }
    .brand { font-weight: 700; font-size: 15px; color: #5847D6; text-decoration: none; display: inline-block; margin-bottom: 16px; }
    h1 { margin: 0 0 8px; font-size: 22px; }
    p { margin: 0 0 18px; color: #5C5C68; font-size: 14px; line-height: 1.55; }
    label { display: block; font-size: 13px; font-weight: 600; margin-bottom: 6px; }
    select, textarea, button {
      width: 100%; box-sizing: border-box; font: inherit; font-size: 14px;
      border-radius: 10px;
    }
    select, textarea {
      padding: 10px 12px; border: 1px solid #CFCBC1; background: #FFFFFF; color: #111118; margin-bottom: 14px;
    }
    button {
      padding: 11px 18px; border: none; background: #5847D6; color: #FFFFFF; font-weight: 600; cursor: pointer;
    }
    .msg { margin-top: 14px; font-size: 13px; color: #0F9D58; display: none; }
    .err { margin-top: 14px; font-size: 13px; color: #DC2626; display: none; }
  </style>
</head>
<body>
  <main class="card">
    <a class="brand" href="/">PikFinder</a>
    <h1>Report this QR code</h1>
    <p>Help keep PikFinder safe. Reporting code <strong>/q/${safeSlug}</strong> flags it for review.</p>
    <form id="abuse-form">
      <label for="reason">Reason</label>
      <select id="reason" name="reason" required>
        <option value="phishing">Phishing or credential theft</option>
        <option value="malware">Malware or harmful download</option>
        <option value="spam">Spam or misleading link</option>
        <option value="other">Other abusive destination</option>
      </select>
      <label for="details">Details (optional)</label>
      <textarea id="details" name="details" rows="3" maxlength="500" placeholder="Share any helpful context..."></textarea>
      <button type="submit">Submit report</button>
      <div class="msg" id="ok">Thank you. Your report has been recorded for review.</div>
      <div class="err" id="err"></div>
    </form>
  </main>
  <script>
    document.getElementById('abuse-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const okEl = document.getElementById('ok');
      const errEl = document.getElementById('err');
      okEl.style.display = 'none'; errEl.style.display = 'none';
      const body = {
        slug: ${JSON.stringify(slug || '')},
        reason: document.getElementById('reason').value,
        details: document.getElementById('details').value,
      };
      try {
        const res = await fetch('/api/qr?action=report', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Could not submit report.');
        okEl.style.display = 'block';
        e.target.reset();
      } catch (err) {
        errEl.textContent = err.message;
        errEl.style.display = 'block';
      }
    });
  </script>
</body>
</html>`;
  res.end(html);
}

function publicCodeView(record) {
  return {
    slug: record.slug,
    name: record.name,
    destination: record.destination,
    paused: Boolean(record.paused),
    scanCount: Number(record.scanCount || 0),
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    pausedAt: record.pausedAt || null,
    shortPath: `/q/${record.slug}`,
  };
}

export function createQrHandler(deps = {}) {
  const verifyUser = deps.verifyUser || requireUser;
  const getStore = deps.getStore || resolveQrStore;

  return async function handler(req, res) {
    const action = String(req.query?.action || '').trim().toLowerCase();
    const slugParam = String(req.query?.slug || '').trim();

    // 1. Public dynamic redirect (/q/:slug)
    if (req.method === 'GET' && action === 'redirect') {
      const store = getStore();
      if (!store) {
        return sendStatusPage(res, 503, {
          title: 'QR service unavailable',
          heading: 'Dynamic QR service unavailable',
          message: 'Dynamic QR storage is not configured in this environment.',
          slug: slugParam,
          showReport: false,
        });
      }
      if (!isValidSlug(slugParam)) {
        return sendStatusPage(res, 404, {
          title: 'QR code not found',
          heading: 'QR code not found',
          message: 'This short QR link is invalid or no longer exists.',
          slug: '',
          showReport: false,
        });
      }
      const record = await store.getBySlug(slugParam);
      if (!record) {
        return sendStatusPage(res, 404, {
          title: 'QR code not found',
          heading: 'QR code not found',
          message: 'We could not find an active PikFinder QR code for this link.',
          slug: slugParam,
          showReport: false,
        });
      }
      if (record.paused) {
        return sendStatusPage(res, 403, {
          title: 'QR code paused',
          heading: 'This QR code is paused',
          message: 'The owner has temporarily paused this QR code. Try again later or contact the creator who shared it.',
          slug: slugParam,
          showReport: true,
        });
      }
      const valid = validateDestinationUrl(record.destination);
      if (!valid.ok) {
        return sendStatusPage(res, 403, {
          title: 'QR code unavailable',
          heading: 'Destination blocked',
          message: 'This QR code destination did not pass safety validation.',
          slug: slugParam,
          showReport: true,
        });
      }

      try {
        await store.incrementScan(record.slug);
      } catch { /* non-blocking counter */ }

      noCacheHeaders(res);
      res.statusCode = 307;
      res.setHeader('Location', valid.url);
      res.end();
      return;
    }

    // 2. Public ad-free abuse report form page (/q/:slug/report)
    if (req.method === 'GET' && action === 'report-page') {
      return sendReportPage(res, slugParam);
    }

    applyCors(req, res, { anyOrigin: false });
    if (req.method === 'OPTIONS') return res.status(204).end();

    const store = getStore();
    if (!store) {
      return json(res, 503, {
        ok: false,
        error: 'Dynamic QR database is not configured (missing FIREBASE_SERVICE_ACCOUNT).',
      });
    }

    // 3. Public abuse report submission (POST /api/qr?action=report)
    if (req.method === 'POST' && action === 'report') {
      const ip = clientIp(req);
      const rl = rateLimit(`qr-report:${ip}`, { limit: 5, windowMs: 60_000 });
      if (!rl.allowed) return json(res, 429, { ok: false, error: 'Too many reports submitted. Try again shortly.' });

      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const slug = String(body.slug || slugParam || '').trim();
      if (!isValidSlug(slug)) return json(res, 400, { ok: false, error: 'Invalid QR code identifier.' });

      const reason = String(body.reason || '').trim().slice(0, 60);
      if (!reason) return json(res, 400, { ok: false, error: 'Reason is required.' });

      const details = String(body.details || '').trim().slice(0, 500);
      const target = await store.getBySlug(slug);
      await store.saveReport({
        slug,
        destinationAtReport: target?.destination || null,
        reason,
        details,
        reporterIpHash: ip ? String(ip).slice(0, 40) : 'unknown',
        createdAt: new Date().toISOString(),
      });
      return json(res, 201, { ok: true, message: 'Abuse report recorded.' });
    }

    // 4. Authenticated owner operations below
    const user = await verifyUser(req);
    if (!user) {
      return json(res, 401, { ok: false, error: 'Sign in required to manage dynamic QR codes.' });
    }

    // List user's QR codes
    if (req.method === 'GET') {
      const rows = await store.listByOwner(user.uid);
      return json(res, 200, { ok: true, codes: rows.map(publicCodeView) });
    }

    // Create a dynamic QR code
    if (req.method === 'POST') {
      const ip = clientIp(req);
      const rl = rateLimit(`qr-create:${user.uid}:${ip}`, { limit: 15, windowMs: 60_000 });
      if (!rl.allowed) {
        return json(res, 429, { ok: false, error: 'Rate limit exceeded for QR creation. Wait a minute before creating more.' });
      }

      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const valid = validateDestinationUrl(body.destination);
      if (!valid.ok) return json(res, 400, { ok: false, error: valid.error });

      let slug = '';
      for (let i = 0; i < 6; i++) {
        const candidate = generateSlug(7);
        const existing = await store.getBySlug(candidate);
        if (!existing) {
          slug = candidate;
          break;
        }
      }
      if (!slug) return json(res, 500, { ok: false, error: 'Could not allocate short QR code. Try again.' });

      const now = new Date().toISOString();
      const record = {
        slug,
        ownerUid: user.uid,
        ownerEmail: user.email || '',
        name: sanitizeQrName(body.name),
        destination: valid.url,
        paused: false,
        scanCount: 0,
        createdAt: now,
        updatedAt: now,
        pausedAt: null,
      };
      await store.create(record);
      return json(res, 201, { ok: true, code: publicCodeView(record) });
    }

    // Update destination, name, or paused status
    if (req.method === 'PATCH') {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const slug = String(body.slug || slugParam || '').trim();
      if (!isValidSlug(slug)) return json(res, 400, { ok: false, error: 'Invalid QR code identifier.' });

      const existing = await store.getBySlug(slug);
      if (!existing) return json(res, 404, { ok: false, error: 'QR code not found.' });
      if (existing.ownerUid !== user.uid) {
        return json(res, 403, { ok: false, error: 'You do not have permission to modify this QR code.' });
      }

      const patch = { updatedAt: new Date().toISOString() };
      if (body.destination !== undefined) {
        const valid = validateDestinationUrl(body.destination);
        if (!valid.ok) return json(res, 400, { ok: false, error: valid.error });
        patch.destination = valid.url;
      }
      if (body.name !== undefined) {
        patch.name = sanitizeQrName(body.name);
      }
      if (typeof body.paused === 'boolean') {
        patch.paused = body.paused;
        patch.pausedAt = body.paused ? new Date().toISOString() : null;
      }

      const updated = await store.update(slug, patch);
      return json(res, 200, { ok: true, code: publicCodeView(updated) });
    }

    // Delete dynamic QR code
    if (req.method === 'DELETE') {
      const slug = String(slugParam || req.body?.slug || '').trim();
      if (!isValidSlug(slug)) return json(res, 400, { ok: false, error: 'Invalid QR code identifier.' });

      const existing = await store.getBySlug(slug);
      if (!existing) return json(res, 404, { ok: false, error: 'QR code not found.' });
      if (existing.ownerUid !== user.uid) {
        return json(res, 403, { ok: false, error: 'You do not have permission to delete this QR code.' });
      }

      await store.delete(slug);
      return json(res, 200, { ok: true });
    }

    res.setHeader('Allow', 'GET, POST, PATCH, DELETE, OPTIONS');
    return json(res, 405, { ok: false, error: 'Method not allowed' });
  };
}

const qrHandler = createQrHandler();
// Share one serverless entry point for QR and image links.
export default function handler(req,res){
  if(req.query?.image !== undefined)return imageLinks(req,res);
  return qrHandler(req,res);
}
