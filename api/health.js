import { creatorPricing } from './_lib/creatorPricing.js';
// api/health.js — GET /api/health
// Lightweight liveness + configuration probe. Confirms the serverless functions
// are actually executing (not being swallowed by the SPA rewrite) and reports
// which provider keys are configured in the server environment. Reports booleans
// only — never the key values.

import { guardMethod, applyCors, json } from './_lib/http.js';

export default function handler(req, res) {
  applyCors(req, res);
  if (guardMethod(req, res, ['GET'])) return;

  // Only the public Firebase Web SDK fields already shipped to browsers.
  if (req.query?.config === 'firebase-web') {
    return json(res, 200, {
      apiKey: process.env.VITE_FIREBASE_API_KEY,
      projectId: process.env.VITE_FIREBASE_PROJECT_ID,
      authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
      storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      appId: process.env.VITE_FIREBASE_APP_ID,
      measurementId: process.env.VITE_FIREBASE_MEASUREMENT_ID,
    });
  }
  res.setHeader('Cache-Control','no-store');
  return json(res, 200, {
    status: 'ok',
    pricing: creatorPricing(),
    time: new Date().toISOString(),
    checkout: {
      liveKeys: Boolean(process.env.RAZORPAY_KEY_ID?.trim().replace(/^['"]/, '').startsWith('rzp_live_') && process.env.RAZORPAY_KEY_SECRET),
      firebaseAdmin: Boolean(process.env.FIREBASE_SERVICE_ACCOUNT),
      webhook: Boolean(process.env.RAZORPAY_WEBHOOK_SECRET),
    },
    providers: {
      unsplash: Boolean(process.env.UNSPLASH_ACCESS_KEY),
      pexels: Boolean(process.env.PEXELS_API_KEY),
      pixabay: Boolean(process.env.PIXABAY_API_KEY),
      openverse: true, // no key required
      gemini: Boolean(process.env.GEMINI_API_KEY),
    },
  });
}
