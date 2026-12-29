/**
 * Repeat-farming simulation, including waves, travel, stairs and wipes.
 * node server/scripts/farming.mjs 4 50,75,81-100 nightmare,abyssal,legendary 5,8 skilled prepared
 */
import { IMBUEMENTS, bossOf, propertyRate, DIFFICULTY_IDS, PARTY_LIMIT, POTIONS_PER_RUN, Rng, SIGNS, TICK, TOP_FLOOR, dropChances, repeatDrops, floorOf, levelFor } from '@ascension/shared';
import { Fight } from '../src/game/fight.js';
import { UPPER } from './balance.mjs';
import { career } from './career.mjs';
import { PLAYERS, Player } from './player.mjs';

// A prepared party visits the Forge before entry. Keep the earned build and
// weapon, choosing only an imprint that is available to every player.
export function farm({ floorId, difficultyId, size, player = 'skilled', i, roster, prepared = false }) {
  if (!floorOf(floorId) || !DIFFICULTY_IDS.includes(difficultyId) || !PLAYERS[player] || !Number.isInteger(size) || size < 1 || size > PARTY_LIMIT) throw Error('Invalid farming setup');
  const seed = 1000 + i * 131 + floorId;
  const rng = new Rng(seed ^ 0x5bd1e995);
  const boss = bossOf(floorId);
  const imprint = prepared && IMBUEMENTS.reduce((best, id) => propertyRate(boss, id) > propertyRate(boss, best) ? id : best, null);
  const heroes = UPPER[i % UPPER.length].slice(0, size).map((build, j) => {
    const hero = roster?.get(build) ?? career(build, (seed + j * 77) % 12)[TOP_FLOOR];
    if (hero.level < levelFor(floorId, difficultyId)) throw Error('Hero below required level');
    const gear = imprint ? hero.gear?.map(item => item.slot === 'weapon' ? { ...item, imprint } : item) : hero.gear;
    return { ...hero, floorCleared: true, gear, name: 'H' + j, characterId: 'h' + j, look: {}, potions: { health: POTIONS_PER_RUN, mana: POTIONS_PER_RUN } };
  });
  const fight = new Fight({ floorId, difficultyId, heroes, seed, day: 20600 + i });
  const players = heroes.map(h => new Player(fight, h.characterId, { ...PLAYERS[player], combos: true }, rng));
  let arrive = 0;
  for (let tick = 1; !fight.result && tick * TICK <= 3600; tick++) {
    fight.step(tick * TICK);
    if (fight.stage === 'way') {
      // Estimate corridor traversal only. The engine resolves gate and stair animations.
      if (!arrive) {
        arrive = fight.now + 4.5;
        for (const p of players) { p.x = undefined; p.dash = null; }
      }
      if (fight.puzzle) {
        // Repeat farmers vote to bypass the seal as soon as it appears.
        for (const h of fight.standing()) if (fight.puzzle) {
          fight.input(h.characterId, { t: 'puzzle', version: fight.puzzle.version, action: 'skip' });
        }
      } else if (!fight.shut && fight.now >= arrive) {
        const signs = fight.signs[fight.picks.length] ?? [];
        const pick = ['crown', 'sword', 'heart'].find(sign => signs.includes(sign));
        fight.close(pick ? signs.indexOf(pick) : 0);
      }
    } else if (fight.stage === 'wave' || fight.stage === 'boss') {
      arrive = 0;
      for (const p of players) p.act(TICK);
    }
  }
  const won = !!fight.result?.won;
  const eligible = won ? fight.heroes.filter(h => fight.part(h) >= 0.2).length / size : 0;
  const extra = fight.finds.includes('crown') ? SIGNS.crown.loot * fight.share : 0;
  const { any, legendary } = repeatDrops(floorId, difficultyId);
  const extraLegendary = extra * (dropChances(floorId, difficultyId).find(r => r.id === 'legendary')?.pct ?? 0);
  return { floorId, difficultyId, size, player, i, won, timeout: !fight.result, seconds: fight.now,
    boss: fight.boss ? Math.max(0, fight.now - fight.boss.inertUntil) : 0,
    items: eligible * (any / 100 + extra), legendary: eligible * (legendary + extraLegendary) / 100 };
}

export function summary(samples) {
  const wins = samples.filter(r => r.won);
  const sum = (runs, key) => runs.reduce((n, r) => n + r[key], 0);
  const time = sum(samples, 'seconds');
  const { floorId, difficultyId, size, player } = samples[0];
  const duration = key => wins.length ? Math.round(sum(wins, key) / wins.length) : null;
  return { floorId, difficultyId, size, player, attempts: samples.length, wins: wins.length,
    timeout: samples.filter(r => r.timeout).length, clearSec: duration('seconds'), bossSec: duration('boss'),
    longestClearSec: wins.length ? Math.ceil(wins.reduce((max, r) => Math.max(max, r.seconds), 0)) : null,
    clearsOverTenMinutes: wins.filter(r => r.seconds > 600).length,
    itemsPerHour: +(3600 * sum(samples, 'items') / time).toFixed(2),
    legendaryPerHour: +(3600 * sum(samples, 'legendary') / time).toFixed(3) };
}

if (process.argv[1]?.endsWith('farming.mjs')) {
  const [runs = '4', floors = '81,100', difficulties = 'nightmare,abyssal,legendary', sizes = '5,8', player = 'skilled', mode] = process.argv.slice(2);
  if (!Number.isInteger(+runs) || +runs < 1) throw Error('Expected a positive number of runs');
  const ids = floors.split(',').flatMap(part => {
    const range = /^(\d+)(?:-(\d+))?$/.exec(part.trim());
    if (!range) throw Error('Expected a floor number or range');
    const first = Number(range[1]);
    const last = Number(range[2] ?? first);
    if (first < 1 || last > TOP_FLOOR || first > last) throw Error('Invalid floor range');
    return Array.from({ length: last - first + 1 }, (_, i) => first + i);
  });
  for (const floorId of new Set(ids)) for (const difficultyId of difficulties.split(',')) for (const size of sizes.split(',').map(Number)) {
    const group = Array.from({ length: +runs }, (_, i) => farm({ floorId, difficultyId, size, player, i, prepared: mode === 'prepared' }));
    console.log(JSON.stringify(summary(group)));
  }
}
