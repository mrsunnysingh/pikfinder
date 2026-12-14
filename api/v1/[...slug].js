// api/v1/[...slug].js
// Consolidated Public API v1 router (/api/v1/health, /search, /images, /keys, /sources)
// Keeps Vercel Serverless Function count within the Hobby plan 12-function limit.

import { applyCors, json } from '../_lib/http.js';
import healthHandler from '../_lib/v1/health.js';
import searchHandler from '../_lib/v1/search.js';
import imagesHandler from '../_lib/v1/images.js';
import keysHandler from '../_lib/v1/keys.js';
import sourcesHandler from '../_lib/v1/sources.js';

export default async function handler(req, res) {
  const pathname = String(req.url || '').split('?')[0];
  const sub = pathname.replace(/^\/api\/v1\/?/, '');
  const segment = (sub.split('/')[0] || (Array.isArray(req.query?.slug) ? req.query.slug[0] : req.query?.slug) || '').toLowerCase();

  switch (segment) {
    case 'health':
      return healthHandler(req, res);
    case 'search':
      return searchHandler(req, res);
    case 'images':
      return imagesHandler(req, res);
    case 'keys':
      return keysHandler(req, res);
    case 'sources':
      return sourcesHandler(req, res);
    default:
      applyCors(req, res, { anyOrigin: true });
      return json(res, 404, { ok: false, error: 'unknown_v1_endpoint', endpoint: segment || null });
  }
}
