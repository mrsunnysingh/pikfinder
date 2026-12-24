import os from 'node:os';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import QRCode from 'qrcode';
import { createQrHandler } from '../api/qr.js';
import { createLocalFileQrStore } from '../api/_lib/qrStore.js';

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pikfinder-qr-'));
const TMP_STORE = path.join(tempDir, 'store.json');


const store = createLocalFileQrStore(TMP_STORE);
const handler = createQrHandler({
  getStore: () => store,
  verifyUser: async (req) => {
    const h = String(req.headers.authorization || '');
    if (h === 'Bearer test-user-a') return { uid: 'test-user-a', email: 'a@example.test' };
    if (h === 'Bearer test-user-b') return { uid: 'test-user-b', email: 'b@example.test' };
    return null;
  },
});

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://127.0.0.1');
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks).toString('utf8');
  req.body = raw ? JSON.parse(raw) : undefined;
  req.query = Object.fromEntries(u.searchParams.entries());
  res.status = (code) => { res.statusCode = code; return res; };
  res.send = (b) => res.end(typeof b === 'string' || Buffer.isBuffer(b) ? b : JSON.stringify(b));
  res.json = (obj) => {
    if (!res.headersSent) res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(obj));
  };

  if (u.pathname.startsWith('/q/') && u.pathname.endsWith('/report')) {
    req.query.action = 'report-page';
    req.query.slug = u.pathname.slice(3, -7);
    return handler(req, res);
  }
  if (u.pathname.startsWith('/q/')) {
    req.query.action = 'redirect';
    req.query.slug = u.pathname.slice(3);
    return handler(req, res);
  }
  if (u.pathname === '/api/qr') {
    return handler(req, res);
  }
  res.writeHead(404);
  res.end('Not found');
});

await new Promise((r) => server.listen(0, '127.0.0.1', r));
const { port } = server.address();
const BASE = `http://127.0.0.1:${port}`;

try {
  console.log('--- DYNAMIC QR END-TO-END TEST ---');

  // 1. Unauthenticated creation must fail with 401
  const unauthRes = await fetch(`${BASE}/api/qr`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Test', destination: 'https://example.com/a' }),
  });
  assert.equal(unauthRes.status, 401);
  console.log('PASS: Unauthenticated dynamic QR creation rejected (401)');

  // 2. Unsafe / non-HTTPS / private destinations must fail with 400
  for (const badUrl of [
    'http://example.com/insecure',
    'https://localhost/admin',
    'https://127.0.0.1/secret',
    'https://192.168.1.10/router',
    'javascript:alert(1)',
    'https://www.pikfinder.com/q/loop123',
  ]) {
    const r = await fetch(`${BASE}/api/qr`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer test-user-a' },
      body: JSON.stringify({ name: 'Bad URL', destination: badUrl }),
    });
    assert.equal(r.status, 400, `Expected 400 for ${badUrl}`);
  }
  console.log('PASS: Blocked insecure, localhost, private IP, XSS, and loop URLs');

  // 3. Create QR pointing to Destination A
  const destA = 'https://example.com/destination-alpha';
  const createRes = await fetch(`${BASE}/api/qr`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer test-user-a' },
    body: JSON.stringify({ name: 'Packaging Code', destination: destA }),
  });
  assert.equal(createRes.status, 201);
  const { code } = await createRes.json();
  assert.ok(code?.slug && code.shortPath === `/q/${code.slug}`);

  // 4. Download/generate PNG & SVG encoding ONLY the stable short URL, and hit /q/:slug -> Destination A
  const encodedShortUrl = `${BASE}${code.shortPath}`;
  const pngA = await QRCode.toBuffer(encodedShortUrl, { width: 512, margin: 2 });
  const hitA = await fetch(encodedShortUrl, { redirect: 'manual' });
  assert.equal(hitA.status, 307);
  assert.equal(hitA.headers.get('location'), destA);
  assert.match(hitA.headers.get('cache-control') || '', /no-store/);
  console.log(`PASS: Initial scan of ${code.shortPath} returned 307 -> ${destA}`);

  // 5. Ownership enforcement: User B cannot edit or delete User A's QR
  const forbidEdit = await fetch(`${BASE}/api/qr`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer test-user-b' },
    body: JSON.stringify({ slug: code.slug, destination: 'https://example.org/hijack' }),
  });
  assert.equal(forbidEdit.status, 403);
  console.log('PASS: Ownership enforced (User B got 403 editing User A code)');

  // 6. Edit destination from A to B; confirm short URL and downloaded PNG are unchanged and scan reaches B
  const destB = 'https://example.org/destination-beta?campaign=spring';
  const patchB = await fetch(`${BASE}/api/qr`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer test-user-a' },
    body: JSON.stringify({ slug: code.slug, destination: destB }),
  });
  assert.equal(patchB.status, 200);
  const { code: updatedB } = await patchB.json();
  assert.equal(updatedB.slug, code.slug);
  assert.equal(updatedB.shortPath, code.shortPath);

  const pngB = await QRCode.toBuffer(`${BASE}${updatedB.shortPath}`, { width: 512, margin: 2 });
  assert.equal(Buffer.compare(pngA, pngB), 0, 'Downloaded QR PNG must remain identical after destination edit');

  const hitB = await fetch(encodedShortUrl, { redirect: 'manual' });
  assert.equal(hitB.status, 307);
  assert.equal(hitB.headers.get('location'), destB);
  console.log(`PASS: Same QR PNG after destination edit still hits ${code.shortPath} and redirects 307 -> ${destB}`);

  // 7. Pause code -> returns clear ad-free status page (403, no adsbygoogle)
  const pauseRes = await fetch(`${BASE}/api/qr`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer test-user-a' },
    body: JSON.stringify({ slug: code.slug, paused: true }),
  });
  assert.equal(pauseRes.status, 200);
  const pausedHit = await fetch(encodedShortUrl, { redirect: 'manual' });
  const pausedHtml = await pausedHit.text();
  assert.equal(pausedHit.status, 403);
  assert.match(pausedHtml, /This QR code is paused/);
  assert.doesNotMatch(pausedHtml, /adsbygoogle/i);
  console.log('PASS: Paused QR returns clear ad-free paused status page (403)');

  // 8. Unknown code -> clear ad-free 404 status page
  const unknownHit = await fetch(`${BASE}/q/DoesNotExist99`, { redirect: 'manual' });
  const unknownHtml = await unknownHit.text();
  assert.equal(unknownHit.status, 404);
  assert.match(unknownHtml, /QR code not found/);
  assert.doesNotMatch(unknownHtml, /adsbygoogle/i);
  console.log('PASS: Unknown QR returns clear ad-free 404 status page');

  // 9. Abuse report page + POST submission
  const reportPage = await fetch(`${BASE}/q/${code.slug}/report`);
  assert.equal(reportPage.status, 200);
  const reportPost = await fetch(`${BASE}/api/qr?action=report`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ slug: code.slug, reason: 'spam', details: 'Automated test report' }),
  });
  assert.equal(reportPost.status, 201);
  console.log('PASS: Abuse report path & submission succeeded');

  // 10. Static QR generation works locally cleanly without sign-in
  const staticSvg = await QRCode.toString('https://www.pikfinder.com/tools', { type: 'svg', width: 512 });
  assert.match(staticSvg, /^<svg /);
  console.log('PASS: Static QR SVG export generated cleanly');

  console.log('ALL DYNAMIC QR TESTS PASSED!');
} finally {
  server.close();
  fs.rmSync(TMP_STORE, { force: true });
  fs.rmdirSync(tempDir);
}
