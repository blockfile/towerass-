import { describe, expect, it } from 'vitest';
import { skillAt } from '@ascension/shared';
import { cast, duel, evenDice, of, run, sum } from './support/arena.js';

const setup = (classId, skills, foes = 1) => duel({
  party: [[classId, { skills, stats: { atk: 100, matk: 250, crit: 0 } }]], dice: evenDice, foes,
});

describe('attack source in combat', () => {
  it('allows direct spells to crit while ongoing burn keeps its regular damage', () => {
    const { fight, h } = setup('mage', {});
    h.stats.crit = 100;
    h.stats.critDmg = 180;
    cast(fight, h, 'fireball');
    const events = run(fight, 2);
    expect(of(events, 'dmg', { s: 'fireball' })[0]).toMatchObject({ n: 900, crit: 1 });
    const burn = of(events, 'dmg', { dot: 'burn' })[0];
    expect(burn.n).toBe(90);
    expect(burn.crit).toBeUndefined();
  });

  it('adds high M.ATK to both the critical hit and the non-critical burn, without amplifying wards', () => {
    const { fight, h } = setup('mage', { manaWard: 1 });
    Object.assign(h.stats, { matk: 1200, crit: 100, critDmg: 180 });
    cast(fight, h, 'fireball');
    const events = run(fight, 2);
    expect(of(events, 'dmg', { s: 'fireball' })[0]).toMatchObject({ n: 6720, crit: 1 });
    expect(of(events, 'dmg', { dot: 'burn' })[0].n).toBe(864);
    cast(fight, h, 'manaWard');
    run(fight, .5);
    expect(h.shield).toBeCloseTo(1200 * skillAt('manaWard').aid[0].shield.power);
  });

  it('scales mage wards with the magic attack supplied by staves', () => {
    const { fight, h } = setup('mage', { manaWard: 1 });
    cast(fight, h, 'manaWard');
    run(fight, .5);
    expect(h.shield).toBeCloseTo(250 * skillAt('manaWard').aid[0].shield.power);
  });

  it('uses M.ATK once for the fireball and once per burn tick', () => {
    const { fight, h, foe } = setup('mage', {});
    cast(fight, h, 'fireball');
    const events = run(fight, 2);
    expect(sum(of(events, 'dmg', { s: 'fireball' }))).toBe(500);
    expect(foe.statuses.get('burn').dps).toBeCloseTo(90);
    expect(sum(of(events, 'dmg', { dot: 'burn' }))).toBe(90);
  });

  it('does not increase physical hits or poison with a higher M.ATK', () => {
    const { fight, h, foe } = setup('assassin', { venomBlade: 1 });
    cast(fight, h, 'venomBlade');
    const events = run(fight, 2);
    expect(sum(of(events, 'dmg', { s: 'venomBlade' }))).toBe(120);
    expect(foe.statuses.get('poison').dps).toBeCloseTo(36);
  });

  it('uses the magical impact for secondary damage even when enemies are outside the weapon arc', () => {
    const { fight, h, foe } = setup('cleric', { judgement: 1 }, 2);
    fight.foes[1].x = 4;
    fight.give(foe, 'wet', { until: fight.now + 3 });
    cast(fight, h, 'judgement');
    const splash = of(run(fight, 1), 'dmg', { c: 'prism' });
    expect(sum(splash)).toBe(Math.round(250 * skillAt('judgement').power * .4));
  });

  it('uses magic attack for a curse and caster INT for healing', () => {
    const { fight, h, foe } = setup('cleric', { judgement: 1, mend: 1 });
    cast(fight, h, 'judgement');
    run(fight, 1);
    const before = foe.hp;
    foe.bittenAt = -99;
    fight.biteBack(foe);
    expect(before - foe.hp).toBe(75);
    h.hp = 1;
    h.attrs = { int: 15 };
    fight.aid(h, { who: 'self', heal: { power: .5 } }, [h]);
    expect(h.hp).toBe(46);
  });
});
