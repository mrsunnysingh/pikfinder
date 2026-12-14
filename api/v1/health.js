// api/v1/health.js — GET /api/v1/health
// Public API v1 health and configuration probe.

import { guardMethod, applyCors, json } from '../_lib/http.js';
import { activeProviders } from '../_lib/providers.js';

export default function handler(req, res) {
  applyCors(req, res, { anyOrigin: true });
  if (guardMethod(req, res, ['GET'])) return;

  const photoProviders = activeProviders('photo');
  const videoProviders = activeProviders('video');

  return json(res, 200, {
    ok: true,
    status: 'healthy',
    version: 'v1.0.0',
    time: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'production',
    providers: {
      photo: photoProviders,
      video: videoProviders,
      configured: {
        unsplash: Boolean(process.env.UNSPLASH_ACCESS_KEY),
        pexels: Boolean(process.env.PEXELS_API_KEY),
        pixabay: Boolean(process.env.PIXABAY_API_KEY),
        openverse: true,
        wikimedia: true,
      },
    },
    rateLimits: {
      community: { limit: 30, window: '60s', authRequired: false },
      authenticated: { limit: 120, window: '60s', authRequired: true },
    },
    documentation: 'https://pikfinder.com/developers',
  }, { cache: 'no-cache' });
}
