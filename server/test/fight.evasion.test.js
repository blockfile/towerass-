import { describe, expect, it, vi } from 'vitest';
import { DODGE, GRACE, evasion, perfectBonus } from '@ascension/shared';
import { BLOW, duel, of, press, run, throwBlow, until } from './support/arena.js';

const poison = { id: 'poison', time: 4, power: 0.06 };
const arena = (attrs) => duel({ party: [['warrior', { stats: { attrs } }]] });

describe('passive evasion', () => {
  it('adds 0.1 percentage point per AGI and caps at 10% even with job bonuses', () => {
    expect(evasion()).toBe(0);
    expect(evasion({ agi: 1 })).toBe(0.001);
    expect(evasion({ agi: 40 })).toBeCloseTo(0.04);
    expect(evasion({ agi: 112 })).toBe(0.1);
  });

  it('evades an ordinary blow and its status without awarding a dodge or immunity', () => {
    const { fight, h, foe } = arena({ agi: 40 });
    fight.rng.next = () => 0.039;
    const hp = h.stats.hp / 2;
    Object.assign(h, { hp, charges: 1, mana: 0, shield: 5 });
    const skill = { ...h.skill };
    fight.hurt(h, 0.3, foe, fight.now, poison);
    expect(fight.events).toEqual([{ k: 'evade', id: h.id, passive: true }]);
    expect(h).toMatchObject({ hp, charges: 1, mana: 0, shield: 5, mercyUntil: 0, safe: [], skill, tally: { taken: 0 } });
    expect(h.statuses.size).toBe(0);
    expect(h.mirror).toBeUndefined();

    fight.rng.next = () => 0.04;
    fight.hurt(h, 0.3, foe, fight.now, poison);
    expect(h.hp).toBeLessThan(hp);
    expect(h.skill.hits).toBe(1);
    expect(h.statuses.has('poison')).toBe(true);
  });

  it('evades a minion shot without its poison', () => {
    const { fight, h, foe } = arena({ agi: 100 });
    fight.rng.next = () => 0;
    expect(fight.shotAtHeroes({ foe, r: 0.3, dmg: 1, inflict: poison }, h.x, h.z, fight.now)).toBe(true);
    expect(h.hp).toBe(h.stats.hp);
    expect(h.statuses.has('poison')).toBe(false);
    expect(of(fight.events, 'evade', { passive: true })).toHaveLength(1);
  });

  it('never rolls for boss mechanics or existing poison ticks', () => {
    const { fight, h, foe } = arena({ agi: 100 });
    foe.boss = true;
    fight.rng.chance = vi.fn(() => true);
    fight.hurt(h, 0.3, foe, fight.now, poison);
    const hp = h.hp;
    expect(hp).toBeLessThan(h.stats.hp);
    const events = run(fight, 1.1);
    expect(h.hp).toBeLessThan(hp);
    expect(of(events, 'dmg', { dot: 'poison' })).toHaveLength(1);
    expect(of(events, 'evade')).toHaveLength(0);
    expect(fight.rng.chance).not.toHaveBeenCalled();
  });
});

describe('Perfect Dodge timing', () => {
  it('adds 0.3 ms per LUK up to 30 ms', () => {
    expect(perfectBonus()).toBe(0);
    expect(perfectBonus({ luk: 1 })).toBe(0.0003);
    expect(perfectBonus({ luk: 50 })).toBeCloseTo(0.015);
    expect(perfectBonus({ luk: 112 })).toBe(0.03);
  });

  it.each([
    ['dodge', 0, 0.2704, false],
    ['dodge', 2, 0.2706, true],
    ['dodge', 2, 0.2707, false],
    ['dodge', 50, 0.285, true],
    ['dodge', 50, 0.286, false],
    ['dodge', 112, 0.300, true],
    ['dodge', 112, 0.301, false],
    ['parry', 100, 0.270, true],
    ['parry', 100, 0.271, false],
  ])('%s with %i LUK at %f s after the flash has perfect = %s', (action, luk, delay, perfect) => {
    const d = arena({ luk });
    const { fight, h } = d;
    const b = throwBlow(d, { ...BLOW, parry: true });
    until(fight, b.flash + delay);
    press(fight, h, action, b.flash + delay);
    const events = until(fight, b.hit + GRACE + 0.1);
    expect(of(events, action === 'dodge' ? 'evade' : 'parried')[0]).toMatchObject({ perfect, ms: Math.round(delay * 1000) });
    expect(h.skill.hits).toBe(0);
    expect(h.statuses.has('focus')).toBe(perfect);
    if (action === 'dodge') expect(h.charges).toBe(DODGE.charges - (perfect ? 0 : 1));
  });

  it.each([[0, 0.175, false], [50, 0.175, true], [112, 0.191, false]])('judges a shot with %i LUK at %f s', (luk, delay, perfect) => {
    const { fight, h, foe } = arena({ luk });
    press(fight, h, 'dodge');
    const t = fight.now + delay;
    const shot = { foe, r: 0.3, dmg: 1 };
    fight.shotAtHeroes(shot, h.x, h.z, t);
    fight.shotAtHeroes(shot, h.x, h.z, t);
    expect(of(fight.events, 'evade')).toEqual([{ k: 'evade', id: h.id, perfect, ms: null }]);
    expect(h.skill.dodges).toBe(1);
  });

  it('widens the ring window while preserving dodge duration and AGI recharge', () => {
    const { fight, h, foe } = arena({ luk: 100, agi: 50 });
    const at = fight.now;
    press(fight, h, 'dodge');
    expect(h.chargeAt).toBeCloseTo(at + DODGE.recharge * 0.9);
    expect(h.safe).toEqual([[at, at + DODGE.iframes]]);
    fight.rings.push({ foe, x: 0, z: 0, r0: 2, width: 0.7, speed: 6, born: at + 0.17, until: at + 1, done: new Set() });
    const events = run(fight, GRACE + 0.18);
    expect(of(events, 'evade', { perfect: true })).toHaveLength(1);
    expect(h.charges).toBe(h.maxCharges);
  });

  it('does not pay a newer dodge for a shot that passed during an older one', () => {
    const { fight, h, foe } = arena({ luk: 100 });
    const at = fight.now;
    press(fight, h, 'dodge');
    run(fight, DODGE.gap);
    press(fight, h, 'dodge');
    fight.shotAtHeroes({ foe, r: 0.3, dmg: 1 }, h.x, h.z, at + 0.29);
    expect(h.skill.perfectDodges).toBe(0);
    expect(h.charges).toBe(0);
  });

  it('leaves the Drink first equipment window unchanged', () => {
    const { fight, h, foe } = arena({ luk: 100 });
    h.bound.draught = { id: 'drinkFirst', safe: 0.3 };
    press(fight, h, 'dodge');
    run(fight, 0.5);
    press(fight, h, 'potion', fight.now, { id: 'mana' });
    fight.shotAtHeroes({ foe, r: 0.3, dmg: 1 }, h.x, h.z, fight.now + 0.18);
    expect(of(fight.events, 'evade')[0]).toMatchObject({ perfect: false });
  });
});
