import { describe, expect, it } from 'vitest';
import { placeOfSkill, skillAt } from '@ascension/shared';
import { cast, duel, evenDice, of, run } from './support/arena.js';

const pairs = [
  ['rend', 'whirlwind'], ['skysplitter', 'executioner'],
  ['numbingDart', 'thousandStings'], ['numbingDart', 'lampOil'],
  ['fireball', 'arcLightning'], ['frostNova', 'mirrorCut'],
  ['daybreak', 'radiance'], ['judgement', 'noonfall'],
  ['shatterpoint', 'requiem'], ['dirgeOfDoubt', 'swordDance'],
];

function arena(first, next, foes = 1) {
  const { classId, job } = placeOfSkill(next);
  const skills = { [first]: 1, [next]: 1 };
  return duel({ party: [[classId, { level: 60, jobLevel: 60, job, skills, stats: { crit: 0 } }]], dice: evenDice, foes });
}

describe('critical combinations on a target', () => {
  it.each(pairs)('%s into %s guarantees critical hits only after setup', (first, next) => {
    const { fight, foe, h } = arena(first, next);
    const use = (id) => {
      cast(fight, h, id);
      const events = run(fight, 2.8);
      expect(of(events, 'deny')).toEqual([]);
      return of(events, 'dmg', { id: foe.id, s: id }).filter((e) => !e.dot && !e.c);
    };
    const plain = use(next);
    expect(plain.length).toBeGreaterThan(0);
    expect(plain.some((e) => e.crit)).toBe(false);
    run(fight, 12);
    use(first);
    expect(foe.statuses.has(skillAt(next).critIf)).toBe(true);
    const combo = use(next);
    expect(combo.length).toBeGreaterThanOrEqual(skillAt(next).hits);
    expect(combo.every((e) => e.crit === 1)).toBe(true);
    expect(combo[0].n).toBeGreaterThan(plain[0].n);
  });

  it('a consumed mark covers all five waves but only on the foe it marked', () => {
    const { fight, foe, h } = arena('shatterpoint', 'requiem', 2);
    fight.foes[1].x = 4; // Clear of the line but inside the waves.
    cast(fight, h, 'shatterpoint');
    run(fight, 1);
    cast(fight, h, 'requiem');
    const events = run(fight, 3);
    expect(foe.statuses.has('mark')).toBe(false);
    for (const target of fight.foes) {
      const waves = of(events, 'dmg', { id: target.id, s: 'requiem' });
      expect(waves).toHaveLength(5);
      expect(waves.every((e) => !!e.crit === (target === foe))).toBe(true);
    }
    cast(fight, h, 'requiem');
    expect(of(run(fight, 3), 'dmg', { s: 'requiem' }).some((e) => e.crit)).toBe(false);
  });

  it('expired burn gives no bonus', () => {
    const { fight, h } = arena('fireball', 'arcLightning');
    cast(fight, h, 'fireball');
    run(fight, 6);
    cast(fight, h, 'arcLightning');
    expect(of(run(fight, 1), 'dmg', { s: 'arcLightning' }).map((e) => !!e.crit)).toEqual([false]);
  });
});

it('Mend heals a regenerating ally for 25% more without ending Renewal', () => {
  const { fight, h } = duel({ party: [['cleric', { skills: { renewal: 1, mend: 1 } }], 'warrior'] });
  const ally = fight.heroes[1];
  ally.hp /= 2;
  const heal = () => {
    cast(fight, h, 'mend', ally);
    return of(run(fight, 0.4), 'heal', { id: ally.id })[0].n;
  };
  const plain = heal();
  cast(fight, h, 'renewal', ally);
  run(fight, 0.5);
  const boosted = heal();
  expect(ally.statuses.has('regen')).toBe(true);
  expect(Math.abs(boosted - plain * 1.25)).toBeLessThanOrEqual(1);
});
