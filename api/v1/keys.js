// api/v1/keys.js — POST /api/v1/keys & GET /api/v1/keys
// Server-side API key generation and verification.

import crypto from 'node:crypto';
import { guardMethod, applyCors, json } from '../_lib/http.js';
import { rateLimit, clientIp } from '../_lib/ratelimit.js';

const KEY_SECRET = process.env.API_KEY_SECRET || process.env.ZOHO_TOKEN_KEY || 'pikfinder-developer-api-salt-v1';

function signKey(token, scope, createdAt) {
  return crypto
    .createHmac('sha256', KEY_SECRET)
    .update(`${token}:${scope}:${createdAt}`)
    .digest('hex')
    .slice(0, 16);
}

export default async function handler(req, res) {
  applyCors(req, res, { anyOrigin: true });

  const ip = clientIp(req);
  const rl = rateLimit(ip, { limit: 20, windowMs: 60_000 });
  if (!rl.allowed) {
    return json(res, 429, { ok: false, error: 'rate_limited' });
  }

  // Generate a key
  if (req.method === 'POST') {
    const rawRandom = crypto.randomBytes(16).toString('hex');
    const createdAt = Date.now();
    const scope = 'read:media';
    const sig = signKey(rawRandom, scope, createdAt);

    // Format: pk_live_<random>_<createdAtHex>_<signature>
    const apiKey = `pk_live_${rawRandom}_${createdAt.toString(16)}_${sig}`;

    return json(res, 201, {
      ok: true,
      apiKey,
      tier: 'developer',
      scope,
      rateLimit: '120 requests/minute',
      createdAt: new Date(createdAt).toISOString(),
      message: 'Keep this API key secret. Use it in the "Authorization: Bearer <key>" header.',
    });
  }

  // Verify a key
  if (req.method === 'GET') {
    const key = (req.query.key || req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
    if (!key) {
      return json(res, 400, { ok: false, error: 'missing_key' });
    }

    if (!key.startsWith('pk_live_')) {
      return json(res, 200, { ok: false, valid: false, reason: 'invalid_prefix' });
    }

    const parts = key.replace('pk_live_', '').split('_');
    if (parts.length < 3) {
      return json(res, 200, { ok: false, valid: false, reason: 'malformed_key' });
    }

    const [randomPart, createdAtHex, sig] = parts;
    const createdAt = parseInt(createdAtHex, 16);
    const expectedSig = signKey(randomPart, 'read:media', createdAt);

    const isValid = sig === expectedSig;
    return json(res, 200, {
      ok: true,
      valid: isValid,
      tier: isValid ? 'developer' : null,
      createdAt: isValid ? new Date(createdAt).toISOString() : null,
    });
  }

  return json(res, 405, { error: 'method_not_allowed' });
}
