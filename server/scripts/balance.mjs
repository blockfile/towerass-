/**
 * Balance check with modelled players: how often does each kind of player, alone or in a party, clear a floor with
 * the level and gear of a normal climb (career.mjs)? Usage: node scripts/balance.mjs [fights per cell] [floors, comma separated] [classes [beginner|average|skilled|prodigy]]
 */
import os from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { CLASS_IDS, Rng, TICK, powerOf, recommendedParty, recommendedPower } from '@ascension/shared';
import { Fight } from '../src/game/fight.js';
import { career } from './career.mjs';
import { PLAYERS, Player } from './player.mjs';

/** A hero as they would arrive at this floor after climbing the ones below. */
const climber = (classId, floorId, seed) => ({ ...career(classId, seed % 12)[floorId], potions: { health: 3, mana: 3 } });

export function playFight({ floorId, difficultyId = 'normal', classes, player, seed, limit = 1500 }) {
  const rng = new Rng(seed ^ 0x5bd1e995);
  const heroes = classes.map((c, i) => ({ characterId: `h${i}`, name: `H${i}`, look: {}, ...climber(c, floorId, seed + i * 77) }));
  const fight = new Fight({ floorId, difficultyId, heroes, seed });
  const players = heroes.map((h) => new Player(fight, h.characterId, PLAYERS[player], rng));
  let tick = 0;
  while (!fight.result && tick * TICK < limit) {
    fight.step(++tick * TICK);
    for (const p of players) p.act(TICK);
  }
  return { fight, result: fight.result, power: powerOf(heroes[0].stats), ticks: tick };
}

const team = (n, i) => Array.from({ length: n }, (_, k) => CLASS_IDS[(i + k) % 4]);

if (!isMainThread) {
  parentPort.on('message', (job) => {
    const out = { job, won: 0, time: 0, progress: 0, hits: 0, react: [], power: 0, dps: 0 };
    for (let i = 0; i < workerData.runs; i++) {
      const { result, fight, power } = playFight({ floorId: job.floor, classes: job.classId ? [job.classId] : team(job.size, i), player: job.player, seed: 1000 * job.floor + 31 * i + job.size, difficultyId: job.difficulty });
      const heroes = result?.heroes ?? [];
      out.won += result?.won ? 1 : 0;
      out.time += fight.now;
      out.progress += result?.progress ?? fight.progress();
      out.hits += heroes.reduce((s, h) => s + h.skill.hits, 0) / job.size;
      out.dps += heroes.reduce((s, h, k) => s + h.tally.damage / fight.heroes[k].stats.atk, 0) / job.size / fight.now;
      out.react.push(...heroes.map((h) => h.skill.reactionMs).filter(Boolean));
      out.power += power;
    }
    parentPort.postMessage(out);
  });
} else if (process.argv[1]?.endsWith('balance.mjs')) {
  const runs = Number(process.argv[2] ?? 24);
  const floors = (process.argv[3] ?? '1,3,5,10,20,30,40,60,80,100').split(',').map(Number);
  const jobs = [];
  const byClass = process.argv[4] === 'classes';
  for (const floor of floors) {
    if (byClass) {
      for (const classId of CLASS_IDS) jobs.push({ floor, size: 1, player: process.argv[5] ?? (floor < 20 ? 'average' : 'skilled'), classId });
      continue;
    }
    for (const player of ['beginner', 'average', 'skilled', 'prodigy']) jobs.push({ floor, size: 1, player });
    const n = recommendedParty(floor);
    if (n > 1) for (const player of ['beginner', 'average', 'skilled']) jobs.push({ floor, size: n, player });
  }
  const t = performance.now();
  const results = new Map();
  const queue = [...jobs].sort((a, b) => b.floor - a.floor);
  await Promise.all(Array.from({ length: Math.max(2, os.availableParallelism() - 3) }, () => new Promise((resolve, reject) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { runs } });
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
  console.log('floor size player    class     clear%  progress  time  hits  reaction  power/need  dps(xatk)');
  for (const job of jobs) {
    const r = results.get(JSON.stringify(job));
    const ms = r.react.length ? Math.round(r.react.reduce((a, b) => a + b, 0) / r.react.length) : 0;
    console.log(String(job.floor).padStart(5), String(job.size).padStart(4), job.player.padEnd(9), (job.classId ?? '').padEnd(9), String(Math.round((100 * r.won) / runs)).padStart(6), (r.progress / runs).toFixed(2).padStart(9), (r.time / runs).toFixed(0).padStart(5), (r.hits / runs).toFixed(1).padStart(5), String(ms).padStart(9), `${Math.round(r.power / runs)}/${recommendedPower(job.floor)}`.padStart(12), (r.dps / runs).toFixed(2).padStart(9));
  }
  console.log(`${jobs.length * runs} fights in ${((performance.now() - t) / 1000).toFixed(1)} s`);
}
