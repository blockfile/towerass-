/**
 * Balance check with modelled players: how often does each kind of player clear a floor with the level, gear and
 * skills of a normal climb (career.mjs)? A hero is written class:path, for example cleric:mercy.
 *
 *   node scripts/balance.mjs [fights per cell] [floors, comma separated] [what] [beginner|average|skilled|prodigy] [--difficulty=hard] [--combos=well]
 *
 * --combos=well: players who know every combo and use it, and alone also choose their keys for it. Without it they play
 * as if there were none, and still make many by accident.
 *
 * what:
 *   all          every kind of player, alone and in the recommended party
 *   paths        every path of every class alone
 *   path:<class> both paths of one class alone
 *   <line-up>    a party such as warrior:bulwark,cleric:mercy,bard:hymns; several with a + between them
 *   upper        compare rotations with a tank and healer at recommended and full size
 *   roles        parties of five with and without a tank, a healer and a buffer
 */
import os from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { CLASS_IDS, PARTY_LIMIT, POTIONS_PER_RUN, Rng, SKILLS, TICK, powerOf, recommendedParty, recommendedPower } from '@ascension/shared';
import { Fight } from '../src/game/fight.js';
import { ALL_BUILDS, career, readBuild } from './career.mjs';
import { PLAYERS, Player } from './player.mjs';

// Use the same party cores and seeds at both sizes to isolate extra party scaling.
export const UPPER = [
  ['warrior:bulwark', 'cleric:mercy', 'mage:ruin', 'assassin:shadow', 'bard:hymns', 'archer:marksman', 'warrior:warpath', 'mage:rime'],
  ['warrior:bulwark', 'cleric:mercy', 'archer:marksman', 'bard:hymns', 'mage:rime', 'assassin:venom', 'archer:trapper', 'mage:ruin'],
  ['warrior:bulwark', 'cleric:mercy', 'assassin:venom', 'mage:rime', 'archer:trapper', 'bard:dirges', 'assassin:shadow', 'warrior:warpath'],
  ['warrior:bulwark', 'cleric:mercy', 'mage:ruin', 'bard:hymns', 'assassin:shadow', 'archer:marksman', 'mage:rime', 'archer:trapper'],
  ['warrior:bulwark', 'cleric:mercy', 'necromancer:revenants', 'assassin:shadow', 'bard:hymns', 'archer:marksman', 'mage:rime', 'warrior:warpath'],
  ['warrior:bulwark', 'cleric:mercy', 'mage:ruin', 'necromancer:hexes', 'archer:marksman', 'bard:hymns', 'assassin:shadow', 'warrior:warpath'],
];

const ROLES = [
  'assassin:shadow,mage:ruin,warrior:warpath,assassin:shadow,mage:ruin',
  'warrior:bulwark,cleric:mercy,bard:hymns,mage:ruin,assassin:shadow',
  'cleric:mercy,mage:ruin,warrior:warpath,assassin:shadow,mage:ruin',
  'bard:hymns,mage:ruin,warrior:warpath,assassin:shadow,mage:ruin',
  'warrior:bulwark,mage:ruin,warrior:warpath,assassin:shadow,mage:ruin',
  'cleric:dawn,mage:ruin,warrior:warpath,assassin:shadow,mage:ruin',
  'assassin:venom,mage:ruin,bard:dirges,assassin:shadow,mage:rime',
];

/** A hero as they would arrive at this floor after climbing the ones below. */
const climber = (build, floorId, seed) => ({ ...career(build, seed % 12)[floorId], potions: { health: POTIONS_PER_RUN, mana: POTIONS_PER_RUN } });

