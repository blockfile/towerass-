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
export function createApp({ live }) {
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
  if (fs.existsSync(config.clientDist)) {
    // Everything the build puts into assets/ carries a hash of its content in its name, so it never changes.
    app.use('/assets', express.static(path.join(config.clientDist, 'assets'), { immutable: true, maxAge: '1y' }));
    app.use(express.static(config.clientDist, { index: false, maxAge: '1h' }));
    app.get(/.*/, (_req, res) => res.sendFile(path.join(config.clientDist, 'index.html')));
  }
  app.use(errorHandler);
  return app;
}
