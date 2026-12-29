import { expect, it } from 'vitest';
import { ENEMIES, SECRET_KEEPERS, VARIANT_HUNTS, TICK, labyrinth, modsOfItem } from '@ascension/shared';
import { Fight } from '../src/game/fight.js';
import { rollRewards } from '../src/game/loot.js';
import { hero, of, run } from './support/arena.js';

function start(seed, floorId = 83, count = 1) {
  const heroes = Array.from({ length: count }, (_, i) => hero(i, 'warrior', { level: 100 }));
  const f = new Fight({ floorId, heroes, seed, difficultyId: 'normal', day: 20600 });
  run(f, 1.7);
  return f;
}

function move(h, { x, z }) {
  Object.assign(h, { x, z, trail: [] });
}

function enter(f) {
  const c = f.ahead()[0];
  for (const h of f.heroes) move(h, { x: c.ax, z: c.az });
  run(f, .8);
  expect(f.stage).toBe('wave');
}

it('offers exclusive hunts only where a real combat room remains, never on retries', () => {
  for (const id of Object.keys({ ...VARIANT_HUNTS, ...SECRET_KEEPERS })) {
    const lab = labyrinth(Number(id), 20600);
    expect(lab.jars[0].leg).toBeLessThan(lab.need);
  }
  for (let i = 0; i < 10; i++) {
    const f = start(i, 4);
    expect(f.discovery.jar.leg).toBe(f.lab.need);
    expect(['chest', 'merchant', 'shrine']).toContain(f.discovery.kind);
  }
  const retry = new Fight({ floorId: 83, heroes: [hero(0)], seed: 3, difficultyId: 'normal', day: 20600, from: 'stair' });
  run(retry, 4);
  expect(retry.stage).toBe('boss');
  expect(retry.discovery).toBeUndefined();
});

it('lets a party skip the side room and keep the jar with no ambush or extra rolls', () => {
  const f = start(3);
  expect(f.discoveryView.markers[0].kind).toBe('secret');
  move(f.heroes[0], f.discovery.jar);
  run(f, .6);
  expect(f.finds).toEqual(['jar']);
  expect(f.discoveryView.markers[0].kind).toBe('spoor');
  enter(f);
  expect(f.foes.some(e => e.discovery)).toBe(false);
  expect(f.discoveryView).toBeNull();
});

it('requires a sustained majority to accept a shrine, then boosts only the boss', () => {
  const f = start(18, 83, 3);
  const [a, b] = f.heroes;
  move(a, f.discovery.jar);
  run(f, 2);
  expect(f.finds).toEqual(['jar']);
  move(b, f.discovery.jar);
  run(f, 1);
  move(b, { x: f.lab.start.ax, z: f.lab.start.az });
  run(f, TICK);
  move(b, f.discovery.jar);
  run(f, .8);
  expect(f.finds).toEqual(['jar']);
  const events = of(run(f, 3), 'discovery');
  expect(events.map(e => e.find)).toEqual(['shrine']);
  const normal = start(1, 83, 3);
  for (const id of [f.floor.boss, f.floor.minions[0]]) {
    expect(f.spawn(id, 0, 0).atk / normal.spawn(id, 0, 0).atk).toBeCloseTo(id === f.floor.boss ? 1.1 : 1);
  }
});

it('trades only the jar bonus for recovery and embers, and opens treasure once', () => {
  const f = start(6);
  const h = f.heroes[0];
  h.hp = 1;
  h.mana = 0;
  move(h, f.discovery.jar);
  run(f, 1.8);
  expect(h.hp).toBeGreaterThanOrEqual(h.stats.hp * .4);
  expect(h.mana).toBeGreaterThanOrEqual(h.stats.mana * .4);
  expect(f.finds).toEqual(['jar', 'merchant']);
  const c = start(1);
  move(c.heroes[0], c.discovery.jar);
  run(c, 5);
  expect(c.finds).toEqual(['jar', 'treasure']);
  expect(pay(83, f.finds).gold).toBe(pay(83, []).gold);
  expect(pay(83, f.finds).materials.ember).toBeGreaterThan(pay(83, []).materials.ember);
});

