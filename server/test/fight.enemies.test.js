import { describe, expect, it } from 'vitest';
import { FLOORS, GRACE, PATTERNS, inShape, recommendedParty } from '@ascension/shared';
import { Fight } from '../src/game/fight.js';
import { BLOW, duel, hero, of, press, run, throwBlow, until } from './support/arena.js';

const wave = (floorId, size, seed) => {
  const fight = new Fight({ floorId, difficultyId: 'normal', heroes: Array.from({ length: size }, (_, i) => hero(i)), seed });
  run(fight, 1.7);
  return fight.foes.map((f) => f.enemyId);
};

describe('who comes in a wave', () => {
  it('brings the wave and the boss in facing the starting party from the far side', () => {
    for (const size of [1, 5]) {
      const fight = new Fight({ floorId: 9, difficultyId: 'normal', heroes: Array.from({ length: size }, (_, i) => hero(i)), seed: 33 });
      run(fight, 1.7);
      const front = Math.min(...fight.heroes.map((h) => h.z));
      const wave = [...fight.foes];
      expect(wave.length).toBeGreaterThan(1);
      fight.foes = [];
      fight.takeBreath();
      run(fight, 4);
      expect(fight.boss.enemyId).toBe(fight.floor.boss);
      for (const foe of [...wave, fight.boss]) {
        expect(foe.z).toBeLessThan(front);
        expect(Math.cos(foe.yaw)).toBeGreaterThan(0);
      }
    }
  });

  it('every kind of the floor before any comes twice', () => {
    const sizes = new Set();
    for (const f of FLOORS) for (let seed = 1; seed <= 6; seed++) {
      const foes = wave(f.id, seed % 3 ? recommendedParty(f.id) : 1, seed);
      sizes.add(foes.length);
      expect(foes.every((id) => f.minions.includes(id))).toBe(true);
      expect(new Set(foes).size, `floor ${f.id}: ${foes}`).toBe(Math.min(f.minions.length, foes.length));
    }
    expect([...sizes].sort()).toEqual([2, 3, 4, 5, 6, 7]);
  });
  it('is not always the same pair in the same places', () => {
    const kinds = FLOORS[3].minions.length;
    expect(kinds).toBe(3);
    expect(new Set(Array.from({ length: 60 }, (_, seed) => wave(4, 1, seed).slice(0, 2).join())).size).toBe(kinds * (kinds - 1));
  });
});

describe('attacks of lesser enemies', () => {
  const LESSER = Object.keys(PATTERNS).filter((id) => !PATTERNS[id].hint);
  /** One enemy that knows a single attack, against a hero who cannot fall. `each` runs every tick. */
  const spar = (id, floorId, seconds, each = () => {}) => {
    const { fight, foe, h } = duel({ floorId, seed: 3 });
    Object.assign(foe, { restUntil: 0, speed: 3.5, radius: 0.55, def: { ...foe.def, patterns: [id] } });
    h.graceLeft = false;
    h.stats = { ...h.stats, def: 0, hp: 1e9 };
    const events = [];
    for (const end = fight.now + seconds; fight.now < end;) {
      h.hp = 1e9;
      each(fight, h, foe);
      events.push(...run(fight, 0.034));
    }
    return { foe, lost: of(events, 'dmg', { id: h.id }).reduce((n, e) => n + e.n, 0) / foe.atk / seconds };
  };

  it('are about equally strong on a hero who only stands there, at the bottom and at the top', () => {
    for (const id of LESSER) for (const floorId of [1, 100]) {
      const { lost } = spar(id, floorId, 90);
      expect(lost, `${id} on floor ${floorId}`).toBeGreaterThan(0.07);
      expect(lost, `${id} on floor ${floorId}`).toBeLessThan(0.24);
    }
  });
  it('do nothing to a hero who answers every flash in time, even on the last floor', () => {
    const onTheGround = LESSER.filter((id) => PATTERNS[id].steps.every((s) => s.shape && !s.wave));
    expect(onTheGround.length).toBeGreaterThan(20);
    for (const id of onTheGround) {
      const done = new Set();
      const { lost } = spar(id, 100, 60, (fight, h, foe) => {
        h.charges = 2;
        for (const b of fight.blows) {
          if (done.has(b.id) || fight.now < b.flash + 0.13 || !inShape(b.shape, h.x, h.z)) continue;
          done.add(b.id);
          press(fight, h, b.parry ? 'parry' : 'dodge', fight.now, b.parry ? { yaw: Math.atan2(foe.x - h.x, foe.z - h.z) } : { dx: 1 });
        }
      });
      expect(lost, id).toBe(0);
    }
  });
  it('a small ring ends after a few steps', () => {
    const d = duel();
    throwBlow(d, PATTERNS.ripple.steps[0]);
    const [ring] = of(run(d.fight, 2), 'ring');
    expect(ring.r0 + ring.speed * (ring.until - ring.born)).toBeCloseTo(6.5, 1);
  });
});

