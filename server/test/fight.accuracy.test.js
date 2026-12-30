import { expect, it, vi } from 'vitest';
import {
  CLASS_IDS, CLASSES, MAX_ATTACK_RATE, SKILLS, TOP_FLOOR, attackRate, attackStat, enemyEvasion,
  floorOf, foeStats, missChance, mitigation, skillAt, spellTiming, startingAttrs,
} from '@ascension/shared';
import { cast, duel, evenDice, of, press, run, until } from './support/arena.js';

function arena(classId, dex, skills = {}) {
  const d = duel({ dice: evenDice, floorId: TOP_FLOOR, party: [[classId, {
    level: 100, jobLevel: 1, attrs: { ...startingAttrs(), dex, agi: 99 }, skills,
  }]] });
  d.fight.accuracy.chance = vi.fn(() => true);
  return d;
}

it('physical accuracy improves with DEX on every floor and both ranks can evade', () => {
  for (let i = 1; i <= TOP_FLOOR; i++) {
    const { boss, minions } = floorOf(i);
    const dodge = foeStats(boss, i, 'normal').evasion;
    const lesser = foeStats(minions[0], i, 'normal').evasion;
    expect(dodge).toBeGreaterThan(lesser);
    for (const chance of [dodge, lesser]) {
      expect(missChance({ dex: 1 }, chance)).toBeGreaterThan(missChance({ dex: 50 }, chance));
      expect(missChance({ dex: 98 }, chance)).toBeGreaterThan(0);
      expect(missChance({ dex: 99 }, chance)).toBe(0);
      expect(missChance({ dex: 115 }, chance)).toBe(0);
    }
  }
  expect(enemyEvasion(100, true)).toBeCloseTo(0.15);
  expect(enemyEvasion(100, false)).toBeCloseTo(0.10);
});

it('a missed physical skill deals no damage or break and leaves no bleed', () => {
  const { fight, h, foe } = arena('warrior', 1, { rend: 1 });
  cast(fight, h, 'rend');
  const events = run(fight, 1);
  expect(of(events, 'miss')).toMatchObject([{ by: h.id, id: foe.id, s: 'rend' }]);
  expect(foe.hp).toBe(foe.maxHp);
  expect(foe.statuses.size).toBe(0);
  expect(foe.poise).toBe(0);
  expect(h.ready.rend).toBeGreaterThan(fight.now);
});

it('one roll covers both dagger strikes per target, with no mana for a miss', () => {
  const { fight, h, foe } = arena('assassin', 1);
  cast(fight, h, h.basic);
  h.mana = 1;
  const events = run(fight, 0.3);
  expect(fight.accuracy.chance).toHaveBeenCalledTimes(1);
  expect(of(events, 'miss', { id: foe.id })).toHaveLength(1);
  expect(of(events, 'dmg')).toHaveLength(0);
  expect(h.mana).toBeLessThan(1 + SKILLS[h.basic].gain);
});

it('a boss and a regular enemy evade independently within one attack', () => {
  const { fight, h, foe } = arena('warrior', 1, { rend: 1 });
  const boss = fight.spawn(fight.floor.boss, 0, 0, 0);
  fight.accuracy.chance.mockReturnValueOnce(false);
  cast(fight, h, 'rend');
  const events = run(fight, 0.3);
  expect(of(events, 'miss')).toMatchObject([{ id: boss.id }]);
  expect(of(events, 'dmg')).toMatchObject([{ id: foe.id }]);
  expect(fight.accuracy.chance).toHaveBeenLastCalledWith(missChance(h.attrs, boss.evasion));
  expect(boss.armor).toBe(100);
  fight.wound(boss, h, 1000, {});
  expect(boss.maxHp - boss.hp).toBe(Math.round(1000 * (1 - mitigation(boss.armor, h.level))));
});

it.each([
  ['warrior', 'strike', 99], ['archer', 'quickArrow', 99], ['archer', 'pinningShot', 100],
  ['mage', 'arcaneBolt', 1], ['mage', 'fireball', 1], ['cleric', 'smite', 1], ['bard', 'chord', 1],
])('%s bypasses the evasion roll with %s at %i DEX', (classId, id, dex) => {
  const { fight, h } = arena(classId, dex, { [id]: 1 });
  cast(fight, h, id);
  const events = run(fight, 1.25);
  expect(of(events, 'dmg', { s: id }).length).toBeGreaterThan(0);
  expect(fight.accuracy.chance).not.toHaveBeenCalled();
});

it('DEX speeds preparation for every timed cast, including a physical bow shot', () => {
  expect(attackStat(SKILLS.horizonShot)).toBe('atk');
  for (const s of Object.values(SKILLS).filter(s => s.castTime)) {
    const timing = dex => spellTiming(s, { speed: 100, attrs: { dex } });
    expect(timing(50).wind, s.id).toBeCloseTo(timing(0).wind * 2 / 3);
    expect(timing(100).wind, s.id).toBeCloseTo(timing(0).wind / 3);
  }
});

it.each(CLASS_IDS)('%s scales smoothly to the cap even with Swift and speed gear', classId => {
  const basic = skillAt(CLASSES[classId].basic);
  let last = 0;
  for (let agi = 0; agi <= 99; agi++) {
    const stats = { speed: 100, attrs: { agi } };
    const rate = attackRate(classId, stats);
    expect(rate).toBeGreaterThan(last);
    expect(1 / spellTiming(basic, { ...stats, speed: 300 }, 0.4).dur).toBeLessThanOrEqual(MAX_ATTACK_RATE + 1e-8);
    last = rate;
  }
  expect(last).toBeCloseTo(1 / 0.14);
});

it('the server sustains fifty Archer shots in seven seconds without missed inputs', () => {
  const { fight, h } = arena('archer', 99);
  const start = fight.now;
  const events = [];
  for (let i = 0; i < 50; i++) {
    const at = start + 0.14 * i;
    events.push(...until(fight, at));
    press(fight, h, 'cast', at, { skill: h.basic, tx: 0, tz: 0 });
  }
  events.push(...run(fight, 0.5));
  expect(of(events, 'deny')).toHaveLength(0);
  expect(of(events, 'cast')).toHaveLength(50);
  expect(of(events, 'dmg', { s: h.basic })).toHaveLength(50);
  expect(h.busyUntil - start).toBeCloseTo(7);
});
