import crypto from 'node:crypto';
import { CHARACTER_LIMIT, CLASSES, Rng, STARTING, TOWNSFOLK, expToNext, heroStats, newSkills, newSlots, placeOfSkill, pointsLeft, powerOf, roleOf, rollItem } from '@ascension/shared';
import { GameError } from '../lib/errors.js';
import { withTransaction } from '../lib/tx.js';
import { Account, Character, Fight, Item, Sale, WalletLink } from '../models/index.js';

export const secureRng = () => new Rng(crypto.randomBytes(4).readUInt32LE());

/** The gear a hero starts with stays theirs, also on items from before that was written down. */
const tradeStatusOf = (i) => (i.source?.kind === 'starter' ? 'bound' : (i.tradeStatus ?? 'tradable'));

export const itemView = (i) => ({
  id: String(i._id), templateId: i.templateId, slot: i.slot, rarity: i.rarity, level: i.level,
  stats: i.stats, subs: i.subs.map(({ stat, value }) => ({ stat, value })), power: i.power, enhance: i.enhance, flaw: i.flaw,
  equipped: i.equipped, needs: i.needs, tradeStatus: tradeStatusOf(i), createdAt: i.ownedAt ?? i.createdAt,
});

function skillView(s = {}) {
  return {
    fights: s.fights ?? 0,
    reactionMs: s.samples ? Math.round(s.reactionSum / s.samples) : null,
    bestReactionMs: s.bestReactionMs ?? null,
    perfectDodges: s.perfectDodges ?? 0,
    parries: s.parries ?? 0,
  };
}

/**
 * What decides a hero's skills, as shared/build.js wants it. A hero from before skills had levels starts like a new one, with
 * every point unspent. A skill the game no longer has is left out, which gives its points back.
 */
export function buildOf({ classId, level, progress, skills, slots }) {
  const known = Object.entries(skills ?? newSkills(classId)).filter(([id]) => placeOfSkill(id)?.classId === classId);
  return { classId, level, progress: progress ?? {}, skills: Object.fromEntries(known), slots: (slots ?? newSlots(classId)).filter((id) => id === null || placeOfSkill(id)?.classId === classId) };
}

export async function characterView(character) {
  const build = buildOf(character);
  const [items, unseenSales] = await Promise.all([
    Item.find({ characterId: character._id }).sort({ createdAt: -1, _id: -1 }).lean(),
    Sale.countDocuments({ sellerId: character._id, seen: false }),
  ]);
  const stats = heroStats({ ...build, items: items.filter((i) => i.equipped) });
  const next = expToNext(character.level);
  return {
    id: String(character._id), name: character.name, classId: character.classId,
    level: character.level, exp: character.exp, expToNext: Number.isFinite(next) ? next : null,
    gold: character.gold,
    materials: { ember: character.materials.ember, resin: character.materials.resin, core: character.materials.core },
    potions: { health: character.potions.health, mana: character.potions.mana },
    progress: character.progress, runs: character.runs, wins: character.wins, skill: skillView(character.skill),
    skills: build.skills, slots: build.slots, points: pointsLeft(build), role: roleOf(build.classId, build.skills),
    stats, power: powerOf(stats), items: items.map(itemView), unseenSales,
  };
}

/** Everything the client needs after sign-in or a change. */
export async function meView(account) {
  const [characters, wallets] = await Promise.all([
    Character.find({ accountId: account._id }).sort({ createdAt: 1 }).lean(),
    WalletLink.find({ accountId: account._id }).sort({ createdAt: 1 }).lean(),
  ]);
  const current = characters.find((c) => String(c._id) === String(account.characterId)) ?? null;
  const fight = current?.fightId && (await Fight.findById(current.fightId).select('floorId').lean());
  return {
    email: account.email ?? null,
    hasPassword: !!account.passwordHash,
    wallets: wallets.map(({ kind, address, name }) => ({ kind, address, name })),
    characters: characters.map((c) => ({ id: String(c._id), name: c.name, classId: c.classId, level: c.level, progress: c.progress })),
    character: current && (await characterView(current)),
    fight: fight ? { id: String(fight._id), floorId: fight.floorId } : null,
  };
}

/** Two names with the same key are the same name, however they are written: "ADA" is Ada, in wide letters too. */
const keyOf = (name) => name.normalize('NFKC').toLowerCase();
const FOLK = new Set(TOWNSFOLK.map((f) => keyOf(f.name)));

export async function createCharacter(account, { name, classId }) {
  const nameKey = keyOf(name);
  if (FOLK.has(nameKey)) throw new GameError(409, 'name_taken', 'Someone in town already has that name.');
  const rng = secureRng();
  const starter = [`en.${CLASSES[classId].weapon}`, 'en.armor'].map((templateId) => rollItem(rng, { templateId, rarity: 'common', level: 1 }));
  try {
    await withTransaction(async (session) => {
      // Writing to the account serializes two simultaneous creations, so the limit holds.
      const locked = await Account.findOneAndUpdate({ _id: account._id }, { $set: { updatedAt: new Date() } }, { session });
      if ((await Character.countDocuments({ accountId: locked._id }).session(session)) >= CHARACTER_LIMIT) {
        throw new GameError(409, 'character_limit', `An account can have ${CHARACTER_LIMIT} heroes.`);
      }
      const [c] = await Character.create([{ accountId: account._id, name, nameKey, classId, skills: newSkills(classId), slots: newSlots(classId), ...structuredClone(STARTING) }], { session });
      await Item.insertMany(starter.map((i) => ({ ...i, characterId: c._id, equipped: true, tradeStatus: 'bound', source: { kind: 'starter' } })), { session });
      await Account.updateOne({ _id: account._id }, { characterId: c._id }, { session });
    });
  } catch (err) {
    if (err?.code === 11000) throw new GameError(409, 'name_taken', 'Another Ascender already has that name.');
    throw err;
  }
}

export async function selectCharacter(account, id) {
  if (!(await Character.exists({ _id: id, accountId: account._id }))) throw new GameError(404, 'no_character', 'That hero does not exist.');
  await Account.updateOne({ _id: account._id }, { characterId: id });
}
