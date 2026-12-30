import crypto from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';
import mongoose from 'mongoose';
import {
  arrowStock, dayOf, DIFFICULTY_IDS, INVENTORY_LIMIT, PARTY_LIMIT, POTIONS_PER_RUN, classSkills, gainExp, gainJobExp, jobMilestones, jobReward, jobSkills, statPoints, isUnlocked, learnBlock, levelsShort, lookOf, roleOf, skillPoints,
} from '@ascension/shared';
import { checkEntry, othersTooLow } from '../lib/entry.js';
import { GameError } from '../lib/errors.js';
import { log } from '../lib/logger.js';
import { withTransaction } from '../lib/tx.js';
import { Character, Fight, Item, RewardGrant } from '../models/index.js';
import { addCard } from './cards.js';
import { buildOf, itemView, battleBuild } from './characters.js';
import { bagCount, lockCharacter } from './inventory.js';

const seed = () => crypto.randomBytes(4).readUInt32LE();
const POTION_KINDS = ['health', 'mana'];

function battleItems(c, session = null) {
  const reserve = (c.itemKeys ?? []).flatMap(k => k?.ids ?? []);
  const filter = reserve.length ? { $or: [{ equipped: true }, { _id: { $in: reserve } }] } : { equipped: true };
  return Item.find({ characterId: c._id, ...filter }).session(session).lean();
}

// The same server-built loadout for dungeons and the arena. Only dungeons
// reserve consumables or write a result to the character's progression.
function fighter(c, inventory) {
  const build = buildOf(c);
  const { slots, job, jobLevel } = build;
  const skills = { ...build.skills, ...build.castRanks };
  const snapshot = (pieces, stats) => ({
    stats, look: { ...lookOf(pieces), job },
    gear: pieces.map(({ templateId, rarity, power, level, enhance, imprint, cards = [], extraSockets = 0 }) =>
      ({ templateId, rarity, power, level, enhance, imprint, cards, extraSockets })),
  });
  const { stats, itemKeys, loadoutPower, offense } = battleBuild(c, build, inventory, snapshot);
  return { job, jobLevel, ...snapshot(inventory.filter(i => i.equipped), stats), loadoutPower, offense, itemKeys, skills, slots };
}

export async function arenaHero(characterId) {
  const c = await Character.findById(characterId).lean();
  if (!c) throw new GameError(404, 'no_character', 'That hero does not exist.');
  if (c.fightId) throw new GameError(409, 'in_fight', 'Finish your dungeon run first.');
  const potions = Object.fromEntries(POTION_KINDS.map(k => [k, Math.min(POTIONS_PER_RUN, c.potions[k] ?? 0)]));
  return { characterId: String(c._id), name: c.name, classId: c.classId, level: c.level,
    ...fighter(c, await battleItems(c)), arrows: arrowStock(c.arrows), quiver: c.quiver, potions };
}

/** A hero as other party members see them, plus `progress` for what they may enter. */
export async function heroSummary(characterId) {
  const c = await Character.findById(characterId).lean();
  if (!c) throw new GameError(404, 'no_character', 'That hero does not exist.');
  const build = buildOf(c);
  const [items, held] = await Promise.all([battleItems(c), bagCount(characterId, null)]);
  const { power, loadoutPower, offense } = battleBuild(c, build, items);
  return {
    characterId: String(c._id), name: c.name, classId: c.classId, level: c.level, role: roleOf(c.classId, build.skills, build.job), job: build.job, jobLevel: build.jobLevel,
    power, loadoutPower, offense, look: { ...lookOf(items.filter(i => i.equipped)), job: build.job }, progress: build.progress,
    bagFull: held >= INVENTORY_LIMIT,
  };
}

/**
 * Claim every hero, set their potions aside and record the fight, all or nothing.
 * `leaderId` is the hero who asks, and whose progress must allow the floor. The level it needs, everyone must have.
 */
