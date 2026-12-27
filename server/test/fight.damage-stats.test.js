import { expect, it } from 'vitest';
import { FOCUS, skillAt } from '@ascension/shared';
import { BLOW, cast, duel, evenDice, of, press, run, throwBlow, until } from './support/arena.js';

const attrs = { str: 20, agi: 90, int: 50, dex: 80, luk: 1 };

it('Vitality raises starting HP and reduces an identical hit and its poison damage', () => {
  const takeHit = (vit) => {
    const { fight, h, foe } = duel({ party: [['mage', { level: 20, jobLevel: 1, attrs: { vit } }]], dice: evenDice });
    const hp = h.hp;
    fight.hurt(h, 1, foe, fight.now, { id: 'poison', time: 4, power: 0.06 });
    return { hp, damage: hp - h.hp, poison: h.statuses.get('poison').dps };
  };
  const base = takeHit(1), trained = takeHit(40);
  expect(trained.hp).toBeGreaterThan(base.hp);
  expect(trained.damage).toBeLessThan(base.damage);
  expect(trained.poison).toBeLessThan(base.poison);
});

it.each([
  ['warrior', 'strike', 1.12],
  ['assassin', 'numbingDart', 1.48],
  ['mage', 'arcaneBolt', 1.30],
  ['mage', 'fireball', 1.30],
])('%s deals the damage shown for %s, with one attribute bonus', (classId, id, factor) => {
  const { fight, h } = duel({ party: [[classId, { attrs, jobLevel: 1, skills: { [id]: 1 } }]], dice: evenDice });
  cast(fight, h, id);
  const hit = of(run(fight, 2), 'dmg', { s: id });
  expect(hit).toHaveLength(1);
  expect(hit[0].n).toBe(Math.round(h.stats.atk * skillAt(id).power * factor));
});

it('Riposte scales its parry damage once with strength, before Focus', () => {
  const d = duel({ party: [['warrior', { attrs, jobLevel: 1, skills: { riposte: 5 } }]], dice: evenDice });
  const blow = throwBlow(d, { ...BLOW, parry: true });
  until(d.fight, blow.flash + 0.1);
  press(d.fight, d.h, 'parry', blow.flash + 0.1);
  const damage = Math.round(d.h.stats.atk * 2 * 1.12 * (1 + FOCUS.bonus));
  expect(of(run(d.fight, 0.1), 'dmg', { s: 'riposte' })[0].n).toBe(damage);
});
