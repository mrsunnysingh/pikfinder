import creator from '../_lib/ai/creator.js';
// api/ai/[action].js — Consolidated AI router (/api/ai-bg, /api/ai-search, /api/gemini)
import { applyCors, json } from '../_lib/http.js';
import bgHandler from '../_lib/ai/bg.js';
import searchHandler from '../_lib/ai/search.js';
import geminiHandler from '../_lib/ai/gemini.js';

export default async function handler(req, res) {
  const pathname = String(req.url || '').split('?')[0];
  const action = String(req.query?.action || pathname.split('/').pop() || '').toLowerCase();

  switch (action) {
    case 'creator': return creator(req,res);
    case 'bg':
    case 'ai-bg':
      return bgHandler(req, res);
    case 'search':
    case 'ai-search':
      return searchHandler(req, res);
    case 'gemini':
      return geminiHandler(req, res);
    default:
      applyCors(req, res, { anyOrigin: true });
      return json(res, 404, { ok: false, error: 'unknown_ai_action', action: action || null });
  }
}
