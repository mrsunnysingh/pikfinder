import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

function readRequestBody(req) {
  return new Promise((resolve) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
    });
    req.on('end', () => {
      if (!data) return resolve(null);
      try {
        resolve(JSON.parse(data));
      } catch {
        resolve(data);
      }
    });
    req.on('error', () => {
      resolve(null);
    });
  });
}

function resolveApiTarget(relPath, query) {
  const staticMap = {
    'ai-bg': { file: './api/ai/[action].js', action: 'bg' },
    'ai-search': { file: './api/ai/[action].js', action: 'search' },
    gemini: { file: './api/ai/[action].js', action: 'gemini' },
    templates: { file: './api/template/[action].js', action: 'list' },
  };
  if (staticMap[relPath]) {
    query.action = staticMap[relPath].action;
    return path.resolve(staticMap[relPath].file);
  }

  let targetFile = path.resolve(`./api/${relPath}.js`);
  if (fs.existsSync(targetFile)) return targetFile;

  targetFile = path.resolve(`./api/${relPath}/index.js`);
  if (fs.existsSync(targetFile)) return targetFile;

  const parts = relPath.split('/').filter(Boolean);
  if (parts.length >= 2) {
    const actionFile = path.resolve(`./api/${parts[0]}/[action].js`);
    if (fs.existsSync(actionFile) && parts.length === 2) {
      query.action = parts[1];
      return actionFile;
    }
    const catchAllFile = path.resolve(`./api/${parts[0]}/[...slug].js`);
    if (fs.existsSync(catchAllFile)) {
      query.slug = parts.slice(1);
      return catchAllFile;
    }
  }
  return null;
}

function createApiMiddleware() {
  return async (req, res, next) => {
    if (!req.url || !req.url.startsWith('/api')) return next();
    const [pathname, search] = req.url.split('?');
    const query = Object.fromEntries(new URLSearchParams(search || ''));

    let relPath = pathname.replace(/^\/api\/?/, '');
    if (!relPath) relPath = 'index';

    const targetFile = resolveApiTarget(relPath, query);
    if (!targetFile || !fs.existsSync(targetFile)) {
      return next();
    }

    try {
      let body = null;
      if (!relPath.startsWith('razorpay/') && ['POST', 'PUT', 'PATCH'].includes(req.method)) {
        body = await readRequestBody(req);
      }

      req.query = query;
      req.body = body;

      res.status = (code) => {
        res.statusCode = code;
        return res;
      };
      res.json = (data) => {
        if (!res.headersSent) res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(data));
      };
      res.send = (data) => {
        if (!res.headersSent && !res.getHeader('Content-Type')) {
          res.setHeader('Content-Type', typeof data === 'object' ? 'application/json' : 'text/plain');
        }
        res.end(typeof data === 'object' ? JSON.stringify(data) : String(data));
      };

      const fileUrl = `${pathToFileURL(targetFile).href}?t=${Date.now()}`;
      const mod = await import(fileUrl);
      const handler = mod.default || mod;
      await handler(req, res);
    } catch (err) {
      console.error('[vite-api-dev] error executing handler:', err);
      if (!res.headersSent) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ ok: false, error: 'internal_dev_api_error', message: err.message }));
      }
    }
  };
}

/**
 * Dev server plugin to execute serverless API endpoints during local Vite development.
 */
function apiDevServerPlugin() {
  return {
    name: 'api-dev-server',
    configureServer(server) {
      server.middlewares.use(createApiMiddleware());
    },
    configurePreviewServer(server) {
      server.middlewares.use(createApiMiddleware());
      server.middlewares.use((req, res, next) => {
        if (!req.url || req.method !== 'GET') return next();
        const [pathname] = req.url.split('?');
        if (pathname.startsWith('/api') || pathname.includes('.')) return next();
        const clean = pathname.replace(/^\/+|\/+$/g, '');
        const candidate = clean ? path.resolve(`./dist/${clean}/index.html`) : path.resolve('./dist/index.html');
        if (fs.existsSync(candidate)) {
          res.statusCode = 200;
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.end(fs.readFileSync(candidate, 'utf8'));
          return;
        }
        next();
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig(async ({ mode, command }) => {
  // Expose server-side env vars (.env / .env.local) to local /api/* handlers.
  const env = loadEnv(mode, process.cwd(), '');
  for (const [k, v] of Object.entries(env)) {
    if (process.env[k] === undefined) process.env[k] = v;
  }

  // Cloudflare builds can embed the public SDK settings once instead of
  // making every first visit wait for a round trip to the API.
  if (command === 'build' && (env.CF_PAGES || env.WORKERS_CI || env.CF_WORKER_NAME) &&
      (!env.VITE_FIREBASE_API_KEY || !env.VITE_FIREBASE_PROJECT_ID)) {
    try {
      const response = await fetch('https://pikfinder.vercel.app/api/health?config=firebase-web',
        { redirect: 'error', signal: AbortSignal.timeout(4000) });
      const config = response.ok && await response.json();
      if (config.projectId === 'pikfinder-6cfb9' && config.apiKey && config.appId && config.authDomain) {
        for (const field of ['apiKey','projectId','appId','authDomain','storageBucket','messagingSenderId','measurementId']) {
          const name = 'VITE_FIREBASE_' + field.replace(/[A-Z]/g, c => '_' + c).toUpperCase();
          if (typeof config[field] === 'string') process.env[name] = config[field];
        }
      }
    } catch { console.warn('Using runtime Firebase configuration fallback'); }
  }

  return {
    plugins: [react(), apiDevServerPlugin()],
    resolve: {
      dedupe: ['react', 'react-dom'],
    },
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-router-dom', '@phosphor-icons/react'],
    },
    server: {
      port: 5173,
    },
  };
});
