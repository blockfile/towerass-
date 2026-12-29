import http from 'node:http';
import { config } from './config/env.js';
import { createApp } from './app.js';
import { connectDb, ensureCollections } from './db/connect.js';
import { Fight } from './game/fight.js';
import { rollRewards } from './game/loot.js';
import { log } from './lib/logger.js';
import './models/index.js';
import { createLive } from './net/live.js';
import { recoverFights } from './services/fights.js';
import { watchExpiry } from './services/market.js';

let db;
try {
  db = await connectDb(config);
  await ensureCollections({ sync: !config.production });
  await recoverFights({ roll: rollRewards });
} catch (err) {
  log.error(`database startup failed: ${err.message}`);
  process.exit(1);
}

const live = createLive({ Fight, roll: rollRewards });
const expiry = watchExpiry({ tell: live.returned });
const server = http.createServer(createApp({ live }));
live.attach(server);
server.on('error', (err) => {
  log.error(`cannot listen on port ${config.port}: ${err.message}`);
  db.stop().finally(() => process.exit(1));
});
server.listen(config.port, config.host, () => log.info(`The Ascension API is ready on http://${config.host ?? 'localhost'}:${config.port}`));

let stopping = false;
async function shutdown() {
  if (stopping) return;
  stopping = true;
  setTimeout(() => process.exit(1), 8000).unref();
  server.close();
  await live.close();
  await expiry.stop();
  await db.stop().catch((err) => log.warn(err.message));
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
