import crypto from 'node:crypto';
import { cardValues, grantedByUsher, canEquip, levelToWear, arrowStock, IMBUEMENTS, ITEM_KEYS, CHARACTER_LIMIT, CLASSES, SKILLS, SUPERIOR, cleanKeys, cleanCastRanks, gainJobExp, jobExpToNext, oldJobExp, oldJobLevel, skillPoints, startingAttrs, statPointsLeft, Rng, STARTING, TOWNSFOLK, expToNext, heroStats, offenseOf, newSkills, newSlots, placeOfSkill, pointsLeft, powerOf, roleOf, makeItem } from '@ascension/shared';
import { GameError } from '../lib/errors.js';
import { withTransaction } from '../lib/tx.js';
import { Account, Character, Fight, Item, Listing, Sale, WalletLink } from '../models/index.js';

export const secureRng = () => new Rng(crypto.randomBytes(4).readUInt32LE());

/** The gear a hero starts with stays theirs, also on items from before that was written down. */
const tradeStatusOf = (i) => (i.source?.kind === 'starter' ? 'bound' : (i.tradeStatus ?? 'tradable'));

export const itemView = (i) => ({
  id: String(i._id), templateId: i.templateId, slot: i.slot, rarity: i.rarity, level: i.level,
  stats: i.stats, splitAttack: i.splitAttack, subs: i.subs.map(({ stat, value }) => ({ stat, value })), power: i.power, enhance: i.enhance, flaw: i.flaw,
  ...(i.imprint && { imprint: i.imprint }),
  cards: i.cards ?? [], extraSockets: i.extraSockets ?? 0, equipped: i.equipped, needs: i.needs, tradeStatus: tradeStatusOf(i), createdAt: i.ownedAt ?? i.createdAt,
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

/** An old first-job save may have banked EXP at level 30. Apply it before
 * showing the roster, spending points or granting the next fight's rewards. */
function jobProgressOf(c) {
  const job = SUPERIOR[c.job]?.classId === c.classId ? c.job : null;
  const jobLevel = c.jobLevel ?? oldJobLevel(c.level);
  const jobExp = c.jobExp ?? oldJobExp(c.level);
  return { job, ...gainJobExp({ jobLevel, jobExp, job }, 0) };
}

export function battleItems(c, session = null) {
  const reserve = (c.itemKeys ?? []).flatMap(k => k?.ids ?? []);
  const filter = reserve.length ? { $or: [{ equipped: true }, { _id: { $in: reserve } }] } : { equipped: true };
  return Item.find({ characterId: c._id, ...filter }).session(session).lean();
}

function setPieces(c, key, owned) {
  const pieces = key.ids.map(id => owned.get(id));
  const available = pieces.every(i => i && i.tradeStatus !== 'listed' &&
    canEquip(CLASSES[c.classId].weapon, i) && levelToWear(i) <= c.level);
  return available && new Set(pieces.map(i => i.slot)).size === pieces.length ? pieces : null;
}

// Reserve a slot for a weapon in any valid set. Combat checks the active gear again on each cast.
function hasUsher(c, items) {
  if (!items.some(i => i.cards?.includes('usher'))) return false;
  if (cardValues(items.filter(i => i.equipped)).usher) return true;
  const owned = new Map(items.map(i => [String(i._id), i]));
  return ITEM_KEYS.some((_, index) => {
    const key = c.itemKeys?.[index];
    return key?.ids?.length && cardValues(setPieces(c, key, owned) ?? []).usher;
  });
}

/**
 * What decides a hero's skills, as shared/build.js wants it. A hero from before skills had levels starts like a new one, with
 * every point unspent. A skill the game no longer has is left out, which gives its points back.
 */
export function buildOf(c, items = []) {
  const { classId, level, progress = {}, skills, slots } = c;
  const { job, jobLevel, jobExp } = jobProgressOf(c);
  const known = Object.entries(skills ?? newSkills(classId)).filter(([id]) => {
    const at = placeOfSkill(id);
    if (at?.lent) return placeOfSkill(SKILLS[id].lent).classId !== classId;
    return at?.classId === classId && (!at.job || at.job === job);
  });
  const learned = Object.fromEntries(known);
  if (job) learned[SUPERIOR[job].craft] ??= 1;
  const grantedSkill = grantedByUsher(learned, hasUsher(c, items));
  return {
    classId, level, progress, jobLevel, jobExp, job,
    attrs: { ...startingAttrs(), ...c.attrs },
    // Keep earned points while the new job budget catches up. Record this before advancing base level.
    legacyPoints: c.legacyPoints ?? (c.jobLevel == null ? skillPoints({ level, progress }) : 0),
    ...(grantedSkill && { grantedSkill }),
    skills: learned, castRanks: cleanCastRanks(learned, c.castRanks), slots: cleanKeys(classId, learned, slots ?? newSlots(classId), grantedSkill),
    freeStats: !!c.freeStats, freeSkills: !!c.freeSkills,
    keySets: (c.keySets ?? []).map((set) => {
      if (!set) return set;
      const keys = cleanKeys(classId, learned, set.slots, grantedSkill);
      return { ...set, slots: keys, ...(set.castRanks && { castRanks: cleanCastRanks(learned, set.castRanks, keys) }) };
    }),
  };
}

/** Resolve references against this hero's inventory. A missing piece invalidates the entire set. */
export function battleBuild(c, build, items, snapshot = () => ({})) {
  const worn = items.filter(i => i.equipped);
  const stats = heroStats({ ...build, items: worn });
  const power = powerOf(stats);
  let loadoutPower = power;
  let offense = offenseOf(stats);
  const owned = new Map(items.map(i => [String(i._id), i]));
  const itemKeys = ITEM_KEYS.map((_, index) => {
    const key = c.itemKeys?.[index];
    if (IMBUEMENTS.includes(key) && c.classId === 'archer') return key;
    if (!key?.ids?.length) return null;
    const pieces = setPieces(c, key, owned);
    if (!pieces) return { ...key, missing: true };
    const alternate = heroStats({ ...build, items: pieces });
    loadoutPower = Math.max(loadoutPower, powerOf(alternate));
    offense = Math.max(offense, offenseOf(alternate));
    return { ...key, ...snapshot(pieces, alternate) };
  });
  return { stats, power, loadoutPower, offense, itemKeys };
}

export async function characterView(character) {
  const [items, unseenSales] = await Promise.all([
    Item.find({ characterId: character._id }).sort({ createdAt: -1, _id: -1 }).lean(),
    Sale.countDocuments({ sellerId: character._id, seen: false }),
  ]);
  const build = buildOf(character, items);
  const next = expToNext(character.level);
  const arrows = arrowStock(character.arrows);
  return {
    id: String(character._id), name: character.name, classId: character.classId, gender: character.gender,
    level: character.level, exp: character.exp, expToNext: Number.isFinite(next) ? next : null,
    gold: character.gold,
    materials: { ember: character.materials.ember, resin: character.materials.resin, core: character.materials.core },
    cards: character.cards ?? {}, cardAlbum: character.cardAlbum ?? [],
    ...battleBuild(character, build, items),
    ...(character.classId === 'archer' && { arrows, quiver: arrows[character.quiver] ? character.quiver : null }),
    potions: { health: character.potions.health, mana: character.potions.mana },
    progress: character.progress, runs: character.runs, wins: character.wins, skill: skillView(character.skill),
    ...build, points: pointsLeft(build), role: roleOf(build.classId, build.skills, build.job),
    statPoints: statPointsLeft(build), jobExpToNext: Number.isFinite(jobExpToNext(build.jobLevel)) ? jobExpToNext(build.jobLevel) : null,
    items: items.map(itemView), unseenSales,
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
    characters: characters.map((c) => ({ id: String(c._id), name: c.name, classId: c.classId, gender: c.gender, level: c.level, job: c.job ?? null, jobLevel: jobProgressOf(c).jobLevel, progress: c.progress })),
    character: current && (await characterView(current)),
    fight: fight ? { id: String(fight._id), floorId: fight.floorId } : null,
  };
}

/** Two names with the same key are the same name, however they are written: "ADA" is Ada, in wide letters too. */
const keyOf = (name) => name.normalize('NFKC').toLowerCase();
const FOLK = new Set(TOWNSFOLK.map((f) => keyOf(f.name)));

/** Serialize roster changes so selection cannot point to a hero deleted by another tab. */
const lockRoster = (account, session) => Account.findOneAndUpdate(
  { _id: account._id }, { $set: { updatedAt: new Date() } }, { session },
);

export async function createCharacter(account, { name, classId, gender }) {
  const nameKey = keyOf(name);
  if (FOLK.has(nameKey)) throw new GameError(409, 'name_taken', 'Someone in town already has that name.');
  const starter = [`en.${CLASSES[classId].weapon}`, 'en.armor'].map((templateId) => makeItem({ templateId, rarity: 'common', level: 1 }));
  try {
    await withTransaction(async (session) => {
      const locked = await lockRoster(account, session);
      if ((await Character.countDocuments({ accountId: locked._id }).session(session)) >= CHARACTER_LIMIT) {
        throw new GameError(409, 'character_limit', `An account can have ${CHARACTER_LIMIT} heroes.`);
      }
      const [c] = await Character.create([{ accountId: account._id, name, nameKey, classId, gender, skills: newSkills(classId), slots: newSlots(classId), ...structuredClone(STARTING) }], { session });
      await Item.insertMany(starter.map((i) => ({ ...i, characterId: c._id, equipped: true, tradeStatus: 'bound', source: { kind: 'starter' } })), { session });
      await Account.updateOne({ _id: account._id }, { characterId: c._id }, { session });
    });
  } catch (err) {
    if (err?.code === 11000) throw new GameError(409, 'name_taken', 'Another Ascender already has that name.');
    throw err;
  }
}

export async function selectCharacter(account, id) {
  await withTransaction(async (session) => {
    const locked = await lockRoster(account, session);
    if (!(await Character.exists({ _id: id, accountId: locked._id }).session(session))) throw new GameError(404, 'no_character', 'That hero does not exist.');
    await Account.updateOne({ _id: locked._id }, { characterId: id }, { session });
  });
}

/** Only current possessions belong to this hero. Keep settled trades and shared fight history. */
export function deleteCharacter(account, id, name) {
  return withTransaction(async (session) => {
    const locked = await lockRoster(account, session);
    const owner = { accountId: locked._id };
    const hero = await Character.findOne({ ...owner, _id: id }).select('name fightId').session(session).lean();
    if (!hero) throw new GameError(404, 'no_character', 'That hero does not exist.');
    if (hero.name !== name) throw new GameError(400, 'wrong_name', 'Enter the exact name of the hero to delete.');
    if (hero.fightId) throw new GameError(409, 'in_fight', 'Finish this hero’s fight before deleting them.');
    if (await Listing.exists({ $or: [
      { sellerId: id, status: { $in: ['open', 'held'] } },
      { 'hold.buyerId': id, status: 'held' },
    ] }).session(session)) {
      throw new GameError(409, 'listed', 'Remove this hero’s listings and finish any pending market trades first.');
    }

    // Competing gear, trade and fight transactions also write this hero, forcing a retry on conflict.
    await Character.deleteOne({ ...owner, _id: id }, { session });
    await Item.deleteMany({ characterId: id }, { session });
    const switched = String(locked.characterId) === id;
    if (switched) {
      const next = await Character.findOne(owner).sort({ createdAt: 1, _id: 1 }).select('_id').session(session).lean();
      await Account.updateOne({ _id: locked._id }, { characterId: next?._id ?? null }, { session });
    }
    return switched;
  });
}
