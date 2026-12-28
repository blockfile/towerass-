import { describe, expect, it } from 'vitest';
import { attackStat, skillAt, skillOf } from '@ascension/shared';
import { cast, duel, evenDice, of, run } from './support/arena.js';

function arena(skills = {}, foes = 1) {
  return duel({ party: [['necromancer', { skills }]], foes, dice: evenDice });
}
const attacks = events => of(events, 'dmg', { s: 'raiseDead' });

describe('Necromancer', () => {
  it('summons without a corpse, follows on reconnect and expires without adding a party member', () => {
    const { fight, foe, h } = arena();
    cast(fight, h, 'raiseDead');
    const hits = attacks(run(fight, 2.25));
    expect(hits).toHaveLength(2);
    expect(hits[0]).toMatchObject({ by: h.id, id: foe.id, e: 'shadow' });
    expect(fight.heroes).toHaveLength(1);
    expect(fight.view('h0').units[0].st).toContainEqual(expect.objectContaining({ s: 'wraith' }));
    fight.setOnline('h0', false);
    expect(attacks(run(fight, 2))).toHaveLength(0);
    fight.setOnline('h0', true);
    expect(attacks(run(fight, .1))).toHaveLength(1);
    run(fight, 7);
    expect(h.statuses.has('wraith')).toBe(false);
    expect(attacks(run(fight, 2))).toHaveLength(0);
  });

  it('respects reach, the boss entrance and a single bond on refresh', () => {
    const { fight, foe, h } = arena();
    foe.boss = true;
    foe.inertUntil = fight.now + 2;
    cast(fight, h, 'raiseDead');
    expect(attacks(run(fight, 1.9))).toHaveLength(0);
    // Both units stay inside the arena while the gap exceeds spirit range.
    h.x = -9;
    foe.x = 9;
    expect(attacks(run(fight, 1))).toHaveLength(0);
    foe.x = 0;
    h.x = 0;
    expect(attacks(run(fight, 1))).toHaveLength(1);
    cast(fight, h, 'raiseDead');
    run(fight, .65);
    expect(attacks(run(fight, 2.4))).toHaveLength(2);
    h.down = true;
    expect(attacks(run(fight, 2))).toHaveLength(0);
  });

  it('prioritizes cursed enemies, switches targets and credits the owner', () => {
    const { fight, h } = arena({}, 2);
    const [near, far] = fight.foes;
    far.def = near.def;
    far.armor = near.armor;
    fight.grant(far, { id: 'cursed', value: .3, time: 5 }, h);
    cast(fight, h, 'raiseDead');
    const [first] = attacks(run(fight, 1));
    expect(first.id).toBe(far.id);
    fight.strip(far, 'cursed');
    const [second] = attacks(run(fight, 1.2));
    expect(second.id).toBe(near.id);
    expect(Math.abs(first.n - second.n * 1.25)).toBeLessThanOrEqual(1);
    expect(h.tally.damage).toBe(first.n + second.n);
  });

  it('uses INT and M.ATK even for poison, and Soul keeper improves only the wraith', () => {
    const summon = (skills, atk, matk) => {
      const { fight, h } = arena(skills);
      Object.assign(h.stats, { atk, matk });
      cast(fight, h, 'raiseDead');
      return attacks(run(fight, 1))[0].n;
    };
    expect(attackStat(skillAt('graveMist'))).toBe('matk');
    expect(attackStat(skillAt('raiseDead'))).toBe('matk');
    const spirit = int => skillOf({ attrs: { int }, skills: { raiseDead: 1 } }, 'raiseDead').aid[0].grant[0].value;
    expect(spirit(99)).toBeGreaterThan(spirit(1));
    const normal = summon({}, 50, 400);
    expect(summon({}, 100, 400)).toBe(normal);
    expect(summon({}, 50, 500)).toBeGreaterThan(normal);
    expect(summon({ soulKeeper: 5 }, 50, 400)).toBeGreaterThan(normal * 1.2);
  });

  it('limits Soul harvest to one mana refund per two seconds across pierced foes', () => {
    function shoot(cursed) {
      const { fight, h } = arena({ soulBolt: 10 }, 2);
      for (const foe of fight.foes) {
        foe.x = 0;
        if (cursed) fight.grant(foe, { id: 'cursed', value: .2, time: 6 }, h);
      }
      cast(fight, h, 'soulBolt');
      h.mana = 0;
      run(fight, .87);
      const first = h.mana;
      cast(fight, h, 'soulBolt');
      h.mana = 0;
      run(fight, .87);
      return { first, second: h.mana, max: h.stats.mana };
    }
    const normal = shoot(false), extra = shoot(true);
    expect(extra.first - normal.first).toBeCloseTo(extra.max * .01);
    expect(extra.second).toBeCloseTo(normal.second);
  });

  it('keeps damage and healing on the released pulses of Soul siphon', () => {
    const { fight, h } = arena({ soulSiphon: 1 }, 3);
    h.hp = h.stats.hp / 2;
    cast(fight, h, 'soulSiphon');
    expect(of(run(fight, .25), 'dmg')).toHaveLength(0);
    expect(of(run(fight, 2.4), 'dmg', { s: 'soulSiphon' }).length).toBeGreaterThanOrEqual(4);
    expect(h.hp - h.stats.hp / 2).toBeCloseTo(h.stats.hp * .012 * 4, -1);
  });
});
