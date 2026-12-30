import { expect, it } from 'vitest';
import { Fight } from '../src/game/fight.js';
import { rollRewards } from '../src/game/loot.js';
import { hero, run } from './support/arena.js';

function start(floorId, count = 1, day = 20812) {
  const heroes = Array.from({ length: count }, (_, i) => hero(i, 'warrior', { level: 100, stats: { hp: 50000 } }));
  const f = new Fight({ floorId, day, difficultyId: 'normal', seed: 19, heroes });
  run(f, 1.7);
  f.picks = Array(f.lab.sites[0].leg).fill(0);
  f.goOn();
  run(f, .1);
  return f;
}
function visit(f, i, hero = 0) {
  const { x, z } = f.lab.sites[i];
  f.jump(f.heroes[hero], x, z);
}

it('rotates optional encounters daily and keeps the same one for everyone in a run', () => {
  const days = [20812, 20813, 20814, 20815];
  const hints = days.map(day => start(6, 1, day).expeditionView.hint);
  expect(new Set(hints).size).toBe(4);
  expect(start(6, 1, days[0]).expeditionView.hint).toBe(hints[0]);
});

it('resets a timed signal, then weakens the boss only once', () => {
  const f = start(5);
  expect(f.encounters().find(e => e.optional).markers).toHaveLength(2);
  visit(f, 0);
  run(f, .5);
  expect(f.expeditionView.markers).toHaveLength(1);
  f.jump(f.heroes[0], f.lab.start.ax, f.lab.start.az);
  run(f, 14.1);
  expect(f.expeditionView.markers).toHaveLength(2);
  visit(f, 1);
  run(f, .5);
  visit(f, 0);
  run(f, 1);
  expect(f.finds).toEqual(['beacons']);
  expect(f.sealsBroken).toBe(2);
  expect(f.expeditionView).toBeNull();
});

it('requires a strict majority at a shrine and never grants both blessings', () => {
  const f = start(2, 2);
  visit(f, 0);
  visit(f, 1, 1);
  run(f, 2);
  expect(f.finds).toEqual([]);
  visit(f, 1);
  run(f, 1.6);
  visit(f, 0);
  visit(f, 0, 1);
  run(f, 2);
  expect(f.finds).toEqual(['resonance']);
  expect(f.sealsBroken).toBe(0);
});

it('lets solo players tune in sequence and parties tune together', () => {
  for (const n of [1, 2]) {
    const f = start(4, n);
    visit(f, 0);
    run(f, 2.1);
    expect(f.expeditionView.markers.length).toBe(n);
    visit(f, 1, n - 1);
    run(f, 2.1);
    expect(f.finds).toEqual(['resonance']);
  }
});

it('counts different chests and three distinct memorials at the summit', () => {
  for (const floor of [3, 100]) {
    const f = start(floor);
    const summit = floor === 100;
    visit(f, 0);
    run(f, 2.3);
    expect(f.finds).toEqual([]);
    expect(f.expeditionView.markers.length).toBe(summit ? 7 : 1);
    if (summit) {
      visit(f, 5);
      run(f, .5);
    }
    visit(f, 1);
    run(f, 1.2);
    expect(f.finds).toEqual([summit ? 'vigil' : 'salvage']);
    expect(f.sealsBroken).toBe(summit ? 2 : 0);
  }
});

function battle(floor, room) {
  const f = start(floor);
  f.picks = [0];
  f.goOn();
  f.enter({ room, list: [] });
  return f;
}

it('pauses the courier until someone stays alongside, then opens the gate without kill credit', () => {
  const f = battle(1, 1);
  expect(f.trial.id).toBe('escort');
  const guide = f.trial.points[0];
  const { x, z } = guide;
  f.jump(f.heroes[0], f.trial.points[1].x, f.trial.points[1].z);
  f.tickTrial(.1);
  expect([guide.x, guide.z]).toEqual([x, z]);
  for (let i = 0; i < 72 && f.trial; i++) {
    f.jump(f.heroes[0], guide.x, guide.z);
    f.tickTrial(.1);
  }
  expect(f.finds).toContain('courier');
  expect(f.stage).toBe('way');
  expect(f.killed).toBe(0);
});

it('springs the trap only once enemies have been lured inside', () => {
  const f = battle(3, 0);
  expect(f.trial.id).toBe('snare');
  f.now += 2;
  const { x, z } = f.trial.points[0];
  for (const foe of f.foes) Object.assign(foe, { x: x + 5, z });
  f.tickTrial(.1);
  expect(f.finds).not.toContain('snare');
  for (const foe of f.foes) foe.x = x;
  f.tickTrial(.1);
  expect(f.finds).toContain('snare');
  expect(f.foes.every(foe => foe.brokenUntil > f.now)).toBe(true);
  expect(f.stage).toBe('wave');
});

it('requires a cannon hit on the seal and gives the player time to escape', () => {
  const f = battle(4, 1);
  expect(f.trial.id).toBe('battery');
  const [seal] = f.trial.points;
  const [h] = f.heroes;
  f.jump(h, seal.x, seal.z);
  for (let i = 0; i < 2; i++) f.strikeMarker(h, { power: 1 }, { tx: seal.x, tz: seal.z, yaw: 0 });
  expect(f.trial.points[0]).toBe(seal);
  f.now += 2.1;
  f.tickTrial(.1);
  expect(f.trial.points[1].kind).toBe('shell');
  f.jump(h, f.ground.x, f.ground.z);
  const hp = h.hp;
  f.now += 1.9;
  f.tickTrial(.1);
  expect(f.finds).toContain('battery');
  expect(h.hp).toBe(hp);
  expect(f.trial.points).toEqual([]);
});

it('pays side objectives on victory without changing personal item rolls', () => {
  const pay = (finds, won) => rollRewards({ floorId: 61, finds, seed: 19, won, progress: .7, difficultyId: 'normal',
    hero: { classId: 'warrior', level: 61 }, performance: { score: 1 }, firstClear: false });
  const all = ['battery', 'salvage', 'snare', 'courier', 'resonance'];
  expect(pay(all, false)).toEqual(pay([], false));
  const a = pay([], true), b = pay(all, true);
  expect(b.gold).toEqual(a.gold + Math.round(a.gold * .52));
  expect(b.materials.ember).toBeGreaterThan(a.materials.ember);
  expect(b.items).toEqual(a.items);
});
