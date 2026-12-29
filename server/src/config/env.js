import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const serverDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const envFile = path.join(serverDir, '.env');
if (process.env.NODE_ENV !== 'test' && fs.existsSync(envFile)) process.loadEnvFile(envFile);

const env = process.env.NODE_ENV ?? 'development';
const dataDir = path.join(serverDir, '.data');
const port = Number(process.env.PORT ?? 4100);

/** Development keeps a generated secret so sessions survive restarts. Production must provide one. */
function jwtSecret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (env === 'production') throw new Error('JWT_SECRET is required in production.');
  const file = path.join(dataDir, 'dev-jwt-secret');
  if (!fs.existsSync(file)) {
    fs.mkdirSync(dataDir, { recursive: true });
    fs.writeFileSync(file, crypto.randomBytes(48).toString('hex'));
  }
  return fs.readFileSync(file, 'utf8');
}

/** The Vite dev server on its own port, and this server when it serves the built client. */
const devOrigins = env === 'production' ? [] : [process.env.CLIENT_PORT ?? 5180, port].flatMap((p) => [`http://localhost:${p}`, `http://127.0.0.1:${p}`]);

/** Where the game is played, for example https://play.example. Wallets show this address when they ask for a signature. */
const publicOrigins = (process.env.PUBLIC_ORIGIN ?? '').split(',').map((s) => s.trim()).filter(Boolean).map((s) => {
  const url = URL.canParse(s) ? new URL(s) : null;
  if (!/^https?:$/.test(url?.protocol) || url.href !== `${url.origin}/`) throw new Error(`PUBLIC_ORIGIN must look like https://play.example, without a path. It has "${s}".`);
  return url.origin;
});

export const config = {
  env,
  production: env === 'production',
  port,
  host: process.env.BIND_HOST || undefined,
  mongodbUri: process.env.MONGODB_URI || null,
  mongoDbName: process.env.MONGO_DB_NAME ?? 'ascension',
  mongoDevPort: Number(process.env.MONGO_DEV_PORT ?? 27118),
  mongoDevDataDir: process.env.MONGO_DEV_DATA_DIR ? path.resolve(process.env.MONGO_DEV_DATA_DIR) : path.join(dataDir, 'mongo'),
  jwtSecret: jwtSecret(),
  sessionDays: 30,
  trustProxy: process.env.TRUST_PROXY ? Number(process.env.TRUST_PROXY) : false,
  /**
   * The addresses our pages are opened at. Wallet requests may come from nowhere else, and without one wallets are off.
   * Sockets may come from these too, when a proxy or the Vite dev server puts another host in the request.
   */
  origins: [...new Set([...publicOrigins, ...devOrigins])],
  clientDist: path.resolve(serverDir, '../client/dist'),
  logLevel: process.env.LOG_LEVEL ?? 'info',
};
