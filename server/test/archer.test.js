import { describe, expect, it } from 'vitest';
import { heroStats, makeItem, modsOf, skillAt } from '@ascension/shared';
import { cast, duel, evenDice, of, run, sum } from './support/arena.js';

function equipped(classId, ids, skills = {}) {
  const items = ids.map(templateId => makeItem({ templateId, rarity: 'legendary', level: 65 }));
  const stats = heroStats({ classId, level: 65, items, skills });
  const d = duel({ party: [[classId, { level: 65, skills, stats }]], dice: evenDice });
  d.h.mods = modsOf(skills, items);
  return d;
}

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