const tried = new Map();
/** The keys of someone who thinks in combos: the usual six, or with one attack among them changed if that proves better in a few fights. */
function comboSlots(build, floorId, player) {
  const key = `${build} ${floorId}`;
  if (tried.has(key)) return tried.get(key);
  const { skills, slots } = climber(build, floorId, 0);
  const worth = (keys) => {
    let sum = 0;
    for (let seed = 1; seed <= 2; seed++) {
      const { fight } = playFight({ floorId, classes: [build], player, combos: true, seed, keys, limit: 120 });
      const [h] = fight.heroes;
      sum += (h.tally.damage / h.stats.atk / fight.now) * (0.5 + fight.progress());
    }
    return sum;
  };
  const spare = Object.keys(skills).filter((id) => skills[id] && (SKILLS[id].cd || SKILLS[id].attackPaced) && !slots.includes(id));
  // Short fights do not show what help is worth, so it keeps its key.
  const attacks = slots.filter((id) => !SKILLS[id].aid.length && SKILLS[id].kind !== 'song');
  const all = [slots, ...attacks.flatMap((out) => spare.map((id) => slots.map((k) => (k === out ? id : k))))].map((keys) => ({ keys, worth: worth(keys) }));
  const best = all.reduce((a, b) => (b.worth > a.worth ? b : a));
  const keys = best.worth > all[0].worth * 1.03 ? best.keys : slots;
  tried.set(key, keys);
  return keys;
}

/** `classes` lists heroes as class or class:path. */
export function playFight({ keys, onCast, floorId, difficultyId = 'normal', classes, player, combos = false, seed, limit = 1500 }) {
  const rng = new Rng(seed ^ 0x5bd1e995);
  const heroes = classes.map((c, i) => ({ characterId: `h${i}`, name: `H${i}`, look: {}, ...climber(c, floorId, seed + i * 77) }));
  if (combos && heroes.length === 1) heroes[0].slots = keys ?? comboSlots(classes[0], floorId, player);
  const fight = new Fight({ floorId, difficultyId, heroes, seed });
  const players = heroes.map((h) => new Player(fight, h.characterId, { ...PLAYERS[player], combos }, rng));
  let tick = 0;
  const met = {};
  while (!fight.result && tick * TICK < limit) {
    for (const e of fight.step(++tick * TICK)) {
      if (e.k === 'combo') met[e.c] = (met[e.c] ?? 0) + 1;
      if (e.k === 'cast') onCast?.(e, fight);
    }
    for (const p of players) p.act(TICK);
  }
  const bossTime = fight.result?.won ? Math.max(0, fight.now - fight.boss.inertUntil) : null;
  return { fight, result: fight.result, bossTime, power: heroes.reduce((sum, h) => sum + powerOf(h.stats), 0) / heroes.length, ticks: tick, combos: met };
}

/** A changing party for the general table: each class in turn, now one path, now the other. */
const mixed = (n, i) => Array.from({ length: n }, (_, k) => ALL_BUILDS[((i + k) % CLASS_IDS.length) * 2 + ((i + k) >> 1) % 2]);

