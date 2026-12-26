import { describe, expect, it } from 'vitest';
import { FLOORS, GRACE, recommendedParty } from '@ascension/shared';
import { Fight } from '../src/game/fight.js';
import { BLOW, duel, hero, run, throwBlow, until } from './support/arena.js';

const wave = (floorId, size, seed) => {
  const fight = new Fight({ floorId, difficultyId: 'normal', heroes: Array.from({ length: size }, (_, i) => hero(i)), seed });
  run(fight, 1.7);
  return fight.foes.map((f) => f.enemyId);
};

describe('who comes in a wave', () => {
  it('two different kinds, or all three of the floor as soon as there are three enemies', () => {
    const sizes = new Set();
    for (const f of FLOORS) for (let seed = 1; seed <= 6; seed++) {
      const foes = wave(f.id, seed % 3 ? recommendedParty(f.id) : 1, seed);
      sizes.add(foes.length);
      expect(foes.every((id) => f.minions.includes(id))).toBe(true);
      expect(new Set(foes).size, `floor ${f.id}: ${foes}`).toBe(Math.min(3, foes.length));
    }
    expect([...sizes].sort()).toEqual([2, 3, 4, 5, 6, 7]);
  });
  it('is not always the same pair in the same places', () => {
    expect(new Set(Array.from({ length: 30 }, (_, seed) => wave(1, 1, seed).join())).size).toBe(6);
  });
});

describe('whom an enemy goes for', () => {
  const hide = (fight, h, time = 60) => fight.give(h, 'veil', { until: fight.now + time });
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

  it('nobody picks a veiled hero while someone else stands', () => {
    const { fight, h } = watch(['assassin', 'warrior', 'mage'], 3);
    hide(fight, h);
    expect(targets(fight, 25)).toEqual([2, 3]);
  });
  it('an enemy lets go of a hero who vanishes, but a blow on its way still falls', () => {
    const d = duel({ party: [['assassin', { level: 60 }], ['warrior', { level: 60 }]] });
    const { fight, foe, h } = d;
    const b = throwBlow(d, { ...BLOW, shape: { k: 'cone', r: 3, arc: 1 }, track: true });
    run(fight, 0.2);
    hide(fight, h);
    until(fight, b.hit + GRACE + 0.05);
    expect(b.target).toBe(h);
    expect(h.skill.hits).toBe(1);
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
    const meant = new Set();
    for (let i = 0; i < 150; i++) {
      run(fight, 0.01);
      for (const b of fight.blows) meant.add(`${b.id}:${b.target.id}`);
    }
    expect([...meant].map((x) => x.split(':')[1])).toEqual(['1', '2', '2']);
  });
  it('with everyone veiled, lesser enemies start nothing and a boss is not fooled', () => {
    const { fight } = watch(['assassin'], 2);
    hide(fight, fight.heroes[0], 6);
    expect(targets(fight, 5.8)).toEqual([]);
    expect(targets(fight, 6)).toEqual([1]);
    const b = watch(['assassin']);
    b.foe.boss = true;
    b.foe.def = { ...b.foe.def, patterns: ['cleave'], later: [] };
    hide(b.fight, b.h);
    expect(targets(b.fight, 5)).toEqual([1]);
  });
  it('safe ground appears for everyone, also for the veiled', () => {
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