export async function startFight({ characterIds, leaderId, floorId, difficultyId, stair, quick = false }) {
  if (characterIds.length > PARTY_LIMIT) throw new GameError(409, 'party_full', 'That party is full.');
  const _id = new mongoose.Types.ObjectId();
  return withTransaction(async (session) => {
    const day = dayOf(Date.now());
    const from = stair ? 'stair' : 'entrance';
    if (stair) {
      const lost = await Fight.findOne({
        _id: stair, status: 'lost', floorId, difficultyId, endedAt: { $gte: new Date(Date.now() - 30 * 60000) },
      }).session(session).lean();
      const sameTeam = lost && lost.members.length === characterIds.length &&
        lost.members.every((m) => m.result?.reachedBoss && characterIds.some((id) => String(id) === String(m.characterId)));
      if (!sameTeam || await Fight.exists({ floorId, difficultyId, status: 'won', 'members.characterId': { $in: characterIds }, endedAt: { $gte: lost.endedAt } }).session(session)) {
        throw new GameError(409, 'stair_closed', 'That stair has closed. Walk the floor again with your party.');
      }
    }
    const heroes = [];
    const members = [];
    const low = [];
    for (const id of characterIds) {
      const c = await Character.findOneAndUpdate({ _id: id, fightId: null }, { $set: { fightId: _id } }, { session, returnDocument: 'after' });
      if (!c) {
        const other = await Character.findById(id).session(session).select('name fightId').lean();
        if (!other) throw new GameError(404, 'no_character', 'That hero does not exist.');
        throw new GameError(409, 'in_fight', characterIds.length > 1 ? `${other.name} is already in a fight.` : 'You are already in a fight.', { characterId: String(id), fightId: String(other.fightId) });
      }
      if (String(id) === String(leaderId)) checkEntry({ level: c.level, progress: c.progress ?? {} }, floorId, difficultyId);
      else if (levelsShort(c.level, floorId, difficultyId)) low.push(c);
      // What a fight drops always goes into the bag, past its limit too. So nobody goes into one without any room.
      if ((await bagCount(id, session)) >= INVENTORY_LIMIT) {
        throw new GameError(409, 'bag_full', String(id) === String(leaderId) ? 'Your bag is full. Make room before the next fight.' : `The bag of ${c.name} is full. They have to make room before the fight can start.`, { characterId: String(id) });
      }
      const potions = Object.fromEntries(POTION_KINDS.map((k) => [k, Math.min(POTIONS_PER_RUN, c.potions[k])]));
      for (const k of POTION_KINDS) c.potions[k] -= potions[k];
      const arrows = arrowStock(c.arrows);
      if (Object.keys(arrows).length) c.arrows = {};
      await c.save({ session });
      const inventory = await battleItems(c, session);
      const base = { characterId: String(id), name: c.name, classId: c.classId, level: c.level };
      heroes.push({ ...base, floorCleared: (c.progress?.[floorId] ?? 0) > 0,
        ...fighter(c, inventory), arrows, quiver: c.quiver, potions });
      members.push({ ...base, potions, arrows, seed: seed() });
    }
    if (low.length) throw othersTooLow(low, floorId, difficultyId);
    if (quick && !stair && heroes.some(h => !h.floorCleared)) {
      throw new GameError(409, 'first_visit', 'Everyone must clear this floor before taking the farming route.');
    }
    const explore = !stair && floorId < 100 && !quick;
    const [fight] = await Fight.create([{ _id, floorId, difficultyId, day, from, seed: seed(), members }], { session });
    return { id: String(_id), floorId, difficultyId, day, from, seed: fight.seed, heroes, explore };
  });
}

const emptyResult = (fight, extra) => ({
  won: false, floorId: fight.floorId, difficultyId: fight.difficultyId, exp: 0, gold: 0, materials: {}, items: [], cards: [], ...extra,
});

/**
 * Close one hero's part in a fight: rewards, returned potions, records. Runs in one transaction and changes nothing
 * if the hero was settled before, so it is safe to call again after any failure.
 *
 * `outcome` is { won, progress, duration, hero, team? }; null means the fight never counted: potions come back and
 * nothing else changes. `roll` is rollRewards from the engine; it is only needed with an outcome.
 */
export async function settleHero(fightId, characterId, outcome, { roll } = {}) {
  return withTransaction(async (session) => {
    const fight = await Fight.findById(fightId).session(session).lean();
    const member = fight?.members.find((m) => String(m.characterId) === String(characterId));
    if (!member) throw new GameError(404, 'no_fight', 'That fight does not exist.');
    if (member.result) return member.result;
    const c = await lockCharacter(characterId, session);

    let result;
    if (!outcome) result = emptyResult(fight, { aborted: true });
    else result = await payHero({ fight, member, c, outcome, roll, session });

    // Aborted fights return all bundles. Normal settlement bills only released arrows.
    if (member.arrows) {
      const remaining = arrowStock(member.arrows);
      const spent = arrowStock(outcome?.hero.arrowsUsed);
      for (const id of Object.keys(remaining)) remaining[id] -= spent[id] ?? 0;
      c.arrows = arrowStock(remaining);
      if (outcome && 'quiver' in outcome.hero) c.quiver = outcome.hero.quiver;
      if (!c.arrows[c.quiver]) c.quiver = null;
    }
    const used = outcome?.hero.potionsUsed ?? {};
    for (const k of POTION_KINDS) c.potions[k] += member.potions[k] - Math.min(member.potions[k], Math.max(0, Math.floor(used[k] ?? 0)));
    if (String(c.fightId) === String(fightId)) c.fightId = null;
    await c.save({ session });
    await Fight.updateOne({ _id: fightId, 'members.characterId': characterId }, { $set: { 'members.$.result': result } }, { session });
    return result;
  });
}

