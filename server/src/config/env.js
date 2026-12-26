import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const serverDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const envFile = path.join(serverDir, '.env');
if (process.env.NODE_ENV !== 'test' && fs.existsSync(envFile)) process.loadEnvFile(envFile);

const env = process.env.NODE_ENV ?? 'development';
const dataDir = path.join(serverDir, '.data');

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

export const config = {
  env,
  production: env === 'production',
  port: Number(process.env.PORT ?? 4100),
  mongodbUri: process.env.MONGODB_URI || null,
  mongoDbName: process.env.MONGO_DB_NAME ?? 'ascension',
  mongoDevPort: Number(process.env.MONGO_DEV_PORT ?? 27118),
  mongoDevDataDir: process.env.MONGO_DEV_DATA_DIR ? path.resolve(process.env.MONGO_DEV_DATA_DIR) : path.join(dataDir, 'mongo'),
  jwtSecret: jwtSecret(),
  sessionDays: 30,
  trustProxy: process.env.TRUST_PROXY ? Number(process.env.TRUST_PROXY) : false,
  /** The Vite dev server proxies sockets, so its origin differs from our host. */
  devOrigins: env === 'production' ? [] : ['localhost', '127.0.0.1'].map((h) => `http://${h}:${process.env.CLIENT_PORT ?? 5180}`),
  clientDist: path.resolve(serverDir, '../client/dist'),
  logLevel: process.env.LOG_LEVEL ?? 'info',
};
