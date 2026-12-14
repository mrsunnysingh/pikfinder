// api/template/[action].js — Consolidated template router (/api/templates and /api/template/generate)
import { applyCors, json } from '../_lib/http.js';
import listHandler from '../_lib/template/list.js';
import generateHandler from '../_lib/template/generate.js';

export default async function handler(req, res) {
  const pathname = String(req.url || '').split('?')[0];
  const action = String(req.query?.action || pathname.split('/').pop() || '').toLowerCase();

  switch (action) {
    case 'list':
    case 'templates':
      return listHandler(req, res);
    case 'generate':
      return generateHandler(req, res);
    default:
      applyCors(req, res, { anyOrigin: true });
      return json(res, 404, { ok: false, error: 'unknown_template_action', action: action || null });
  }
}
