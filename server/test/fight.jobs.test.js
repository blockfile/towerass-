import { describe, expect, it } from 'vitest';
import { LOANS, SKILLS, SUPERIOR, jobSkills, isActive, lent, placeOfSkill, startingAttrs } from '@ascension/shared';
import { cast, duel, evenDice, of, press, run, throwBlow } from './support/arena.js';

const setup = (j, skills, slots = Object.keys(skills)) => duel({
  party: [[j.classId, { job: j.id, jobLevel: 70, level: 95, attrs: startingAttrs(), skills, slots }], 'cleric', ...(skills.stormwall ? ['mage'] : [])],
  foes: 3, dice: evenDice,
});
const healthy = (fight) => {
  for (const u of [...fight.heroes, ...fight.foes]) {
    for (const k of ['x', 'z', 'hp']) expect(Number.isFinite(u[k]), k).toBe(true);
    for (const v of u.statuses.values()) expect(Number.isFinite(v.until)).toBe(true);
  }
  expect(JSON.stringify(fight.view('h0'))).not.toContain('NaN');
};

describe('the ten superior jobs', () => {
  for (const j of Object.values(SUPERIOR)) {
    it(j.name + ' chains on the root key and never moves it', () => {
      const { of: key, steps } = SKILLS[j.chain];
      const { fight, h } = setup(j, { [key]: 5, [j.chain]: 10 }, [null, null, key]);
      expect(fight.view(h.characterId).me.keys).toEqual([h.basic, null, null, key]);
      cast(fight, h, key, fight.heroes[1]);
      expect(of(run(fight, Math.max(1, h.busyUntil - fight.now)), 'cast')[0].s).toBe(key);
      const ready = h.ready[key];
      for (const part of steps) {
        h.mana = 0;
        expect(fight.view(h.characterId).me.freeCasts[key]).toMatchObject({ id: part, kind: 'chain' });
        press(fight, h, 'cast', fight.now, { skill: key, tx: 0, tz: 0, allyId: 2 });
        expect(of(run(fight, 0.85), 'cast')[0]).toMatchObject({ s: part, l: 10 });
        expect(h.ready[key]).toBe(ready);
      }
      expect(fight.view(h.characterId).me.freeCasts[key]).toBeUndefined();
      expect(h.chain).toBeNull();
      healthy(fight);
    });
    it(j.name + ' gives one answer after a perfect dodge, then waits', () => {
      const key = j.answer.skill;
      const { fight, h } = setup(j, { [key]: 5 });
      h.mana = 0;
      h.ready[key] = 14;
      fight.reward(h, 'dodge', true);
      expect(fight.view(h.characterId).me.freeCasts[key].kind).toBe('answer');
      press(fight, h, 'cast', fight.now, { skill: key, allyId: 2 });
      expect(of(run(fight, 0.7), 'cast')[0].s).toBe(key);
      expect(h.ready[key]).toBe(14);
      fight.reward(h, 'dodge', true);
      expect(fight.view(h.characterId).me.freeCasts[key]).toBeUndefined();
      healthy(fight);
    });
    for (const id of jobSkills(j.id).filter(id => id !== j.chain)) {
      it(j.name + ' uses ' + id, () => {
        const { fight, h } = setup(j, { [id]: SKILLS[id].max });
        if (isActive(id)) {
          if (SKILLS[id].mirror) fight.reward(h, 'parry', true);
          cast(fight, h, id, SKILLS[id].kind === 'aid' ? fight.heroes[1] : undefined);
          const events = run(fight, 0.7);
          expect(of(events, 'deny')).toEqual([]);
          expect(of(events, 'cast')[0].s).toBe(id);
          if (SKILLS[id].again) {
            expect(fight.view(h.characterId).me.freeCasts[id].kind).toBe('repeat');
            press(fight, h, 'cast', fight.now, { skill: id, ...(SKILLS[id].linkWindow && { allyId: fight.heroes[2].id }) });
            expect(of(run(fight, 0.75), 'cast')[0].s).toBe(id);
          }
        } else expect(Object.keys(SKILLS[id].mods).every((k) => h.mods[k] > 0)).toBe(true);
        run(fight, 9);
        healthy(fight);
      });
    }
  }
});

it('all fifteen borrowed skills work for other classes, including self-only Purify', () => {
  for (const root of Object.keys(LOANS)) {
    const key = lent(root);
    const classId = placeOfSkill(root).classId === 'mage' ? 'warrior' : 'mage';
    const { fight, h } = duel({ party: [[classId, { level: 60, skills: { [key]: 5 }, slots: [key] }]] });
    cast(fight, h, key);
    expect(of(run(fight, 2), 'cast')[0]).toMatchObject({ s: key, l: 5 });
    healthy(fight);
  }
});


it('shows five coals before a fire skill burns its caster', () => {
  const { fight, h } = setup(SUPERIOR.stormcaller, { whiteHeat: 3, fireball: 5 });
  for (let i = 0; i < 5; i++) {
    cast(fight, h, 'fireball');
    run(fight, h.casting.hit - fight.now + .1);
  }
  expect(h.statuses.has('overheat')).toBe(true);
  expect(h.heat).toBe(5);
  const hp = h.hp;
  cast(fight, h, 'fireball');
  expect(h.hp).toBe(hp);
  run(fight, h.casting.hit - fight.now + .1); // Heat is spent only on release.
  expect(h.hp).toBeLessThan(hp);
  expect(h.heat).toBe(0);
  expect(h.statuses.has('overheat')).toBe(false);
});

it('clears a banner field when its owner pulls it up', () => {
  const { fight, h } = setup(SUPERIOR.holdfast, { standard: 5 });
  cast(fight, h, 'standard');
  run(fight, 0.7);
  const field = fight.fields.find((f) => f.skill.id === 'standard');
  expect(field).toBeTruthy();
  press(fight, h, 'cast', fight.now, { skill: 'standard' });
  expect(of(run(fight, 0.7), 'fieldEnd').some((e) => e.id === field.id)).toBe(true);
  expect(fight.fields.includes(field)).toBe(false);
});

it('delays a blow and sends its corrected warning to everybody', () => {
  const arena = setup(SUPERIOR.gravesinger, { rest: 5 });
  const { fight, h } = arena;
  const b = throwBlow(arena);
  const original = b.hit;
  cast(fight, h, 'rest', h);
  const events = run(fight, 0.15);
  expect(b.hit).toBeCloseTo(original + 0.7);
  expect(of(events, 'cancel').some((e) => e.ids.includes(b.id))).toBe(true);
  expect(of(events, 'warn').at(-1).hit).toBeCloseTo(b.hit);
});

it('splits healing once per ally link without feeding it back to its caster', () => {
  const { fight, h } = setup(SUPERIOR.wellkeeper, { threadOfLight: 5 });
  const other = fight.heroes[1];
  cast(fight, h, 'threadOfLight', other);
  h.hp = other.hp = 10;
  fight.heal(h, 40, h);
  expect(h.hp).toBe(50);
  expect(other.hp).toBe(30);
  fight.heal(other, 20);
  expect(h.hp).toBe(60);
  expect(other.hp).toBe(50);
});
