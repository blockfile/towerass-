import { z } from 'zod';
import { DIFFICULTY_IDS, POTION_IDS, TOP_FLOOR } from '@ascension/shared';

// z.number() refuses NaN and Infinity, which JSON can still smuggle in as 1e999.
const place = z.number().min(-100).max(100);
const angle = z.number().min(-100).max(100);
const unit = z.number().min(-1.01).max(1.01);
const at = z.number().min(0).max(1e6);
const id = z.string().regex(/^[0-9a-f]{24}$/);
const floorId = z.number().int().min(1).max(TOP_FLOOR);
const difficultyId = z.enum(DIFFICULTY_IDS);
const msg = (t, shape = {}) => z.object({ t: z.literal(t), ...shape });

export const clientMessage = z.discriminatedUnion('t', [
  msg('sync', { c: z.number() }),
  msg('fight.join', { fightId: id }),
  msg('fight.leave', { fightId: id }),
  msg('in', { x: place, z: place, yaw: angle, at }),
  msg('cast', { skill: z.string().min(1).max(40), x: place, z: place, yaw: angle, tx: place.optional(), tz: place.optional(), at }),
  msg('dodge', { x: place, z: place, dx: unit, dz: unit, at }),
  msg('parry', { x: place, z: place, yaw: angle, at }),
  msg('potion', { id: z.enum(POTION_IDS) }),
  msg('revive', { target: id, on: z.boolean() }),
  msg('party.create', { floorId, difficultyId, open: z.boolean().default(false) }),
  msg('party.join', { code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{5}$/) }),
  msg('party.leave'),
  msg('party.set', { floorId: floorId.optional(), difficultyId: difficultyId.optional(), open: z.boolean().optional() }),
  msg('party.ready', { ready: z.boolean() }),
  msg('party.kick', { characterId: id }),
  msg('party.start'),
  msg('party.list'),
]);

export const FIGHT_INPUT = new Set(['in', 'cast', 'dodge', 'parry', 'potion', 'revive']);
/** Messages that can reach the database cost more of the sender's budget. */
export const costOf = (t) => (t.startsWith('party.') || t.startsWith('fight.') ? 5 : 1);