it.each([
  [83, 0, 'mimic', 'footlocker'],
  [83, 3, 'variant', 'emptyBark'],
  [83, 59, 'hunter', null],
  [60, 9, 'hidden', 'coalHog'],
  [98, 9, 'hidden', 'hollowReed'],
])('floor %i seed %i gates the side reward on defeating the %s', (floor, seed, kind, enemy) => {
  const f = start(seed, floor);
  const h = f.heroes[0];
  move(h, f.discovery.jar);
  run(f, TICK);
  if (kind === 'hunter') {
    const x = f.discovery.at.x;
    move(h, { x: f.lab.start.ax, z: f.lab.start.az });
    run(f, .4);
    expect(x).not.toBe(f.discovery.at.x);
    move(h, f.discovery.at);
  }
  run(f, 1.6);
  expect(f.discovery.pending).toBe(true);
  enter(f);
  const visitor = f.foes.find(e => e.discovery);
  expect(visitor.enemyId).toBe(enemy ?? f.kinds[0]);
  expect(visitor.def.patterns).not.toEqual(ENEMIES[visitor.enemyId].patterns);
  expect(f.view(h.characterId).encounters).toContainEqual(expect.objectContaining({
    markers: [expect.objectContaining({ kind, target: visitor.id })],
  }));
  for (let i = 0; i < 3; i++) {
    for (const foe of f.foes.filter(e => !e.dead && !e.discovery)) f.kill(foe);
  }
  expect(f.stage).toBe('wave');
  expect(f.finds).not.toContain(kind);
  const eligible = [...f.defeated];
  f.kill(visitor);
  f.kill(visitor);
  expect(f.defeated).toEqual(eligible);
  expect(f.finds.filter(id => id === kind)).toHaveLength(1);
  expect(f.discoveryView).toBeNull();
  expect(f.stage).toBe('way');
});

function pay(floorId, finds, seed = 19, won = true) {
  return rollRewards({ floorId, finds, seed, won, progress: .75, difficultyId: 'normal',
    hero: { classId: 'warrior', level: floorId }, performance: { score: 1 }, firstClear: false });
}

it('pays each objective bonus once, with additive percentages against the unmodified roll', () => {
  const base = pay(83, []);
  const keys = ['cache', 'rescue', 'defense', 'banner', 'vault'];
  const won = pay(83, [...keys, ...keys]);
  expect(won.gold).toBe(base.gold + Math.round(base.gold * .8));
  expect(won.materials.ember).toBe(base.materials.ember + Math.round(base.materials.ember * .5));
  expect(won.items).toEqual(base.items);
  expect(won.exp).toEqual(base.exp);
});

it('settles rare drops once per qualified clear, preserving ordinary drops and deterministic personal odds', () => {
  for (const [floor, v] of Object.entries(VARIANT_HUNTS)) {
    expect(pay(+floor, ['variant', 'variant']).cards).toEqual([v.id]);
    expect(pay(+floor, ['variant'], 2).cards).toEqual([]);
    expect(pay(+floor, []).cards).toEqual([]);
    expect(pay(+floor, ['variant'], 19, false).cards).toEqual([]);
  }
  for (const [floor, k] of Object.entries(SECRET_KEEPERS)) {
    const won = pay(+floor, ['hidden', 'hidden']);
    const special = won.items.at(-1);
    expect(special.templateId).toBe(k.gear);
    expect(['rare', 'epic', 'legendary']).toContain(special.rarity);
    expect(Object.keys(modsOfItem(special))).toHaveLength(2);
    expect(won.items.slice(0, -1)).toEqual(pay(+floor, []).items);
    expect(pay(+floor, ['hidden'])).toEqual(won);
    expect(pay(+floor, ['hidden'], 19, false).items).toEqual([]);
  }
});
