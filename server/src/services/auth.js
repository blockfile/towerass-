import crypto from 'node:crypto';
import { promisify } from 'node:util';
import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { GameError } from '../lib/errors.js';
import { Account } from '../models/index.js';

const scrypt = promisify(crypto.scrypt);
const PARAMS = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

async function hashPassword(password, salt = crypto.randomBytes(16)) {
  const key = await scrypt(password.normalize('NFKC'), salt, 32, PARAMS);
  return `${salt.toString('base64')}.${key.toString('base64')}`;
}
async function verifyPassword(password, stored) {
  const [salt, key] = stored.split('.').map((s) => Buffer.from(s, 'base64'));
  return crypto.timingSafeEqual(key, await scrypt(password.normalize('NFKC'), salt, 32, PARAMS));
}
// Checked when the email is unknown, so both cases take the same time.
const decoy = hashPassword(crypto.randomBytes(12).toString('hex'));

export async function register({ email, password }) {
  const passwordHash = await hashPassword(password);
  try {
    return await Account.create({ email, passwordHash });
  } catch (err) {
    if (err?.code === 11000) throw new GameError(409, 'email_taken', 'That email already has an account. Sign in instead.');
    throw err;
  }
}

export async function login({ email, password }) {
  const account = await Account.findOne({ email });
  const ok = await verifyPassword(password, account?.passwordHash ?? (await decoy));
  if (!account || !ok) throw new GameError(401, 'bad_login', 'Email or password is incorrect.');
  return account;
}

export const SESSION_COOKIE = 'ascension_session';
export const sessionCookie = { httpOnly: true, sameSite: 'lax', secure: config.production, path: '/', maxAge: config.sessionDays * 86400_000 };
export const signSession = (account) => jwt.sign({ sub: String(account._id) }, config.jwtSecret, { expiresIn: `${config.sessionDays}d`, algorithm: 'HS256' });
export function readSession(token) {
  try {
    return jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] }).sub;
  } catch {
    return null;
  }
}
