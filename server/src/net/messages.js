import { z } from 'zod';
import { ITEM_KEYS, IMBUEMENTS, PVP_MODES, PVP_LIMIT, DIFFICULTY_IDS, EMOTE_IDS, PLACES, POTION_IDS, TOP_FLOOR, TOWN_SEATS } from '@ascension/shared';

// z.number() refuses NaN and Infinity, which JSON can still smuggle in as 1e999.
const place = z.number().min(-300).max(300);
const angle = z.number().min(-100).max(100);
/** The town is larger than an arena. */
const spot = z.number().min(-200).max(200);
const unit = z.number().min(-1.01).max(1.01);
const at = z.number().min(0).max(1e6);
const id = z.string().regex(/^[0-9a-f]{24}$/);
const floorId = z.number().int().min(1).max(TOP_FLOOR);
const difficultyId = z.enum(DIFFICULTY_IDS);
const placeId = z.enum(PLACES.map((p) => p.id));
const code = z.string().trim().toUpperCase().regex(/^[A-Z0-9]{5}$/);
const msg = (t, shape = {}) => z.object({ t: z.literal(t), ...shape });

export const clientMessage = z.discriminatedUnion('t', [
  msg('sync', { c: z.number() }),
  msg('arena.list'),
  msg('arena.join', { mode: z.enum(PVP_MODES) }),
  msg('arena.leave', { mode: z.enum(PVP_MODES) }),
  msg('fight.join', { fightId: id }),
  msg('fight.leave', { fightId: id }),
  msg('in', { x: place, z: place, yaw: angle, at, sprint: z.boolean().optional() }),
  msg('regroup'),
  msg('atlas.return'),
  msg('jump', { at }),
  msg('puzzle', { version: z.number().int().min(1), action: z.enum(['tap', 'reset', 'skip', 'bonus']), tile: z.number().int().min(0).max(24).optional() }),
  msg('cast', { held: z.boolean().optional(), allyId: z.number().int().min(1).max(PVP_LIMIT).optional(), skill: z.string().min(1).max(40), x: place, z: place, yaw: angle, tx: place.optional(), tz: place.optional(), at }),
  msg('glide.end'),
  msg('dodge', { still: z.boolean().optional(), x: place, z: place, dx: unit, dz: unit, at }),
  msg('parry', { x: place, z: place, yaw: angle, at }),
  msg('item', { index: z.number().int().min(0).max(ITEM_KEYS.length - 1) }),
  msg('quiver', { element: z.enum(IMBUEMENTS).nullable() }),
  msg('potion', { id: z.enum(POTION_IDS) }),
  msg('revive', { target: id, on: z.boolean() }),
  msg('party.create', { floorId, difficultyId, open: z.boolean().default(false) }),
  msg('party.join', { code }),
  msg('party.decline', { code }),
  msg('party.leave'),
  msg('party.set', { quick: z.boolean().optional(), floorId: floorId.optional(), difficultyId: difficultyId.optional(), open: z.boolean().optional() }),
  msg('party.ready', { ready: z.boolean() }),
  msg('party.kick', { characterId: id }),
  msg('party.start', { stair: id.optional() }),
  msg('party.list'),
  msg('party.say', { code, text: z.string() }),
  msg('party.voice', { code, mode: z.enum(['listen', 'mic', 'off']) }),
  msg('town.enter', { from: placeId.optional() }),
  msg('town.leave', { via: placeId.optional() }),
  msg('town.go', { x: spot, z: spot, yaw: angle, sprint: z.boolean().optional() }),
  msg('town.jump'),
  msg('town.seat', { seat: z.object({ id: z.number().int().min(0).max(TOWN_SEATS.length - 1), sitting: z.boolean() }).nullable() }),
  // Too long is answered in words, see chat.js. The size of a message is limited anyway.
  msg('town.say', { text: z.string() }),
  msg('town.emote', { id: z.enum(EMOTE_IDS) }),
  msg('town.invite', { characterId: id }),
]);

export const FIGHT_INPUT = new Set(['atlas.return', 'regroup', 'puzzle', 'in', 'jump', 'cast', 'glide.end', 'dodge', 'parry', 'item', 'quiver', 'potion', 'revive']);
/** Handled one at a time and in order, because they wait for the database or for those that do. */
export const isQueued = (t) => t.startsWith('arena.') || t.startsWith('party.') || (t.startsWith('town.') && t !== 'town.go');
/** Messages that can reach the database cost more of the sender's budget. */
export const costOf = (t) => (t.startsWith('arena.') || t.startsWith('party.') || t.startsWith('fight.') || t === 'town.enter' || t === 'town.invite' ? 5 : 1);
