import { describe, expect, it } from 'vitest';
import { MAX_ATTACK_RATE, attackRate, cooldownSeconds, heroStats, makeItem, manaRegen, modsOf, reacts, skillAt, spellTiming } from '@ascension/shared';
import { cast, duel, evenDice, of, press, run, sum } from './support/arena.js';

function equipped(classId, ids, skills = {}) {
  const items = ids.map(templateId => makeItem({ templateId, rarity: 'legendary', level: 65 }));
  const stats = heroStats({ classId, level: 65, items, skills });
  const d = duel({ party: [[classId, { level: 65, skills, stats }]], dice: evenDice });
  d.h.mods = modsOf(skills, items);
  return d;
}

describe('Twin shot', () => {
  it('follows Quick arrow at every AGI and haste level, without a cooldown or a second speed bonus', () => {
    for (const agi of [0, 50, 99, 120]) for (const swift of [0, .2]) {
      const stats = { speed: 108 + .3 * agi, attrs: { agi, dex: 99 }, cooldown: .35 };
      const arrow = spellTiming(skillAt('quickArrow'), stats, swift);
      for (const id of ['twinShot', 'lent_twinShot']) {
        const s = skillAt(id, 10);
        const timing = spellTiming(s, stats, swift);
        expect(cooldownSeconds(s, stats, .2)).toBe(0);
        expect(timing.dur).toBe(arrow.dur);
        expect(timing.wind).toBeLessThan(timing.dur);
        expect(reacts(s)).toBe(true);
        if (agi >= 99) expect(1 / timing.dur).toBeCloseTo(MAX_ATTACK_RATE);
      }
    }
  });

  it('charges for each pair, rejects extra presses, and accepts the next shot after one attack cycle', () => {
    const { fight, h } = duel({ party: [['archer', { stats: { speed: 140, attrs: { agi: 99, dex: 99 } } }]], dice: evenDice });
    const cycle = 1 / attackRate('archer', h.stats);
    const fire = () => press(fight, h, 'cast', fight.now, { skill: 'twinShot' });
    const start = fight.now;
    const full = h.mana;
    fire();
    fire();
    expect(h.mana).toBe(full - 12);
    expect(h.busyUntil - start).toBeCloseTo(cycle);
    const events = run(fight, cycle);
    expect(of(events, 'deny', { why: 'busy' })).toHaveLength(1);
    const before = h.mana;
    fire();
    expect(h.mana).toBeCloseTo(before - 12);
    events.push(...run(fight, .5));
    expect(of(events, 'cast', { s: 'twinShot', ready: 0, duration: .14 })).toHaveLength(2);
    expect(of(events, 'dmg', { s: 'twinShot' })).toHaveLength(4);
    h.mana = 0;
    fire();
    expect(of(run(fight, .1), 'deny', { why: 'mana' })).toHaveLength(1);
  });

  it('limits the rank 5 refund to one paid hit every two seconds, even with piercing pairs', () => {
    for (const rank of [5, 10]) {
      const { fight, h } = duel({
        party: [['archer', { skills: { twinShot: rank }, stats: { mana: 200, attrs: { agi: 99, dex: 99 } } }]],
        dice: evenDice, foes: 2,
      });
      Object.assign(fight.foes[1], { x: 0, z: 1 });
      const start = fight.now;
      const paid = () => {
        const before = h.mana;
        press(fight, h, 'cast', fight.now, { skill: 'twinShot', held: true });
        expect(h.mana).toBeCloseTo(before - 12);
        const hits = of(run(fight, .2), 'dmg', { s: 'twinShot' });
        expect(hits.length).toBe(rank === 10 ? 4 : 2);
      };
      const withoutRegen = () => h.mana - h.stats.mana * manaRegen(h.classId) * (fight.now - start);
      for (let i = 0; i < 8; i++) paid();
      expect(withoutRegen()).toBeCloseTo(200 - 8 * 12 + 5);
      run(fight, .6);
      paid();
      expect(withoutRegen()).toBeCloseTo(200 - 9 * 12 + 10);
    }
  });

  it('grants neither mana nor a refund timer on a free answer or a missed pair', () => {
    const { fight, h } = duel({
      party: [['archer', { jobLevel: 20, skills: { twinShot: 5 }, stats: { attrs: { agi: 99, dex: 99 } } }]],
      dice: evenDice,
    });
    const start = fight.now;
    h.mana = 30;
    h.answerUntil = start + 1;
    press(fight, h, 'cast', fight.now, { skill: 'twinShot' });
    expect(h.mana).toBe(30);
    expect(of(run(fight, .2), 'dmg', { s: 'twinShot' })).toHaveLength(2);
    press(fight, h, 'cast', fight.now, { skill: 'twinShot', yaw: Math.PI });
    expect(of(run(fight, .2), 'dmg', { s: 'twinShot' })).toHaveLength(0);
    expect(h.mana).toBeCloseTo(18 + h.stats.mana * manaRegen('archer') * (fight.now - start));
    press(fight, h, 'cast', fight.now, { skill: 'twinShot' });
    run(fight, .2);
    expect(h.mana).toBeCloseTo(11 + h.stats.mana * manaRegen('archer') * (fight.now - start));
    press(fight, h, 'cast', fight.now, { skill: 'twinShot', held: true });
    expect(of(run(fight, .2), 'deny', { why: 'mana' })).toHaveLength(1);
  });

  it('repeats paid pairs on hold and leaves Crosswind available on tap', () => {
    const { fight, h } = duel({ party: [['archer', { job: 'sharpshooter', skills: { crosswind: 1 } }]] });
    const fire = held => {
      const before = h.mana;
      press(fight, h, 'cast', fight.now, { skill: 'twinShot', held });
      const cost = before - h.mana;
      const [event] = of(run(fight, h.busyUntil - fight.now), 'cast');
      return [event.s, cost];
    };
    expect(fire(false)).toEqual(['twinShot', 12]);
    expect(fire(true)).toEqual(['twinShot', 12]);
    expect(fire(false)).toEqual(['fletching', 0]);
    expect(fire(false)).toEqual(['lastFeather', 0]);
  });
});

describe('archery and fixed equipment powers', () => {
  it('applies Clear shot at six metres and the physical projectile bonus to both arrows', () => {
    const fire = (distance, geared) => {
      const { fight, h } = equipped('archer', ['en.bow', 'f87.ring']);
      if (!geared) h.mods.ranged = 0;
      h.z = -distance;
      cast(fight, h, 'twinShot');
      const hits = of(run(fight, 1), 'dmg', { s: 'twinShot' });
      expect(hits).toHaveLength(2);
      return sum(hits);
    };
    const near = fire(5, false);
    expect(Math.abs(fire(6, false) - near * 1.12)).toBeLessThan(3);
    expect(Math.abs(fire(8, true) - near * 1.12 * 1.07)).toBeLessThan(3);
  });

  it('uses the equipped signature and the stats on a Mage ring for actual spell timing', () => {
    const s = skillAt('fireball', 1);
    for (const id of ['fo2.ring', 'f20.ring']) {
      const { fight, h } = equipped('mage', [id]);
      cast(fight, h, s.id);
      const [event] = of(run(fight, .1), 'cast', { s: s.id });
      expect(event.ready - event.at).toBeCloseTo(s.cd * (1 - h.stats.cooldown), 2);
      expect(event.hit - event.at).toBeCloseTo(s.wind * (1 - h.stats.castSpeed), 2);
      if (id === 'fo2.ring') expect(event.ready - event.at).toBeLessThan(.95 * s.cd);
      else expect(event.hit - event.at).toBeLessThan(.95 * s.wind);
    }
  });
});
