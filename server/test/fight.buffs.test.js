import { describe, expect, it } from 'vitest';
import {
  BUFFS, SKILLS, CLASS_IDS, evasion, moveSpeed, jobBonus, attackRate, classSkills, cooldownSeconds, healingPower, placeOfSkill,
  learnBlock, newSkills, pointsLeft, skillAt, skillBuff, skillOf, spellTiming, startingAttrs, targetedAid, withBoon,
} from '@ascension/shared';
import { buildOf } from '../src/services/characters.js';
import { cast, duel, evenDice, of, run } from './support/arena.js';

const hero = (id, rank = 10) => {
  const { skill } = BUFFS[id];
  return [placeOfSkill(skill).classId, {
    level: 50, jobLevel: 40, attrs: startingAttrs(), skills: { [skill]: Math.min(SKILLS[skill].max, rank) },
    slots: skill === 'steadyGrip' ? [] : [skill],
  }];
};
const use = (fight, h, id) => {
  const skill = BUFFS[id]?.skill ?? id;
  cast(fight, h, skill, targetedAid(skillAt(skill, h.skills[skill])) ? fight.heroes[1] ?? h : undefined);
  return run(fight, Math.max(1, (h.casting?.hit ?? 0) - fight.now + .1));
};

describe('temporary class attributes', () => {
  for (const classId of CLASS_IDS) {
    it(classId + ' keeps the original tree and recovers paid buff points and hotkeys', () => {
      const skills = classSkills(classId);
      expect(skills).toHaveLength(15);
      const ids = Object.keys(BUFFS).filter(id => skills.includes(BUFFS[id].skill));
      expect(ids.map(id => BUFFS[id].party)).toEqual(expect.arrayContaining([false, true]));
      const c = { classId, level: 50, jobLevel: 40, skills: newSkills(classId) };
      const starter = Object.keys(c.skills)[1];
      c.skills[starter] = 3;
      const slots = [ids[0], starter, ids[1]];
      const old = { ...c, skills: { ...c.skills, ...Object.fromEntries(ids.map(id => [id, 5])) }, slots, keySets: [{ slots }] };
      const build = buildOf(old);
      expect(build.skills).toEqual(c.skills);
      expect(build.slots).toEqual([null, starter]);
      expect(build.keySets[0].slots).toEqual(build.slots);
      expect(pointsLeft(build)).toBe(pointsLeft(c));
      expect(pointsLeft(build) - pointsLeft(old)).toBe(5 * ids.length);
      for (const id of ids) expect(learnBlock(build, id)).toBe('class');
    });
  }

  it('an invalid party target grants no bonus', () => {
    const { fight } = duel({ party: [hero('hawkFocus'), hero('astralLink')] });
    cast(fight, fight.heroes[1], 'spellweave', { x: 7, z: 9 });
    expect(of(run(fight, 1), 'stats')).toHaveLength(0);
  });

  const shooter = ['archer', {
    level: 95, jobLevel: 70, job: 'sharpshooter', attrs: startingAttrs(), skills: { longDraw: 10, lanceBolt: 5, horizonShot: 10 },
    slots: [null, null, 'horizonShot', 'lanceBolt', 'longDraw'],
  }];
  it('Concentration and Wind Walker cast without targets, attacks or ammunition costs', () => {
    const { fight, h } = duel({ party: [shooter, 'mage', 'warrior', 'cleric'], dice: evenDice });
    const [, far, down, offline] = fight.heroes;
    far.x = 40;
    down.down = true;
    offline.online = false;
    Object.assign(h, { quiver: 'fire', arrows: { fire: 10 } });
    const { dex, agi } = h.attrs;
    const first = use(fight, h, 'longDraw');
    expect(h.attrs).toMatchObject({ dex: dex + 14, agi: agi + 14 });
    expect(far.statuses.has('hawkFocus')).toBe(false);
    const both = first.concat(use(fight, h, 'lanceBolt'));
    expect(of(both, 'deny')).toHaveLength(0);
    expect(of(both, 'dmg')).toHaveLength(0);
    expect(h.arrows.fire).toBe(10);
    expect(fight.heroes.map(o => o.statuses.has('windWalker'))).toEqual([true, true, false, false]);
    const wind = far.statuses.get('windWalker').value;
    expect(moveSpeed(far.stats, 0, 0, wind)).toBeCloseTo(moveSpeed(far.stats) * 1.2);
    expect(moveSpeed(far.stats, .3, 0, wind)).toBe(moveSpeed(far.stats, .3));
    expect(evasion(far.attrs, wind)).toBeCloseTo(evasion(far.attrs) + .05);
    run(fight, 9);
    expect(h.statuses.has('hawkFocus')).toBe(false);
    expect(far.statuses.has('windWalker')).toBe(false);
  });

  it('Beyond the horizon spends one arrow and checks the finish threshold per pierced target', () => {
    const { fight, h, foe } = duel({ party: [shooter], foes: 2, dice: evenDice });
    Object.assign(h, { quiver: 'fire', arrows: { fire: 10 } });
    // Give both targets the same elemental resistance to isolate the HP threshold.
    const low = Object.assign(fight.foes[1], { x: 0, z: 2, hp: 2e8, def: foe.def });
    foe.hp = 2.5e8;
    cast(fight, h, 'horizonShot');
    expect(h.casting).toBeTruthy();
    const hits = of(run(fight, 4), 'dmg', { s: 'horizonShot' });
    expect(hits.map(e => e.id)).toEqual([foe.id, low.id]);
    expect(hits[1].n / hits[0].n).toBeCloseTo(1.25, 2);
    expect(h.arrows.fire).toBe(9);
  });

  for (const [id, b] of Object.entries(BUFFS)) {
    it(id + ' reaches the intended heroes, survives reconnect and expires cleanly', () => {
      const { fight, h } = duel({ party: [hero(id), ...Array(7).fill(['cleric', { attrs: startingAttrs() }])] });
      const all = fight.heroes;
      const base = all.map(o => o.stats);
      const original = structuredClone(base);
      all[4].x = 40;
      all[6].down = true;
      all[7].online = false;
      if (b.skill === 'fury') fight.give(h,'spiritOrbs',{ value:5, until:fight.now+30, h });
      const bonus = skillBuff(skillAt(b.skill, SKILLS[b.skill].max));
      const events = b.skill === 'steadyGrip'
        ? Array.from({ length: 3 }, () => use(fight, h, 'quickArrow')).flat()
        : use(fight, h, id);
      expect(of(events, 'stats')).toHaveLength(b.party ? 6 : 1);
      for (const [i, o] of all.entries()) {
        const got = !i || (b.party && i < 6);
        expect(o.statuses.has(id)).toBe(got);
        const attrs = { ...base[i].attrs };
        if (got) for (const k of b.attrs) attrs[k] += bonus.value;
        expect(o.attrs).toEqual(attrs);
        const view = fight.view(o.characterId).me;
        expect(view.stats.attrs).toEqual(attrs);
        expect(view.baseAttrs).toEqual(original[i].attrs);
        expect(view.jobBonus).toEqual(jobBonus(o.classId, i === 0 ? 40 : 0));
      }
      expect(base).toEqual(original);
      run(fight, bonus.time);
      for (const [i, o] of all.entries()) expect(o.stats).toBe(base[i]);
    });
  }

  it('updates cached damage, healing, ASPD, cast speed, defense and resources without changing the build', () => {
    const { fight, h } = duel({ party: [hero('hawkFocus')] });
    const base = h.stats;
    const normal = skillOf(h, 'quickArrow', 1);
    const boost = id => fight.grant(h, skillBuff(skillAt(BUFFS[id].skill, 10)), h);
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
    expect(h.statuses.has('quiverRhythm')).toBe(false);
    for (const [id, n] of [['quickArrow', 1], ['twinShot', 2], ['quickArrow', 1], ['quickArrow', 2], ['quickArrow', 1]]) {
      const events = use(fight, h, id);
      expect(of(events, 'shots', { by: h.id })[0].list).toHaveLength(n);
      expect(of(events, 'dmg', { by: h.id })).toHaveLength(n);
    }
  });
});
