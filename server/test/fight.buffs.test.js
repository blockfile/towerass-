import { describe, expect, it } from 'vitest';
import {
  BUFFS, CLASS_IDS, attackRate, classBuffs, classSkills, cooldownSeconds, healingPower,
  learnBlock, newSkills, pointsLeft, skillAt, skillOf, spellTiming, startingAttrs, targetedAid, withBoon,
} from '@ascension/shared';
import { cast, duel, evenDice, of, run } from './support/arena.js';

const hero = (id, rank = 5) => [BUFFS[id].classId, {
  level: 50, jobLevel: 40, attrs: startingAttrs(), skills: { [id]: rank }, slots: [id],
}];
const use = (fight, h, id) => {
  cast(fight, h, id);
  return run(fight, .5);
};

describe('temporary class attributes', () => {
  for (const classId of CLASS_IDS) {
    it(classId + ' can train self and party buffs using the shared pool', () => {
      const ids = classBuffs(classId);
      expect(ids.map(id => BUFFS[id].party)).toEqual(expect.arrayContaining([false, true]));
      for (const id of ids) {
        const { opens } = BUFFS[id];
        const c = { classId, jobLevel: opens, level: 50, skills: newSkills(classId) };
        expect(classSkills(classId)).toContain(id);
        expect(learnBlock({ ...c, classId: classId === 'mage' ? 'bard' : 'mage' }, id)).toBe('class');
        expect(learnBlock({ ...c, jobLevel: opens - 1 }, id)).toBe('level');
        expect(learnBlock(c, id)).toBeNull();
        const budget = pointsLeft(c);
        c.skills[id] = 5;
        expect(pointsLeft(c)).toBe(budget - 5);
        expect(learnBlock(c, id)).toBe('max');
      }
    });
  }

  for (const [id, b] of Object.entries(BUFFS)) {
    it(id + ' reaches the intended heroes, survives reconnect and expires cleanly', () => {
      const { fight, h } = duel({ party: [hero(id), ...Array(7).fill(['cleric', { attrs: startingAttrs() }])] });
      const all = fight.heroes;
      const base = all.map(o => o.stats);
      const original = structuredClone(base);
      all[4].x = 40;
      all[6].down = true;
      all[7].online = false;
      const s = skillAt(id, 5);
      expect(targetedAid(s)).toBeFalsy();
      const events = use(fight, h, id);
      expect(of(events, 'stats')).toHaveLength(b.party ? 6 : 1);
      for (const [i, o] of all.entries()) {
        const got = !i || (b.party && i < 6);
        expect(o.statuses.has(id)).toBe(got);
        const attrs = { ...base[i].attrs };
        if (got) for (const k of b.attrs) attrs[k] += s.aid[0].grant[0].value;
        expect(o.attrs).toEqual(attrs);
        expect(fight.view(o.characterId).me.stats.attrs).toEqual(attrs);
      }
      expect(base).toEqual(original);
      run(fight, s.aid[0].grant[0].time);
      for (const [i, o] of all.entries()) expect(o.stats).toBe(base[i]);
    });
  }

  it('updates cached damage, healing, ASPD, cast speed, defense and resources without changing the build', () => {
    const { fight, h } = duel({ party: [hero('hawkFocus')] });
    const base = h.stats;
    const normal = skillOf(h, 'quickArrow', 1);
    const boost = id => fight.grant(h, skillAt(id, 5).aid[0].grant[0], h);
    h.hp = base.hp * .33;
    h.mana = base.mana * .67;
    boost('hawkFocus');
    expect(skillOf(h, 'quickArrow', 1).power).toBeGreaterThan(normal.power);
    expect(spellTiming(skillAt('fireball'), h.stats).wind).toBeLessThan(spellTiming(skillAt('fireball'), base).wind);
    expect(attackRate('archer', h.stats)).toBeGreaterThan(attackRate('archer', base));
    expect(cooldownSeconds(skillAt('fireball'), h.stats)).toBeLessThan(cooldownSeconds(skillAt('fireball'), base));
    for (const id of ['sanctuaryBell', 'astralLink', 'blackClover', 'warCry', 'trailWind']) boost(id);
    for (const k of ['def', 'hp', 'mana', 'crit', 'critDmg']) expect(h.stats[k]).toBeGreaterThan(base[k]);
    expect(healingPower(h.attrs)).toBeGreaterThan(healingPower(base.attrs));
    expect(h.attrs.agi).toBe(base.attrs.agi + 14 + 12);
    expect(h.hp / h.stats.hp).toBeCloseTo(.33);
    expect(h.mana / h.stats.mana).toBeCloseTo(.67);
    for (const id of h.statuses.keys()) fight.strip(h, id);
    expect(h.stats).toBe(base);
    expect(h.hp).toBeCloseTo(base.hp * .33);
    expect(h.mana).toBeCloseTo(base.mana * .67);
    expect(skillOf(h, 'quickArrow', 1)).toEqual(normal);
  });

  it('keeps permanent dungeon boons when a temporary buff expires', () => {
    const { fight, h } = duel({ party: [hero('ironRoots')] });
    const base = h.stats;
    use(fight, h, 'ironRoots');
    h.hp = h.stats.hp - 100;
    for (const sign of ['heart', 'sword']) fight.refreshStats(h, withBoon(h.unbuffed, sign, 1));
    expect(h.hp).toBeCloseTo(h.stats.hp - 100);
    expect(h.stats.def).toBeGreaterThan(base.def);
    fight.strip(h, 'ironRoots');
    expect(h.stats).toEqual(withBoon(withBoon(base, 'heart', 1), 'sword', 1));
  });

  it('duplicate party casts refresh at equal rank and cannot stack or replace a stronger cast', () => {
    const { fight, h } = duel({ party: [hero('trailWind'), hero('trailWind', 1)] });
    const agi = h.attrs.agi;
    use(fight, h, 'trailWind');
    const before = h.statuses.get('trailWind');
    use(fight, fight.heroes[1], 'trailWind');
    expect(h.statuses.get('trailWind')).toBe(before);
    use(fight, h, 'trailWind');
    expect(h.statuses.get('trailWind').until).toBeGreaterThan(before.until);
    expect(h.attrs.agi).toBe(agi + 12);
    fight.fall(h);
    expect(h.attrs.agi).toBe(agi);
  });

  it('Quiver rhythm adds a real projectile to every third basic attack and leaves Twin shot alone', () => {
    const archer = hero('quiverRhythm');
    archer[1].skills.twinShot = 1;
    archer[1].slots.push('twinShot');
    const { fight, h } = duel({ party: [archer], dice: evenDice });
    use(fight, h, 'quiverRhythm');
    for (const [id, n] of [['quickArrow', 1], ['twinShot', 2], ['quickArrow', 1], ['quickArrow', 2], ['quickArrow', 1]]) {
      const events = use(fight, h, id);
      expect(of(events, 'shots', { by: h.id })[0].list).toHaveLength(n);
      expect(of(events, 'dmg', { by: h.id })).toHaveLength(n);
    }
  });
});
