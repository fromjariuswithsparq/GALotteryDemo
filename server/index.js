import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { createApp } from './app.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const isProd =
  process.argv.includes('--prod') || process.env.NODE_ENV === 'production';
const port = Number(process.env.PORT) || 3000;
const host = process.env.HOST || 'localhost';

const app = createApp();

if (isProd) {
  // Serve the built client from dist/ (run `npm run build` first).
  const dist = path.join(root, 'dist');
  app.use(express.static(dist));
  app.get('/{*splat}', (req, res) => {
    res.sendFile(path.join(dist, 'index.html'));
  });
} else {
  // Dev: one process, Vite runs as Express middleware with HMR.
  const { createServer } = await import('vite');
  const vite = await createServer({
    root,
    server: { middlewareMode: true },
    appType: 'spa',
  });
  app.use(vite.middlewares);
}

app.listen(port, host, (err) => {
  if (err) throw err;
  console.log(
    `Lottery Demo (${isProd ? 'production' : 'development'}) running at http://${host}:${port}`,
  );
});
