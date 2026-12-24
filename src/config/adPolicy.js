// Central per-route AdSense eligibility and script-control rules.
// Publisher ID matches public/ads.txt and index.html.
export const ADSENSE_CLIENT = 'ca-pub-7308342607638280';

// Do not turn on sitewide Auto ads in code; only explicit editorial placements render.
export const ADSENSE_AUTO_ADS = false;

// Routes where ads or ad scripts must NOT appear:
// raw stock-result grids, empty/app workspaces, auth/account flows, unfinished/gated pages, and 404.
export const AD_BLOCKED_PREFIXES = [
  '/search',
  '/studio',
  '/pdf-editor',
  '/collections',
  '/favorites',
  '/profile',
  '/settings',
  '/dashboard',
  '/community',
  '/business',
  '/billing',
  '/pricing',
  '/waitlist',
  '/admin',
  '/analytics',
  '/products',
  '/q',
  '/qr-codes',
  '/pikfinder-for-zoho',
  '/404',
];

export function normalizePathname(pathname = '/') {
  const clean = String(pathname || '/').split(/[?#]/)[0].replace(/\/+$/, '');
  return clean || '/';
}

export function isAdAllowedRoute(pathname, { isEmpty = false, isAuthOpen = false, disabled = false } = {}) {
  if (disabled || isEmpty || isAuthOpen) return false;
  const path = normalizePathname(pathname);
  for (const prefix of AD_BLOCKED_PREFIXES) {
    if (path === prefix || path.startsWith(`${prefix}/`)) return false;
  }
  return true;
}
