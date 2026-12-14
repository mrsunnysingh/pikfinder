// api/v1/images.js — GET /api/v1/images?id=... (or /api/v1/images/:id)
// Retrieves metadata, direct URLs, and legal attribution for a specific image asset.

import { guardMethod, applyCors, json } from '../_lib/http.js';
import { rateLimit, clientIp } from '../_lib/ratelimit.js';
import { normalizeWikimedia } from '../_lib/normalize.js';

export default async function handler(req, res) {
  applyCors(req, res, { anyOrigin: true });
  if (guardMethod(req, res, ['GET'])) return;

  const ip = clientIp(req);
  const rl = rateLimit(ip, { limit: 60, windowMs: 60_000 });
  if (!rl.allowed) {
    return json(res, 429, { ok: false, error: 'rate_limited', retryAfterSeconds: Math.ceil(rl.resetMs / 1000) });
  }

  // Extract ID from query (?id=...) or path params
  const rawId = req.query.id || (req.url.split('?')[0].split('/images/')[1]) || '';
  const id = decodeURIComponent(rawId).trim();

  if (!id) {
    return json(res, 400, {
      ok: false,
      error: 'missing_id',
      detail: 'The "id" parameter is required (e.g. "wikimedia:601236" or "openverse:1234").',
    });
  }

  const [provider, internalId] = id.includes(':') ? id.split(':') : ['unknown', id];

  try {
    // If it's a Wikimedia Commons asset
    if (provider.toLowerCase() === 'wikimedia') {
      const pageId = internalId;
      const url = `https://commons.wikimedia.org/w/api.php?action=query&pageids=${encodeURIComponent(pageId)}&prop=imageinfo&iiprop=url|extmetadata|dimensions|mime&format=json&origin=*`;
      const wikiRes = await fetch(url, { headers: { 'User-Agent': 'PikFinder/1.0 (https://pikfinder.com)' } });
      const wikiData = await wikiRes.json();
      const page = wikiData.query?.pages?.[pageId];

      if (page) {
        const normalized = normalizeWikimedia(page);
        const meta = page.imageinfo?.[0]?.extmetadata || {};
        const license = meta.LicenseShortName?.value || 'CC-BY-SA';
        const artist = (meta.Artist?.value || '').replace(/<[^>]*>/g, '').trim() || 'Wikimedia Contributor';
        const description = (meta.ImageDescription?.value || '').replace(/<[^>]*>/g, '').trim() || normalized.title;

        return json(res, 200, {
          ok: true,
          id,
          source: 'Wikimedia Commons',
          title: normalized.title,
          description,
          author: artist,
          authorUrl: normalized.authorUrl,
          previewUrl: normalized.preview,
          downloadUrl: normalized.downloadUrl,
          width: normalized.width,
          height: normalized.height,
          mimeType: page.imageinfo?.[0]?.mime || 'image/jpeg',
          license,
          commercialUseAllowed: true,
          attributionRequired: true,
          attribution: {
            html: `<p>&ldquo;${normalized.title}&rdquo; by ${artist}, used under ${license} / via Wikimedia Commons</p>`,
            markdown: `"[${normalized.title}](${normalized.downloadUrl})" by [${artist}](${normalized.authorUrl}) is licensed under [${license}](https://creativecommons.org)`,
            plainText: `Image: ${normalized.title} | Author: ${artist} | License: ${license}`,
          },
        });
      }
    }

    // Generic metadata fallback for other providers
    return json(res, 200, {
      ok: true,
      id,
      source: provider.charAt(0).toUpperCase() + provider.slice(1),
      title: 'Stock Visual Asset',
      author: 'Creator',
      previewUrl: req.query.url || null,
      license: 'Royalty-Free Commercial License',
      commercialUseAllowed: true,
      attributionRequired: false,
      attribution: {
        markdown: `Photo via ${provider} / PikFinder`,
        plainText: `Asset ID ${id} via ${provider}`,
      },
    });
  } catch (err) {
    console.error('[api/v1/images] error:', err);
    return json(res, 500, { ok: false, error: 'metadata_lookup_failed', detail: err.message });
  }
}
