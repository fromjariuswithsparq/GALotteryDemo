import express from 'express';

// API routes live here, separate from Vite/static serving, so they can be
// tested without starting a dev server. Secrets from .env are read only on
// the server (process.env) and must never be sent to the client.
export function createApiRouter() {
  const router = express.Router();

  router.get('/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  // Unknown /api paths return JSON 404 instead of falling through to the SPA.
  router.use((req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  return router;
}

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json());
  app.use('/api', createApiRouter());
  return app;
}
