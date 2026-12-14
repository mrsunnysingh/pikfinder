// api/v1/sources.js — GET /api/v1/sources
// Returns supported image and video provider details.

import { guardMethod, applyCors, json } from '../_lib/http.js';

export default function handler(req, res) {
  applyCors(req, res, { anyOrigin: true });
  if (guardMethod(req, res, ['GET'])) return;

  const sources = [
    {
      id: 'openverse',
      name: 'Openverse',
      types: ['photo'],
      status: 'active',
      requiresApiKey: false,
      license: 'Creative Commons (CC0, CC-BY, CC-BY-SA)',
      commercialUse: true,
      attributionRequired: true,
      description: 'WordPress Foundation catalog of over 700 million open-access creative works.',
    },
    {
      id: 'wikimedia',
      name: 'Wikimedia Commons',
      types: ['photo'],
      status: 'active',
      requiresApiKey: false,
      license: 'Public Domain / Creative Commons',
      commercialUse: true,
      attributionRequired: true,
      description: 'Millions of freely usable educational, historical, and artistic media files.',
    },
    {
      id: 'unsplash',
      name: 'Unsplash',
      types: ['photo'],
      status: Boolean(process.env.UNSPLASH_ACCESS_KEY) ? 'active' : 'requires_api_key',
      requiresApiKey: true,
      license: 'Unsplash License (Free commercial & non-commercial)',
      commercialUse: true,
      attributionRequired: false,
      description: 'High-resolution photography curated by professional visual creators.',
    },
    {
      id: 'pexels',
      name: 'Pexels',
      types: ['photo', 'video'],
      status: Boolean(process.env.PEXELS_API_KEY) ? 'active' : 'requires_api_key',
      requiresApiKey: true,
      license: 'Pexels License (Commercial use permitted, no attribution required)',
      commercialUse: true,
      attributionRequired: false,
      description: 'Talented photographer community photos and 4K royalty-free motion clips.',
    },
    {
      id: 'pixabay',
      name: 'Pixabay',
      types: ['photo', 'video'],
      status: Boolean(process.env.PIXABAY_API_KEY) ? 'active' : 'requires_api_key',
      requiresApiKey: true,
      license: 'Pixabay Content License',
      commercialUse: true,
      attributionRequired: false,
      description: 'Extensive royalty-free library of stock photography, footage, and vectors.',
    },
  ];

  return json(res, 200, {
    ok: true,
    count: sources.length,
    activeCount: sources.filter((s) => s.status === 'active').length,
    sources,
  }, { cache: 's-maxage=3600' });
}