describe('whom an enemy goes for', () => {
  const hide = (fight, h, time = 60) => fight.give(h, 'veil', { until: fight.now + time });
  /** Out of the way of what was meant for others: being hit would show them. */
  const aside = (h) => Object.assign(h, { x: -11, z: -2, trail: [] });
  const watch = (party, foes = 1) => {
    const d = duel({ classes: party, foes });
    for (const f of d.fight.foes) Object.assign(f, { restUntil: 0, speed: 3 });
    for (const h of d.fight.heroes) h.graceLeft = false;
    return d;
  };
  /** Ids of the heroes that blows were meant for within some time. */
  const targets = (fight, seconds) => {
    const seen = new Set();
    for (const end = fight.now + seconds; fight.now < end && !fight.result;) {
      for (const h of fight.heroes) h.hp = h.stats.hp;
      run(fight, 0.01);
      for (const b of fight.blows) seen.add(b.target.id);
    }
    return [...seen].sort();
  };

  // More about being unseen, also alone, in fight.unseen.test.js.
  it('nobody picks a hero they do not see while someone else stands', () => {
    const { fight, h } = watch(['assassin', 'warrior', 'mage'], 3);
    hide(fight, h);
    aside(h);
    expect(targets(fight, 25)).toEqual([2, 3]);
  });
  it('an enemy lets go of a hero who vanishes, but a blow on its way still falls where they were', () => {
    const d = duel({ party: [['assassin', { level: 60 }], ['warrior', { level: 60 }]] });
    const { fight, foe, h } = d;
    const b = throwBlow(d, { ...BLOW, shape: { k: 'cone', r: 3, arc: 1 }, track: true });
    run(fight, 0.2);
    hide(fight, h);
    aside(h);
    until(fight, b.hit + GRACE + 0.05);
    expect(b.target).toBe(h);
    expect(b.shape.yaw).toBeCloseTo(Math.PI, 1);
    expect(h.skill.hits).toBe(0);
    Object.assign(foe, { plan: null, restUntil: Infinity });
    run(fight, 0.1);
    expect(foe.target.id).toBe(2);
  });
  it('between the blows of one attack it turns to someone else', () => {
    const d = duel({ classes: ['assassin', 'warrior'] });
    const { fight, foe, h } = d;
    foe.target = h;
    foe.boss = true;
    foe.def = { ...foe.def, patterns: ['triple'], later: [] };
    fight.begin(foe, 'triple');
    expect(fight.blows[0].target).toBe(h);
    hide(fight, h);
    aside(h);
    fight.heroes[1].mercyUntil = Infinity;
    const meant = new Set();
    for (let i = 0; i < 150; i++) {
      run(fight, 0.01);
      for (const b of fight.blows) meant.add(`${b.id}:${b.target.id}`);
    }
    expect([...meant].slice(0, 3).map((x) => x.split(':')[1])).toEqual(['1', '2', '2']);
  });
  it('safe ground appears for everyone, also for those nobody sees', () => {
    const d = duel({ classes: ['assassin', 'warrior'] });
    const [a, b] = d.fight.heroes;
    Object.assign(a, { x: -9 });
    Object.assign(b, { x: 9 });
    hide(d.fight, a);
    d.foe.boss = true;
    const blow = throwBlow(d, { shape: { k: 'safe', count: 2, r: 2.4 }, from: 'centre', hold: [1.5, 1.8], dmg: 1.4 });
    expect(blow.shape.spots.some(([x]) => x < 0)).toBe(true);
  });
  it('taunt draws every enemy', () => {
    const { fight } = watch(['mage', 'warrior'], 3);
    fight.give(fight.heroes[1], 'taunt', { until: fight.now + 60 });
    expect(targets(fight, 15)).toEqual([2]);
  });
});
