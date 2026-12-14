// api/v1/search.js — GET /api/v1/search
// Public REST API endpoint for searching multi-provider royalty-free media.

import { guardMethod, applyCors, json, validateQuery, clampInt } from '../_lib/http.js';
import { rateLimit, clientIp } from '../_lib/ratelimit.js';
import { searchProviders, activeProviders } from '../_lib/providers.js';

export default async function handler(req, res) {
  applyCors(req, res, { anyOrigin: true });
  if (guardMethod(req, res, ['GET'])) return;

  // Check for optional API Key for higher limits
  const authHeader = req.headers.authorization || req.headers['x-api-key'] || '';
  const hasKey = authHeader.includes('pk_live_') || authHeader.startsWith('Bearer ');
  const limit = hasKey ? 120 : 30;

  const ip = clientIp(req);
  const rl = rateLimit(`${ip}:${hasKey ? 'auth' : 'anon'}`, { limit, windowMs: 60_000 });
  res.setHeader('X-RateLimit-Limit', String(limit));
  res.setHeader('X-RateLimit-Remaining', String(rl.remaining));
  res.setHeader('X-RateLimit-Reset', String(Math.ceil(rl.resetMs / 1000)));

  if (!rl.allowed) {
    res.setHeader('Retry-After', String(Math.ceil(rl.resetMs / 1000)));
    return json(res, 429, {
      ok: false,
      error: 'rate_limited',
      message: `Rate limit of ${limit} requests per minute exceeded.`,
      retryAfterSeconds: Math.ceil(rl.resetMs / 1000),
      tier: hasKey ? 'authenticated' : 'community_free',
    });
  }

  const check = validateQuery(req.query.q, { max: 100 });
  if (!check.ok) {
    return json(res, 400, {
      ok: false,
      error: 'invalid_query',
      detail: check.error || 'The "q" query parameter is required (max 100 characters).',
    });
  }

  const type = ['video', 'icon'].includes(req.query.type) ? req.query.type : 'photo';
  const page = clampInt(req.query.page, { min: 1, max: 50, fallback: 1 });
  const perPage = clampInt(req.query.per_page, { min: 1, max: 40, fallback: 20 });
  const only = typeof req.query.sources === 'string'
    ? req.query.sources.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)
    : undefined;

  const orientation = req.query.orientation || undefined;
  const color = req.query.color || undefined;
  const license = req.query.license || undefined;
  const sort = req.query.sort || undefined;

  const available = activeProviders(type);
  if (available.length === 0) {
    return json(res, 503, {
      ok: false,
      error: 'no_providers_available',
      detail: type === 'video'
        ? 'Video search requires PEXELS_API_KEY or PIXABAY_API_KEY to be set in server environment.'
        : 'No image providers currently available.',
    });
  }

  try {
    const { results, errors, sources } = await searchProviders(check.value, {
      page,
      perPage,
      type,
      only,
      orientation,
      color,
      license,
      sort,
    });

    return json(res, 200, {
      ok: true,
      query: check.value,
      type,
      page,
      perPage,
      count: results.length,
      activeSources: sources,
      results,
      ...(Object.keys(errors).length ? { providerErrors: errors } : {}),
    }, { cache: 's-maxage=300, stale-while-revalidate=600' });
  } catch (err) {
    console.error('[api/v1/search] error:', err?.message || err);
    return json(res, 502, {
      ok: false,
      error: 'provider_error',
      detail: 'Failed to retrieve media from upstream providers.',
    });
  }
}
