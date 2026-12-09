import 'dotenv/config';
import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import matchHandler from './api/match.js';
import searchHandler from './api/search.js';
import reportsHandler from './api/reports.js';
import notificationsHandler from './api/notifications.js';
import adminHandler from './api/admin.js';
import uploadHandler from './api/upload.js';
import nearbyHandler from './api/nearby.js';
import authHandler from './api/auth.js';

const PORT = 3000;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '20mb' }));

  // Mount Vercel-compatible /api endpoints for local & AI Studio dev server
  app.all('/api/auth', (req, res) => authHandler(req, res));
  app.all('/api/match', (req, res) => matchHandler(req, res));
  app.all('/api/search', (req, res) => searchHandler(req, res));
  app.all('/api/reports', (req, res) => reportsHandler(req, res));
  app.all('/api/notifications', (req, res) => notificationsHandler(req, res));
  app.all('/api/admin', (req, res) => adminHandler(req, res));
  app.all('/api/upload', (req, res) => uploadHandler(req, res));
  app.all('/api/nearby', (req, res) => nearbyHandler(req, res));

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`RESQNET server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