if (!isMainThread) {
  parentPort.on('message', (job) => {
    const out = { job, won: 0, time: 0, bossTime: 0, progress: 0, hits: 0, down: 0, react: [], power: 0, dps: 0, heal: 0, combos: 0 };
    for (let i = 0; i < workerData.runs; i++) {
      const classes = job.upper ? UPPER[i % UPPER.length].slice(0, job.size) : job.team ?? mixed(job.size, i);
      const { fight, result, power, combos, bossTime } = playFight({ combos: workerData.combos, floorId: job.floor, classes, player: job.player, seed: 1000 + i * 131 + job.floor, difficultyId: workerData.difficultyId });
      const heroes = fight.heroes.map((h) => fight.heroResult(h));
      const each = (f) => heroes.reduce((s, h, k) => s + f(h, fight.heroes[k]), 0) / heroes.length;
      out.won += result?.won ? 1 : 0;
      out.time += fight.now;
      out.bossTime += bossTime ?? 0;
      out.progress += result?.progress ?? fight.progress();
      out.hits += each((h) => h.skill.hits);
      out.down += each((h) => (h.alive ? 0 : 1));
      out.dps += each((h, k) => h.tally.damage / k.stats.atk) / fight.now;
      out.heal += each((h, k) => h.tally.healing / k.stats.hp);
      out.react.push(...heroes.map((h) => h.skill.reactionMs).filter(Boolean));
      out.power += power;
      out.combos += (Object.values(combos).reduce((a, b) => a + b, 0) / heroes.length / fight.now) * 60;
    }
    parentPort.postMessage(out);
  });
} else if (process.argv[1]?.endsWith('balance.mjs')) {
  const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  const difficultyId = process.argv.find((a) => a.startsWith('--difficulty='))?.split('=')[1] ?? 'normal';
  const combos = process.argv.includes('--combos=well');
  const runs = Number(args[0] ?? 24);
  const floors = (args[1] ?? '1,3,5,10,20,30,40,60,80,100').split(',').map(Number);
  const [, , what = 'all', who] = args;
  const jobs = floors.flatMap((floor) => {
    const player = who ?? (floor < 20 ? 'average' : 'skilled');
    const alone = (builds) => builds.map((b) => ({ floor, size: 1, player, team: [b] }));
    if (what === 'upper') return [recommendedParty(floor), PARTY_LIMIT].map((size) => ({ floor, size, player, upper: true }));
    if (what === 'paths') return alone(ALL_BUILDS);
    if (what.startsWith('path:')) return alone(ALL_BUILDS.filter((b) => b.startsWith(`${what.slice(5)}:`)));
    if (what !== 'all') return (what === 'roles' ? ROLES : what.split('+')).map((line) => line.split(',').map((b) => Object.values(readBuild(b)).join(':'))).map((team) => ({ floor, size: team.length, player, team }));
    const n = recommendedParty(floor);
    const players = (list) => list.filter((p) => !who || p === who);
    return [
      ...players(['beginner', 'average', 'skilled', 'prodigy']).map((p) => ({ floor, size: 1, player: p })),
      ...(n > 1 ? players(['beginner', 'average', 'skilled']).map((p) => ({ floor, size: n, player: p })) : []),
    ];
  });
  const t = performance.now();
  const results = new Map();
  const queue = [...jobs].sort((a, b) => b.floor * b.size - a.floor * a.size);
  // Half of the computer stays free for whoever else is working on it.
  const workers = Math.min(jobs.length, Math.max(1, Math.floor(os.availableParallelism() / 2)));
  await Promise.all(Array.from({ length: workers }, () => new Promise((resolve, reject) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { runs, difficultyId, combos } });
    const next = () => {
      const job = queue.shift();
      if (job) w.postMessage(job);
      else w.terminate().then(resolve);
    };
    w.on('message', (r) => {
      results.set(JSON.stringify(r.job), r);
      next();
    });
    w.on('error', reject);
    next();
  })));
  console.log('floor size player    clear%  progress  time  boss(s)  hits  fallen  healed  reaction  avgPwr/need  dps(xatk)  combos/min  who');
  for (const job of jobs) {
    const r = results.get(JSON.stringify(job));
    const mean = (n) => n / runs;
    const ms = r.react.length ? Math.round(r.react.reduce((a, b) => a + b, 0) / r.react.length) : 0;
    console.log([
      String(job.floor).padStart(5), String(job.size).padStart(4), job.player.padEnd(9), String(Math.round(100 * mean(r.won))).padStart(6), mean(r.progress).toFixed(2).padStart(9), mean(r.time).toFixed(0).padStart(5),
      (r.won ? (r.bossTime / r.won).toFixed(0) : '-').padStart(8), mean(r.hits).toFixed(1).padStart(5), mean(r.down).toFixed(2).padStart(7), mean(r.heal).toFixed(2).padStart(7), String(ms).padStart(9), `${Math.round(mean(r.power))}/${recommendedPower(job.floor, difficultyId)}`.padStart(12), mean(r.dps).toFixed(2).padStart(9), mean(r.combos).toFixed(1).padStart(10), ` ${job.team?.join(' ') ?? 'changing'}`,
    ].join(' '));
  }
  console.log(`${jobs.length * runs} fights in ${((performance.now() - t) / 1000).toFixed(1)} s`);
}
