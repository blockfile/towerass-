import { Router } from 'express';
import { z } from 'zod';
import { ITEM_KEYS, SLOT_IDS, IMBUEMENTS, ATTRS, ATTR_MAX, CARD_DEFS, SUPERIOR, CLASS_IDS, GENDERS, DIFFICULTY_IDS, FLAWS, POTION_IDS, SKILLS, SKILL_SLOTS, TOP_FLOOR } from '@ascension/shared';
import { apiLimit, authLimit, body, hasCharacter, idParam, objectId, signedIn } from '../middleware/index.js';
import { GameError } from '../lib/errors.js';
import { Account } from '../models/index.js';
import { SESSION_COOKIE, addEmail, login, readSession, register, sessionCookie, signIn } from '../services/auth.js';
import { createCharacter, deleteCharacter, meView, selectCharacter } from '../services/characters.js';
import { getFight } from '../services/fights.js';
import { buyArrows, setQuiver, setItemKey, addSocket, imbueWeapon, buyDraught, dispose, enhance, equip, insertCard, removeSocket, unequip } from '../services/inventory.js';
import { learn, reset, setSlots, setCastRank, suggest, train, resetStats, changeJob, saveKeys } from '../services/skills.js';
import { marketRoutes } from './market.js';
import { forgetWallet, walletRoutes } from './wallet.js';

