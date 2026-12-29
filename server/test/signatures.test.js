import { expect, it } from 'vitest';
import { BOSSES, PATTERNS, inShape, pathOffset, shotYaw } from '@ascension/shared';
import { duel, run, until } from './support/arena.js';

const arena = floorId => {
  const { fight: f, h } = duel({ floorId, foes: 0, classes: ['assassin', 'mage'] });
  const boss = f.boss = f.spawn(f.floor.boss, 0, 0, 0);
  Object.assign(boss, { target: h, yaw: Math.PI, restUntil: Infinity, speed: 0 });
  f.stage = 'boss';
  for (const hero of f.heroes) hero.mercyUntil = Infinity;
  return { f, boss, h };
};

it('all 100 bosses open, change phase and enrage with their own three playable sequences', () => {
  const steps = new Set(), names = new Set();
  for (const def of BOSSES) {
    for (const [phase, id] of [...def.signatures, def.ultimate].entries()) {
      const { f, boss, h } = arena(def.floorId);
      boss.wounded = Boolean(phase);
      boss.enraged = phase === 2;
      expect(f.choosePattern(boss, 10)).toBe(id);
      f.begin(boss, id);
      expect(f.choosePattern(boss, 10)).not.toBe(id);
      const p = PATTERNS[id];
      names.add(p.name);
      steps.add(JSON.stringify(p.steps));
      const warnings = f.view(h.characterId).blows;
      expect(warnings.length).toBeGreaterThan(0);
      const all = [...warnings];
      for (let i = 0; boss.plan && i < 210; i++) {
        all.push(...run(f, 1 / 30).filter(e => e.k === 'warn' && e.by === boss.id));
      }
      for (const w of all) {
        expect(w).toMatchObject({ move: id, school: def.property });
        expect(w.hit - w.flash).toBeCloseTo(boss.lead, 2);
        expect(w.s || w.volley).toBeTruthy();
        for (const v of Object.values(w.s ?? w.volley)) if (typeof v === 'number') expect(Number.isFinite(v)).toBe(true);
      }
      expect(new Set(all.map(w => w.id)).size, id).toBe(p.steps.length);
      expect(boss.plan).toBeNull();
    }
  }
  expect(names.size).toBe(300);
  expect(steps.size).toBe(300);
});

it.each([[1,5,10],[20,5,10],[21,10,15],[50,10,15],[51,15,20],[80,15,20],[81,20,25],[99,20,25],[100,30,30]])(
  'floor %i stops lethal bursts once, announces rage, heals and opens with its ultimate', (floor, heal, boost) => {
    const { f, boss, h } = arena(floor);
    const before = boss.atk, threshold = Math.ceil(boss.maxHp * .15);
    const extra = f.spawn(f.floor.minions[0], 1, 1, 10);
    f.begin(boss, boss.def.signatures[0]);
    expect(f.blows.length).toBeGreaterThan(0);
    f.shots.push({ by:boss.id }, { by:extra.id });
    f.rings.push({ foe:boss }, { foe:extra });
    const hit = () => f.wound(boss, h, 5 * boss.maxHp, { final: true, dot: 'burn' });
    expect(hit()).toBe(boss.maxHp - threshold);
    expect(f.shots).toEqual([{ by:extra.id }]);
    expect(f.rings).toEqual([{ foe:extra }]);
    f.shots = f.rings = [];
    expect(f.blows).toHaveLength(0);
    expect(hit()).toBe(0);
    expect(f.view(h.characterId).units.find(u=>u.boss).rageAt).toBeCloseTo(f.now+3);
    const events = run(f, 2.9);
    expect(events.filter(e=>e.k==='rage')).toHaveLength(1);
    expect(boss.hp).toBe(threshold);
    const progress = f.progress();
    expect(boss.plan).toBeNull();
    expect(f.sleeping(boss)).toBeTruthy();
    run(f,.2);
    expect(f.progress()).toBe(progress);
    expect(boss.hp).toBe(threshold + Math.round(boss.maxHp * heal / 100));
    expect(boss.atk).toBeCloseTo(before * (1+boost/100));
    expect(boss.last).toBe(boss.def.ultimate);
    expect(boss.plan).toBeTruthy();
    hit();
    expect(f.result.won).toBe(true);
  });

it('a frozen petal centre survives target movement, and breaking the boss withdraws pending impacts', () => {
  const { f, boss, h } = arena(4);
  f.begin(boss, boss.def.signatures[1]);
  const { x, z } = h;
  h.x += 5;
  run(f, .34);
  expect(f.blows).toHaveLength(4);
  for (const b of f.blows) expect(Math.hypot(b.shape.x - x, b.shape.z - z)).toBeCloseTo(3.5);
  f.addPoise(boss, boss.poiseMax, h);
  expect(f.view(h.characterId).blows).toEqual([]);
  expect(run(f, 1).filter(e => e.k === 'warn')).toEqual([]);
});

it('server contact follows both branches and the bend instead of a bounding rectangle', () => {
  for (const k of ['snake', 'bow', 'fork']) {
    const s = { k, bend: 4, w: 2, len: 16, yaw: Math.PI / 2, x: 1, z: 3 };
    for (const t of [.25, .5, .75, 1]) {
      const side = pathOffset(k, s.bend, t);
      const inside = offset => inShape(s, 1 + 16 * t, 3 - offset, 0);
      expect(inside(side)).toBe(true);
      if (Math.abs(side) > 1) {
        expect(inside(0)).toBe(false);
        expect(inside(-side)).toBe(k === 'fork');
      }
    }
    expect(inShape(s, -1, 3)).toBe(false);
  }
});

it('a rejoining player sees the correct projectile directions, speed and size', () => {
  const { f, boss, h } = arena(6);
  f.begin(boss, 'volley');
  const { hit } = f.blows[0];
  until(f, hit - .04);
  const [{ volley, aim }] = f.view(h.characterId).blows;
  expect(aim).toBeCloseTo(boss.yaw, 2);
  boss.yaw += 1;
  expect(volley.speed).toBeLessThan(PATTERNS.volley.steps[0].shots.speed);
  until(f, hit + .04);
  expect(f.shots).toHaveLength(volley.n);
  f.shots.forEach(({ vx, vz, r }, i) => {
    const yaw = shotYaw(aim, volley, i);
    expect(vx).toBeCloseTo(Math.sin(yaw) * volley.speed);
    expect(vz).toBeCloseTo(Math.cos(yaw) * volley.speed);
    expect(r).toBe(volley.r);
  });
});
