import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { config } from '../config/env.js';
import { GameError } from '../lib/errors.js';
import { log } from '../lib/logger.js';
import { Account } from '../models/index.js';
import { SESSION_COOKIE, readSession } from '../services/auth.js';

/** Validate a request part and replace it with the parsed value. */
export const body = (schema) => (req, _res, next) => {
  const r = schema.safeParse(req.body ?? {});
  if (!r.success) throw new GameError(400, 'invalid', r.error.issues[0].message, { field: r.error.issues[0].path.join('.') });
  req.input = r.data;
  next();
};

export const objectId = z.string().regex(/^[0-9a-f]{24}$/, 'Unknown id.');
export const idParam = (req, _res, next) => {
  if (!objectId.safeParse(req.params.id).success) throw new GameError(404, 'not_found', 'Not found.');
  next();
};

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
  next();
}

const limiter = (windowMs, limit, message) =>
  rateLimit({
    // On a developer's own machine every player shares one address.
    windowMs, limit: config.production ? limit : limit * 20, standardHeaders: 'draft-8', legacyHeaders: false,
    skip: () => config.env === 'test',
    handler: (_req, _res, next) => next(new GameError(429, 'slow_down', message)),
  });
export const authLimit = limiter(10 * 60_000, 30, 'Too many attempts. Wait a few minutes and try again.');
export const apiLimit = limiter(60_000, 300, 'Too many requests. Wait a moment.');

export function errorHandler(err, _req, res, _next) {
  if (err instanceof GameError) return res.status(err.status).json({ error: { code: err.code, message: err.message, ...err.extra } });
  if (err?.type === 'entity.parse.failed' || err?.type === 'entity.too.large') return res.status(400).json({ error: { code: 'invalid', message: 'The request could not be read.' } });
  log.error(err);
  return res.status(500).json({ error: { code: 'server', message: 'Something went wrong on the server. Try again.' } });
}