/** How the others did, for the result screen. */
function teamView(fight, { characterId, performance, skill, tally, alive }) {
  const { name, classId } = fight.members.find((m) => String(m.characterId) === String(characterId));
  return { characterId: String(characterId), name, classId, performance, skill, tally, alive };
}

/** Below this share of taking part (see Fight.part) a hero only stood by. */
const STOOD_BY = 0.2;

/** Pay goes by taking part, or idle second accounts would earn for a strong hero. Finds are for everybody who did something. */
function earned(reward, part) {
  if (part >= 1) return reward;
  const share = (n) => Math.round(n * part);
  const bonus = reward.firstClearBonus;
  return {
    ...reward, exp: share(reward.exp), gold: share(reward.gold), items: part ? reward.items : [],
    materials: Object.fromEntries(Object.entries(reward.materials).map(([id, n]) => [id, share(n)]).filter(([, n]) => n > 0)),
    firstClearBonus: bonus && part ? { exp: share(bonus.exp), gold: share(bonus.gold) } : null,
  };
}

async function payHero({ fight, member, c, outcome, roll, session }) {
  const { floorId, difficultyId } = fight;
  const { won, hero } = outcome;
  const rank = DIFFICULTY_IDS.indexOf(difficultyId) + 1;
  // A party can take a hero above what they have unlocked. They keep the loot, but earn progress only in order.
  const eligible = isUnlocked(c.progress ?? {}, floorId, difficultyId);
  const part = (hero.part ?? 1) < STOOD_BY ? 0 : (hero.part ?? 1);
  const firstClear = won && eligible && part > 0 && (c.progress?.[floorId] ?? 0) < rank;
  const before = { level: c.level, exp: c.exp };
  const buildBefore = buildOf(c);
  const reward = earned(roll({
    hero: { classId: c.classId, level: c.level }, floorId, difficultyId, won,
    defeated: outcome.defeated, finds: hero.finds, share: hero.share, progress: outcome.progress, performance: hero.performance, firstClear, seed: member.seed,
  }), part);

  const cards = won && part ? reward.cards ?? [] : [];
  for (const id of cards) addCard(c, id);

  const jobPay = jobReward(reward.exp, floorId, won, hero.finds?.includes('crown') ? hero.share : 0);
  c.legacyPoints = buildBefore.legacyPoints;
  Object.assign(c, gainJobExp(buildBefore, jobPay.jobExp), gainExp(c, reward.exp));
  c.gold += reward.gold;
  for (const [k, n] of Object.entries(reward.materials)) c.materials[k] += n;
  c.runs += 1;
  if (won) c.wins += 1;
  if (firstClear) {
    c.progress = { ...c.progress, [floorId]: rank };
    c.markModified('progress');
  }
  recordSkill(c, hero.skill);
  const build = buildOf(c);
  const jobStatGains = {};
  if (build.jobLevel > buildBefore.jobLevel) {
    for (const { level, stat } of jobMilestones(c.classId, build.job)) {
      if (level > buildBefore.jobLevel && level <= build.jobLevel) jobStatGains[stat] = (jobStatGains[stat] ?? 0) + 1;
    }
  }

  const items = reward.items.length
    ? await Item.insertMany(reward.items.map((i) => ({ ...i, characterId: c._id, source: { kind: 'drop', floorId, difficultyId, fightId: fight._id } })), { session })
    : [];
  await RewardGrant.create([{
    fightId: fight._id, characterId: c._id, floorId, difficultyId, outcome: won ? 'won' : 'lost',
    exp: reward.exp, jobExp: jobPay.jobExp, gold: reward.gold, materials: reward.materials, cards, itemIds: items.map((i) => i._id), performance: hero.performance, firstClear,
  }], { session });

  return {
    won, finds: hero.finds ?? [], reachedBoss: !!hero.reachedBoss, from: fight.from,
    floorId,
    difficultyId,
    exp: reward.exp,
    ...jobPay, oldJobLevel: buildBefore.jobLevel, jobLevel: build.jobLevel, jobStatGains,
    newStatPoints: statPoints(c.level) - statPoints(before.level),
    gold: reward.gold,
    materials: reward.materials,
    items: items.map(itemView),
    cards,
    firstClear,
    firstClearBonus: reward.firstClearBonus ?? null,
    /** False when the floor was cleared in a party before this hero had unlocked it. */
    progressed: !won || eligible,
    reducedBy: reward.reducedBy ?? 0,
    part,
    performance: hero.performance,
    skill: hero.skill,
    tally: hero.tally,
    alive: hero.alive,
    progress: outcome.progress,
    duration: outcome.duration,
    before,
    after: { level: c.level, exp: c.exp },
    newPoints: skillPoints(build) - skillPoints(buildBefore),
    /** Skills this hero does not have yet, can learn now and could not before. */
    opened: [...classSkills(c.classId), ...jobSkills(build.job)].filter((id) => !build.skills[id] && !learnBlock(build, id) && learnBlock(buildBefore, id)),
    team: (outcome.team ?? []).map((t) => teamView(fight, t)),
  };
}

