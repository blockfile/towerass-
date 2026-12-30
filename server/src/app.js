import fs from 'node:fs';
import path from 'node:path';
import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import { config } from './config/env.js';
import { GameError } from './lib/errors.js';
import { errorHandler } from './middleware/index.js';
import { apiRoutes } from './routes/index.js';

/** App factory: no listening and no database connection, so tests can use it directly. `live` comes from net/live.js. */
export function createApp({ live, clientDist = config.clientDist }) {
  const app = express();
  app.disable('x-powered-by');
  if (config.trustProxy) app.set('trust proxy', config.trustProxy);
  app.use(helmet({
    // Our own pages may say which address they were opened at: see walletsAt(). Other sites learn nothing.
    referrerPolicy: { policy: 'same-origin' },
    contentSecurityPolicy: { directives: { 'style-src': ["'self'", "'unsafe-inline'"], 'img-src': ["'self'", 'data:', 'blob:'], 'worker-src': ["'self'", 'blob:'] } },
  }));
  app.use(cookieParser());
  app.use(express.json({ limit: '20kb' }));
  app.use('/api', apiRoutes(live));
  app.use('/api', () => {
    throw new GameError(404, 'not_found', 'Not found.');
  });
  // `npm run build` then `npm start` serves the whole game from one port.
  if (fs.existsSync(clientDist)) {
    // A missing module must never be cached as a successful HTML response.
    app.use('/assets', express.static(path.join(clientDist, 'assets'), { immutable: true, maxAge: '1y', redirect: false }));
    app.use('/assets', (_req, res) => res.status(404).set('Cache-Control', 'no-store').end());
    const page = (_req, res) => res.set('Cache-Control', 'no-store').sendFile(path.join(clientDist, 'index.html'));
    app.get('/index.html', page);
    app.use(express.static(clientDist, { index: false, maxAge: '1h' }));
    app.get(/.*/, page);
  }
  app.use(errorHandler);
  return app;
}
