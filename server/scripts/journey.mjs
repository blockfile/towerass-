/**
 * Compare timed repeat climbs on the two routes. Both parties use the same
 * builds, choose the best boss imprint, sprint, and vote to skip the seal.
 * The expedition visits all camps, the miniboss and the cache before exiting.
 * node server/scripts/journey.mjs 1 6,55,81,91,99 normal,legendary 8 both
 * The last argument may also be "expedition" or "classic".
 */
import {
  DIFFICULTY_IDS, IMBUEMENTS, PARTY_LIMIT, POTIONS_PER_RUN, Rng, SPRINT, TICK,
  TOP_FLOOR, bossOf, compass, packRoute, propertyRate,
} from '@ascension/shared';
import { Fight } from '../src/game/fight.js';
import { UPPER } from './balance.mjs';
import { career } from './career.mjs';
import { PLAYERS, Player } from './player.mjs';

// Match the skilled, prepared farming benchmark and its seeds.
function party(floorId, size, i, seed) {
  const boss = bossOf(floorId);
  const imprint = IMBUEMENTS.reduce((best, id) => propertyRate(boss, id) > propertyRate(boss, best) ? id : best, null);
  return UPPER[i % UPPER.length].slice(0, size).map((build, j) => {
    const hero = career(build, (seed + j * 77) % 12)[TOP_FLOOR];
    const gear = hero.gear?.map(item => item.slot === 'weapon' ? { ...item, imprint } : item);
    return { ...hero, floorCleared: true, gear, name: 'H' + j, characterId: 'h' + j, look: {},
      potions: { health: POTIONS_PER_RUN, mana: POTIONS_PER_RUN } };
  });
}

function destination(f) {
  if (f.atlas) {
    const { camps, packs, slain, need, cache } = f.atlas;
    const road = slain < need ? packs.find(p => p.main && !p.done) : null;
    return camps.find(c => !c.done) ?? cache ?? road ?? f.lab.stair;
  }
  const signs = f.signs[f.picks.length] ?? [];
  const pick = ['crown', 'sword', 'heart'].find(s => signs.includes(s));
  return f.ahead()[pick ? signs.indexOf(pick) : 0];
}

function navigator(f) {
  const routes = new Map();
  return (p, target) => {
    const { h } = p;
    if (h.down || h.gone) return;
    const key = target.node ?? target;
    let route = routes.get(key);
    if (!route) {
      const cell = target.node == null ? target : { ax: target.x, az: target.z };
      route = target.lane == null ? compass(f.ground.cells, [cell]) : packRoute(f.lab.atlas, f.ground.cells, target.lane);
      routes.set(key, route);
    }
    const next = route(h.x, h.z);
    if (!next || next.left < .7) return;
    const dx = next.x - h.x, dz = next.z - h.z;
    const sprint = f.stage === 'way';
    const stride = h.speed * TICK * (sprint ? SPRINT * f.lab.pace : 1);
    const ratio = Math.min(1, stride / Math.hypot(dx, dz));
    const [x, z] = f.ground.step(h.x, h.z, dx * ratio, dz * ratio);
    f.input(p.characterId, { t: 'in', x, z, yaw: Math.atan2(dx, dz), at: f.now, sprint });
    p.x = undefined;
    p.dash = null;
  };
}

export function journey(floorId, difficultyId, size, i = 0, explore = true) {
  const seed = 1000 + i * 131 + floorId;
  const rng = new Rng(seed ^ 0x5bd1e995);
  const heroes = party(floorId, size, i, seed);
  const fight = new Fight({ floorId, difficultyId, heroes, seed, day: 20600 + i, explore });
  if (!!fight.atlas !== explore) throw Error('Unexpected route on floor ' + floorId);
  const players = heroes.map(h => new Player(fight, h.characterId, { ...PLAYERS.skilled, combos: true }, rng));
  const walk = navigator(fight);
  const time = { travel: 0, road: 0, patrol: 0, mini: 0, cache: 0, boss: 0 };
  let previous, rallied = false;
  for (let tick = 1; !fight.result && tick * TICK <= 3600; tick++) {
    fight.step(tick * TICK);
    const { stage, atlas } = fight;
    if (stage !== previous || (atlas?.spent && !rallied)) {
      for (const p of players) { p.x = undefined; p.dash = null; }
      previous = stage;
      rallied = !!atlas?.spent;
    }
    if (stage === 'way') {
      time.travel += TICK;
      if (fight.puzzle) {
        for (const h of fight.standing()) if (fight.puzzle) {
          fight.input(h.characterId, { t: 'puzzle', version: fight.puzzle.version, action: 'skip' });
        }
      } else if (!fight.shut) {
        const goal = destination(fight);
        for (const p of players) walk(p, goal);
      }
    } else if (stage === 'wave' || stage === 'boss') {
      const active = stage === 'wave' && atlas?.camps.find(c => c.active);
      const part = stage === 'boss' ? 'boss' : active?.chief ? 'mini' : active || !atlas ? 'patrol'
        : atlas.packs.some(p => p.active) ? 'road' : 'cache';
      time[part] += TICK;
      for (const p of players) {
        // Patrols need no gate. Stragglers keep following the road until
        // they reach the skirmish, including after a checkpoint rally.
        const foe = atlas && stage === 'wave' && fight.nearestFoe(p.h.x, p.h.z);
        if (foe?.home && Math.hypot(p.h.x - foe.home.x, p.h.z - foe.home.z) > foe.home.r + 1) walk(p, foe.home);
        else p.act(TICK);
      }
    }
  }
  const stats = Object.fromEntries(Object.entries(time).map(([k, v]) => [k, Math.round(v)]));
  return { floorId, difficultyId, size, i, route: explore ? 'expedition' : 'classic',
    outcome: fight.result ? (fight.result.won ? 'win' : 'wipe') : 'timeout',
    seconds: Math.round(fight.now), ...stats, rallied,
    cleared: fight.atlas?.camps.filter(c => c.done).length ?? fight.picks.length,
    ...(explore && { cacheVisited: !fight.atlas.cache, roadKills: fight.atlas.slain, roadGoal: fight.atlas.need }) };
}

if (process.argv[1]?.endsWith('journey.mjs')) {
  const [runs = '1', floors = '6,55,81,91,99', tiers = 'normal,legendary', seats = '8', route = 'both'] = process.argv.slice(2);
  const routes = { both: [false, true], classic: [false], expedition: [true] }[route];
  const ids = floors.split(',').map(Number), difficulties = tiers.split(','), size = Number(seats);
  if (!Number.isInteger(+runs) || +runs < 1 || !Number.isInteger(size) || size < 1 || size > PARTY_LIMIT ||
      ids.some(n => !Number.isInteger(n) || n < 1 || n >= TOP_FLOOR) || difficulties.some(d => !DIFFICULTY_IDS.includes(d)) || !routes) {
    throw Error('Expected runs, floors 1–99, difficulties, party size, then both, classic or expedition');
  }
  for (const floorId of ids) for (const difficulty of difficulties) for (let i = 0; i < +runs; i++) {
    for (const explore of routes) console.log(JSON.stringify(journey(floorId, difficulty, size, i, explore)));
  }
}