function recordSkill(c, skill) {
  if (!skill) return;
  const s = c.skill;
  s.fights += 1;
  s.perfectDodges += skill.perfectDodges ?? 0;
  s.parries += skill.parries ?? 0;
  if (skill.samples > 0 && Number.isFinite(skill.reactionMs)) {
    s.samples += skill.samples;
    s.reactionSum += skill.reactionMs * skill.samples;
  }
  if (Number.isFinite(skill.bestReactionMs)) s.bestReactionMs = Math.round(Math.min(s.bestReactionMs ?? Infinity, skill.bestReactionMs));
}

/** One hero's share of the engine's result. */
function outcomeFor(outcome, characterId) {
  const hero = outcome.heroes.find((h) => String(h.characterId) === String(characterId));
  if (!hero) return null;
  // Someone who walked out does not share the win.
  return { won: outcome.won && !hero.forfeited, defeated: outcome.defeated, progress: outcome.progress, duration: outcome.duration, hero, team: outcome.heroes };
}

/**
 * Pay everyone who has not been settled yet and close the fight. The outcome is saved first: if the server stops
 * half way, recoverFight() finishes the job. The first outcome saved is the one that counts.
 */
export async function settleFight(fightId, outcome, options) {
  await Fight.updateOne({ _id: fightId, status: 'active' }, { $set: { status: 'settling', outcome } });
  const saved = (await Fight.findById(fightId).select('outcome').lean()).outcome ?? outcome;
  return finish(fightId, saved, saved.won ? 'won' : 'lost', options);
}

/** End a fight that never counted: 'aborted' after an error, 'abandoned' after a restart. */
export const voidFight = (fightId, status) => finish(fightId, null, status);

async function finish(fightId, outcome, status, options) {
  const fight = await Fight.findById(fightId).select('members.characterId members.result').lean();
  const results = {};
  for (const m of fight.members) {
    const id = String(m.characterId);
    results[id] = m.result ?? (await settleHero(fightId, id, outcome && outcomeFor(outcome, id), options));
  }
  // A closed fight keeps the ending it has.
  await Fight.updateOne({ _id: fightId, status: { $in: ['active', 'settling'] } }, { $set: { status, outcome: null, endedAt: new Date() } });
  return results;
}

/** Try again after a passing database problem. Everything passed here is safe to repeat. */
export async function persistently(job, { tries = 7, delay = 250 } = {}) {
  for (let i = 1; ; i++) {
    try {
      return await job();
    } catch (err) {
      if (i >= tries || err instanceof GameError) throw err;
      log.warn(`saving a fight failed, attempt ${i}: ${err.message}`);
      await sleep(delay * 2 ** (i - 1));
    }
  }
}

/** Close a fight that is not running any more: pay it if it was over, otherwise end it without penalty. */
export async function recoverFight(id, options) {
  const f = await Fight.findById(id).select('status outcome').lean();
  if (f?.status === 'settling' && f.outcome) await settleFight(id, f.outcome, options);
  else if (f?.status === 'active') await voidFight(id, 'abandoned');
}

/**
 * Fights live in this process's memory, so at boot none of them can still be running.
 * Run before accepting traffic, on a single server process.
 */
export async function recoverFights(options) {
  const stuck = [];
  for (const f of await Fight.find({ status: { $in: ['active', 'settling'] } }).select('_id').lean()) {
    try {
      await recoverFight(f._id, options);
    } catch (err) {
      stuck.push(f._id);
      log.error(`could not recover fight ${f._id}: ${err.message}`);
    }
  }
  await Character.updateMany({ fightId: { $nin: [null, ...stuck] } }, { $set: { fightId: null } });
}

/** A finished or running fight, as its member may see it. */
export async function getFight(characterId, id) {
  const f = await Fight.findOne({ _id: id, 'members.characterId': characterId }).select('floorId difficultyId status members.characterId members.result').lean();
  if (!f) throw new GameError(404, 'no_fight', 'That fight does not exist.');
  const { result } = f.members.find((m) => String(m.characterId) === String(characterId));
  return { fight: { id: String(f._id), floorId: f.floorId, difficultyId: f.difficultyId, status: f.status, result } };
}
