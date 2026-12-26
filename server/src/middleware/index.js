import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { config } from '../config/env.js';
import { GameError } from '../lib/errors.js';
import { log } from '../lib/logger.js';
import { Account } from '../models/index.js';
import { SESSION_COOKIE, readSession } from '../services/auth.js';

/** Validate a request part and keep the parsed value. */
const parsed = (schema, read) => (req, _res, next) => {
  const r = schema.safeParse(read(req));
  if (!r.success) throw new GameError(400, 'invalid', r.error.issues[0].message, { field: r.error.issues[0].path.join('.') });
  req.input = r.data;
  next();
};
export const body = (schema) => parsed(schema, (req) => req.body ?? {});
/** What follows the question mark. An empty value counts as none. */
export const query = (schema) => parsed(schema, (req) => Object.fromEntries(Object.entries(req.query).filter(([, v]) => v !== '')));

export const objectId = z.string().regex(/^[0-9a-f]{24}$/, 'Unknown id.');
export const idParam = (req, _res, next) => {
  if (!objectId.safeParse(req.params.id).success) throw new GameError(404, 'not_found', 'Not found.');
  next();
};

/** For anything a wallet signs: the request must come from one of our own pages. `req.origin` is then safe to show in a text. */
export function fromOurPage(req, _res, next) {
  if (!config.origins.length) throw new GameError(503, 'wallets_off', 'Wallets are not set up on this server yet. Use your email and password.');
  req.origin = config.origins.find((origin) => origin === req.get('origin'));
  if (!req.origin) throw new GameError(403, 'bad_origin', `Wallets only work at ${config.origins[0]}. Open the game there and try again.`);
  next();
}

export async function signedIn(req, _res, next) {
  const id = readSession(req.cookies?.[SESSION_COOKIE]);
  const account = id && (await Account.findById(id));
  if (!account) throw new GameError(401, 'signed_out', 'Sign in to continue.');
  req.account = account;
  next();
}

export function hasCharacter(req, _res, next) {
  if (!req.account.characterId) throw new GameError(409, 'no_character', 'Create a hero first.');
  req.characterId = req.account.characterId;
  // A page says which hero it shows. Another window or device may have chosen a different one since.
  const shown = req.get('x-hero');
  if (shown && shown !== String(req.characterId)) throw new GameError(409, 'changed', 'You are playing another hero now. Check and try again.');
  next();
}

const limiter = (windowMs, limit, message, keyGenerator) =>
  rateLimit({
    // On a developer's own machine every player shares one address.
    windowMs, limit: config.production ? limit : limit * 20, standardHeaders: 'draft-8', legacyHeaders: false,
    skip: () => config.env === 'test', ...(keyGenerator && { keyGenerator }),
    handler: (_req, _res, next) => next(new GameError(429, 'slow_down', message)),
  });
export const authLimit = limiter(10 * 60_000, 30, 'Too many attempts. Wait a few minutes and try again.');
export const walletLimit = limiter(10 * 60_000, 40, 'Too many wallet requests. Wait a few minutes and try again.');
// By account: people behind one address do not share these, and many addresses do not add up.
const byAccount = (req) => String(req.account._id);
export const marketLimit = limiter(60_000, 60, 'Too many trades at once. Wait a moment.', byAccount);
export const marketSearchLimit = limiter(60_000, 150, 'Too many searches. Wait a moment.', byAccount);
export const apiLimit = limiter(60_000, 300, 'Too many requests. Wait a moment.');

export function errorHandler(err, _req, res, _next) {
  if (err instanceof GameError) return res.status(err.status).json({ error: { code: err.code, message: err.message, ...err.extra } });
  // Express and its parsers say so when the request is at fault. A missing file of ours is a 404 and does get logged.
  if (err?.status >= 400 && err.status < 500 && err.status !== 404) return res.status(400).json({ error: { code: 'invalid', message: 'The request could not be read.' } });
  log.error(err);
  return res.status(500).json({ error: { code: 'server', message: 'Something went wrong on the server. Try again.' } });
}
