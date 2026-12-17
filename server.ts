import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { getDb } from './server/db';
import { CryptoConfigurationError } from './server/security/crypto';
import { createAdminAuthRouter } from './server/routes/adminAuth';
import { createAdminApiRouter } from './server/routes/adminApi';
import { createStorefrontRouter } from './server/routes/storefront';
import { createWebhooksRouter } from './server/routes/webhooks';
import { processPendingBackgroundJobs } from './server/services/automationEngine';

export async function createHappiMeServer() {
  const app = express();
  app.set('trust proxy', 1);

  // Initialize database & official HappiMe defaults immediately
  const db = getDb();

  // Security headers (iframe-compatible in AI Studio preview — never emit X-Frame-Options: DENY)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  // Restrictive CORS (never wildcard '*' on authenticated endpoints)
  const allowedOrigins = new Set(
    [
      ...(process.env.HAPPIME_ALLOWED_ORIGINS || '').split(','),
      process.env.APP_URL || '',
      'http://localhost:3000',
      'http://127.0.0.1:3000',
    ]
      .map((s) => s.trim().replace(/\/+$/, ''))
      .filter(Boolean),
  );
  app.use('/api', (req, res, next) => {
    const origin = req.headers.origin;
    if (origin) {
      const normalizedOrigin = origin.trim().replace(/\/+$/, '');
      const fwdProto = String(req.headers['x-forwarded-proto'] || req.protocol || 'http')
        .split(',')[0]
        .trim();
      const fwdHost = String(req.headers['x-forwarded-host'] || req.get('host') || '')
        .split(',')[0]
        .trim();
      const hostOrigin = fwdHost ? `${fwdProto}://${fwdHost}` : '';
      const rawHostOrigin = req.get('host') ? `${req.protocol}://${req.get('host')}` : '';

      if (
        allowedOrigins.has(normalizedOrigin) ||
        (hostOrigin && normalizedOrigin === hostOrigin) ||
        (rawHostOrigin && normalizedOrigin === rawHostOrigin)
      ) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Access-Control-Allow-Credentials', 'true');
        res.setHeader('Vary', 'Origin');
        res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization,X-Requested-With');
      }
      if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
      }
    }
    next();
  });

  // Mount raw-body webhooks BEFORE express.json() so HMAC signatures verify exact raw bytes
  app.use('/api/webhooks', createWebhooksRouter());

  // Standard JSON parser for authenticated & storefront APIs
  app.use('/api', express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'happime-commerce', timestamp: new Date().toISOString() });
  });

  app.use('/api/admin/auth', createAdminAuthRouter());
  app.use('/api/admin', createAdminApiRouter());
  app.use('/api/storefront', createStorefrontRouter());

  // API 404 fallback
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Structured JSON error handler for /api so server/config errors never leak HTML 500s or crash the storefront
  app.use('/api', (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (res.headersSent) return;
    if (err instanceof CryptoConfigurationError) {
      res.status(err.statusCode).json({ error: err.message, code: err.code });
      return;
    }
    if (err && typeof err === 'object' && 'type' in err && (err as { type?: string }).type === 'entity.parse.failed') {
      res.status(400).json({ error: 'Malformed JSON request payload.', code: 'INVALID_JSON' });
      return;
    }
    console.error('[HappiMe API Error]', err);
    const message = err instanceof Error ? err.message : 'Internal server error.';
    res.status(500).json({ error: message, code: 'INTERNAL_SERVER_ERROR' });
  });

  // Durable background job polling loop (processes pending retries every 30s)
  const jobTimer = setInterval(() => {
    try {
      processPendingBackgroundJobs(db);
    } catch {
      // Never crash server on background job poll
    }
  }, 30_000);
  jobTimer.unref();

  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(process.cwd(), 'dist');

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  return app;
}

// Start listener when invoked directly
const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(process.cwd(), 'server.ts');

if (isDirectRun) {
  const port = Number(process.env.PORT || 3000);
  createHappiMeServer()
    .then((app) => {
      app.listen(port, '0.0.0.0', () => {
        console.log(`HappiMe storefront + Super Admin server listening on http://0.0.0.0:${port}`);
      });
    })
    .catch((err) => {
      console.error('Failed to start HappiMe server:', err);
      process.exit(1);
    });
}