const credentials = z.object({
  email: z.string().trim().toLowerCase().max(200).pipe(z.email('Enter a valid email address.')),
  password: z.string().min(8, 'Use at least 8 characters.').max(200, 'Use at most 200 characters.'),
});
const LOOKALIKES = [/\p{Script=Latin}/u, /\p{Script=Cyrillic}/u, /\p{Script=Greek}/u];
const nameRule = 'Use 2 to 16 letters or numbers, starting with a letter.';
const heroName = z.string().trim().transform((name) => name.replace(/ +/g, ' ')).pipe(
  z.string().regex(/^[\p{L}][\p{L}\p{N}' -]{1,15}$/u, nameRule)
    // Some letters draw nothing.
    .refine((name) => !/\p{Default_Ignorable_Code_Point}/u.test(name), nameRule)
    .refine((name) => LOOKALIKES.filter((script) => script.test(name)).length < 2, 'Use letters of one alphabet only.'),
);
const newCharacter = z.object({
  name: heroName,
  classId: z.enum(CLASS_IDS, 'Choose a class.'),
  gender: z.enum(GENDERS, 'Choose a gender.').optional(),
});
const itemRef = z.object({ itemId: objectId });
const socket = itemRef.extend({
  cardId: z.enum(Object.keys(CARD_DEFS), 'Unknown monster card.'),
  from: z.number().int().min(0).optional(),
});
const skillId = z.enum(Object.keys(SKILLS), 'Unknown skill.');

/** `live` is the real-time side: see net/live.js. */
export function apiRoutes(live) {
  const r = Router();
  r.get('/health', (_req, res) => res.json({ ok: true }));
  r.use(apiLimit);

  r.post('/auth/register', authLimit, body(credentials), async (req, res) => {
    const account = await register(req.input);
    await forgetWallet(req, res);
    signIn(account, res).status(201).json(await meView(account));
  });
  r.post('/auth/login', authLimit, body(credentials), async (req, res) => {
    const account = await login(req.input);
    await forgetWallet(req, res);
    signIn(account, res).json(await meView(account));
  });
  r.post('/auth/logout', async (req, res) => {
    const accountId = readSession(req.cookies?.[SESSION_COOKIE]);
    if (accountId) live.signedOut(accountId);
    await forgetWallet(req, res);
    const { maxAge, ...options } = sessionCookie;
    res.clearCookie(SESSION_COOKIE, options).json({ ok: true });
  });

  r.get('/world', (_req, res) => res.json({ counts: live.world() }));

  r.use('/wallet', walletRoutes());

  r.use(signedIn);
  const me = async (req, extra = {}) => ({ me: await meView(await Account.findById(req.account._id)), ...extra });
  r.get('/me', async (req, res) => res.json(await meView(req.account)));
  r.post('/auth/email', authLimit, body(credentials), async (req, res) => {
    await addEmail(req.account, req.input);
    res.json(await me(req));
  });
  r.post('/characters', body(newCharacter), async (req, res) => {
    await createCharacter(req.account, req.input);
    live.heroSwitched(req.account._id);
    res.status(201).json(await me(req));
  });
  r.post('/characters/:id/select', idParam, async (req, res) => {
    await selectCharacter(req.account, req.params.id);
    if (String(req.account.characterId) !== req.params.id) live.heroSwitched(req.account._id);
    res.json(await me(req));
  });

  r.post('/characters/:id/delete', idParam, body(z.strictObject({ name: z.string().min(1).max(32) })), async (req, res) => {
    const switched = await deleteCharacter(req.account, req.params.id, req.input.name);
    if (switched) live.heroSwitched(req.account._id);
    live.heroDeleted(req.params.id);
    res.json(await me(req));
  });

  // Pages from before players had a market of their own still ask here.
  r.post('/shop/buy', () => {
    throw new GameError(410, 'reload', 'The shop has moved. Reload the page: the Still in the square sells draughts.');
  });

  r.use(hasCharacter);
  const changing = (run) => async (req, res) => {
    const outcome = await run(req.characterId, req.input);
    live.heroChanged(req.characterId);
    res.json(await me(req, { outcome: outcome ?? null }));
  };
  const change = (path, schema, run) => r.post(path, body(schema), changing(run));
  change('/cards/insert', socket, insertCard);
  change('/cards/remove', socket.extend({ index: z.number().int().min(0) }), removeSocket);
  const imprint = z.enum(IMBUEMENTS).nullable();
  change('/forge/arrows', z.object({ element: z.enum(IMBUEMENTS), bundles: z.number().int().min(1).max(20) }), buyArrows);
  change('/inventory/quiver', z.object({ element: imprint }), setQuiver);
  change('/inventory/item-key', z.object({
    index: z.number().int().min(0).max(ITEM_KEYS.length - 1),
    key: z.enum([...IMBUEMENTS, 'outfit']).nullable(),
    name: z.string().trim().min(1).max(18).optional(),
    itemIds: z.array(objectId).min(1).max(SLOT_IDS.length).refine(ids => new Set(ids).size === ids.length, 'Choose each piece once.').optional(),
  }).refine(v => !v.itemIds || v.key === 'outfit', 'Only gear sets can contain equipment.'), setItemKey);
  change('/inventory/imbue', itemRef.extend({ element: imprint, previous: imprint }), imbueWeapon);
  change('/inventory/socket', itemRef.extend({ capacity: z.number().int().min(1).max(3) }), addSocket);
  change('/inventory/equip', itemRef, equip);
  change('/inventory/unequip', itemRef, unequip);
  change('/inventory/dispose', z.object({ itemIds: z.array(objectId).min(1, 'Choose at least one item.').max(100), mode: z.literal('sell', 'Gear can only be sold for Gold. Clear Tower floors for forging materials.') }), dispose);
  change('/inventory/enhance', itemRef.extend({ from: z.number().int().min(0).max(15), flaw: z.enum(FLAWS).nullish() }), enhance);
  change('/still/buy', z.object({ id: z.enum(POTION_IDS, 'The Still does not make that.'), quantity: z.number().int().min(1).max(20).default(1) }), buyDraught);
  r.use('/market', marketRoutes({ live, change: changing }));
  const job = z.enum(Object.keys(SUPERIOR));
  const rank = z.number().int().min(1).max(ATTR_MAX);
  // Older clients omit VIT. The stale draft check still protects any trained ranks.
  const attrs = z.object(Object.fromEntries(ATTRS.map((k) => [k, k === 'vit' ? rank.default(1) : rank]))).strict();
  const price = z.number().int().min(0);
  change('/jobs/change', z.object({ job, from: job.nullable(), price }), changeJob);
  change('/stats/train', z.object({ attrs, from: attrs }), train);
  change('/stats/reset', z.object({ price, from: attrs }), resetStats);
  change('/skills/keys', z.object({ index: z.number().int().min(0).max(2), name: z.string().trim().min(1).max(24) }), saveKeys);
  change('/skills/learn', z.object({ skillId, manual: z.boolean().optional(), from: z.number().int().min(0).max(99) }), learn);
  const castRank = z.number().int().positive();
  change('/skills/rank', z.object({ skillId, level: castRank }), setCastRank);
  change('/skills/slots', z.object({
    slots: z.array(skillId.nullable()).max(SKILL_SLOTS, `There are ${SKILL_SLOTS} slots.`),
    castRanks: z.record(z.string(), castRank).optional(),
  }), setSlots);
  change('/skills/suggest', z.object({ path: z.string().max(40) }), suggest);
  change('/skills/reset', z.object({ price: z.number().int().min(0) }), reset);

  r.post('/fights', body(z.object({ quick: z.boolean().optional(), stair: z.string().regex(/^[a-f0-9]{24}$/).optional(), floorId: z.number().int().min(1).max(TOP_FLOOR), difficultyId: z.enum(DIFFICULTY_IDS) })), async (req, res) => {
    res.status(201).json({ fight: { id: await live.startSolo(req.characterId, req.input) } });
  });
  r.get('/fights/:id', idParam, async (req, res) => res.json(await getFight(req.characterId, req.params.id)));
  return r;
}
