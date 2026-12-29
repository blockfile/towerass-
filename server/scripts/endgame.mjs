/**
 * node server/scripts/endgame.mjs 93 7
 * Compare all class paths in the same 90-second window, then run real dungeons.
 * Fixed Legendary items use their own floor's drop level, with maximum enhancement.
 * The build planner spends 70 points, without first-clear bonuses.
 */
import {
  ITEM_TEMPLATES, JOB_MAX, MAX_ENHANCE, MAX_LEVEL, PATH_STATS, POTIONS_PER_RUN, Rng, SUPERIOR, TICK, TOP_FLOOR,
  difficultyOf, heroStats, rollItem, spendPoints, spendStats, statPoints,
} from '@ascension/shared';
import { Fight } from '../src/game/fight.js';
import { ALL_BUILDS, readBuild } from './career.mjs';
import { farm, summary } from './farming.mjs';
import { PLAYERS, Player } from './player.mjs';

const examples = {
  assassin: 'f95.armor un.artifact f98.boots f88.gloves f98.helmet f98.necklace f78.ring f97.daggers',
  mage: 'b.draughtsman f98.artifact f90.boots un2.gloves f100.helmet f100.necklace f62.ring f95.staff',
  necromancer: 'b.draughtsman f98.artifact f90.boots un2.gloves f100.helmet f100.necklace f62.ring f95.grimoire',
  archer: 'f95.armor un.artifact f98.boots f88.gloves f98.helmet f98.necklace f87.ring f95.bow',
  warrior: 'f97.armor un.artifact f90.boots f88.gloves b.penultimate f96.necklace f94.ring f97.sword',
  cleric: 'b.draughtsman f98.artifact f90.boots f92.gloves f100.helmet f100.necklace f96.ring f95.mace',
  bard: 'b.draughtsman f98.artifact f90.boots un2.gloves f100.helmet f100.necklace f98.ring f95.lute',
};

function build(key) {
  const { classId, path } = readBuild(key);
  const job = Object.values(SUPERIOR).find(j => j.path === path).id;
  const [first, second] = PATH_STATS[path];
  const attrs = spendStats(statPoints(MAX_LEVEL), [[first, 2], [second, 1]]);
  const hero = { classId, level: MAX_LEVEL, jobLevel: JOB_MAX, job, attrs };
  const kit = spendPoints(hero, path);
  const rng = new Rng(1);
  const gear = examples[classId].split(' ').map(templateId => {
    const level = ITEM_TEMPLATES[templateId].floor + difficultyOf('legendary').itemLevel;
    return { ...rollItem(rng, { templateId, rarity: 'legendary', level }), enhance: MAX_ENHANCE };
  });
  return { ...hero, ...kit, gear, stats: heroStats({ ...hero, ...kit, items: gear }) };
}

// Hold both sides alive only for the DPS comparison. Keep attacks, movement,
// resource use, incoming hits, crowd control and interrupts in the simulation.
function measure(hero, floorId, i) {
  const seed = 1000 + i * 131 + floorId;
  const heroes = [{ ...hero, characterId: 'H', name: 'H', potions: { mana: POTIONS_PER_RUN } }];
  const fight = new Fight({ floorId, difficultyId: 'normal', heroes, seed, day: 20600 + i, from: 'stair' });
  const player = new Player(fight, 'H', { ...PLAYERS.skilled, combos: true }, new Rng(seed ^ 0x5bd1e995));
  const h = fight.heroes[0];
  let damage = 0, opener = 0;
  for (let tick = 1; !fight.result && tick * TICK <= 110; tick++) {
    const events = fight.step(tick * TICK);
    const boss = fight.boss;
    if (!boss) continue;
    boss.maxHp = boss.hp = 1e10;
    h.hp = h.stats.hp;
    const elapsed = fight.now - boss.inertUntil;
    for (const e of events) {
      if (e.k !== 'dmg' || e.id !== boss.id || e.by !== h.id) continue;
      damage += e.n;
      if (elapsed <= 5) opener += e.n;
    }
    if (elapsed >= 90) return { first5: opener / 5, first90: damage / 90 };
    player.act(TICK);
  }
  throw Error('Incomplete measurement for ' + hero.job);
}

const floorId = Number(process.argv[2] ?? 93);
const runs = Number(process.argv[3] ?? 7);
if (!Number.isInteger(floorId) || floorId < 1 || floorId > TOP_FLOOR || !Number.isInteger(runs) || runs < 1) throw Error('Expected floor and run count');
const heroes = new Map(ALL_BUILDS.map(key => [key, build(key)]));
const repeat = fn => Array.from({ length: runs }, (_, i) => fn(i));
const median = values => {
  values.sort((a, b) => a - b);
  return Math.round((values[Math.floor((runs - 1) / 2)] + values[Math.floor(runs / 2)]) / 2);
};
for (const [key, hero] of heroes) {
  const samples = repeat(i => measure(hero, floorId, i));
  console.log(JSON.stringify({ floorId, key, runs, critDamage: hero.stats.critDmg,
    openingDps: median(samples.map(r => r.first5)), sustainedDps: median(samples.map(r => r.first90)) }));
}
for (const difficultyId of ['normal', 'legendary']) {
  for (const size of [5, 8]) {
    const samples = repeat(i => farm({ floorId, difficultyId, size, i, roster: heroes }));
    console.log(JSON.stringify(summary(samples)));
  }
}
