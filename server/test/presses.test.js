import { describe, expect, it } from 'vitest';
import { CLASSES, CLASS_IDS, PARRY, TICK, givesWay, spellTiming, skillAt } from '@ascension/shared';
import { BLOW, basicOf, duel, evenDice, of, press, run, throwBlow, until } from './support/arena.js';

// Pressing a skill in the middle of a basic blow: it begins as soon as the blow has landed, and nobody gets more done.

/** One strong skill of each class that needs nothing but an enemy. */
const SKILL = { warrior: 'rend', assassin: 'rupture', mage: 'icelance', cleric: 'radiance', bard: 'dissonance', archer: 'pinningShot', monk: 'risingPalm', necromancer: 'boneLance' };
const ready = (classId) => {
  const d = duel({ party: [[classId, { skills: { [SKILL[classId]]: 1 } }]], dice: evenDice });
  d.h.mana = d.h.stats.mana = 1e6;
  return d;
};
const ask = ({ fight, h }, skill, at = fight.now) => press(fight, h, 'cast', at, { skill, tx: 0, tz: 0, yaw: Math.atan2(-h.x, -h.z) });

describe.each(CLASS_IDS)('a skill of the %s pressed during a basic blow', (classId) => {
  const basic = CLASSES[classId].basic;
  const s = skillAt(basic);
  const next = skillAt(SKILL[classId], 1);

  it('begins at most 0.22 s after the blow began, when it has landed, and the blow still counts', () => {
    const d = ready(classId);
    const timing = spellTiming(s, d.h.stats);
    const t = d.fight.now;
    ask(d, basic);
    const open = t + givesWay(s, timing.wind);
    expect(open - t).toBeLessThanOrEqual(0.22);
    expect(open).toBeGreaterThan(t + timing.wind);
    const events = until(d.fight, open);
    ask(d, next.id, open);
    ask(d, basic, open);
    events.push(...run(d.fight, 0.5));
    expect(of(events, 'cast').map((e) => e.s)).toEqual([basic, next.id]);
    expect(of(events, 'deny').map((e) => [e.what, e.why])).toEqual([[basic, 'busy']]);
    expect(of(events, 'dmg', { s: basic })).toHaveLength(s.hits);
  });

  it('waits until the blow has landed', () => {
    const d = ready(classId);
    ask(d, basic);
    ask(d, next.id, d.fight.now + s.wind * 0.3);
    expect(of(run(d.fight, 0.3), 'deny').map((e) => e.why)).toEqual(['busy']);
  });

  it('adds what was left of the blow to its own time', () => {
    const d = ready(classId);
    const timing = spellTiming(s, d.h.stats);
    const t = d.fight.now;
    ask(d, basic);
    until(d.fight, t + givesWay(s, timing.wind));
    ask(d, next.id, t + givesWay(s, timing.wind));
    expect(d.h.busyUntil).toBeCloseTo(t + timing.dur + spellTiming(next, d.h.stats).dur, 6);
  });
});

describe('a client that sends everything early', () => {
  /** What gets done in 20 s when every step asks for a skill and a blow, `ahead` of the time, or only once the hero is free. */
  const play = (classId, ahead, patient, skills = [SKILL[classId], basicOf({ classId })]) => {
    const d = ready(classId);
    const end = d.fight.now + 20;
    const count = {};
    while (d.fight.now < end) {
      for (const id of skills) if (!patient || d.fight.now >= d.h.busyUntil) ask(d, id, d.fight.now + ahead);
      for (const e of of(d.fight.step(d.fight.now + TICK), 'cast')) count[e.s] = (count[e.s] ?? 0) + 1;
    }
    return count;
  };
  it.each(CLASS_IDS)('gets no more blows and skills done than one that waits (%s)', (classId) => {
    const basic = CLASSES[classId].basic;
    const { stats } = ready(classId).h;
    const duration = id => spellTiming(skillAt(id, 1), stats).dur;
    for (const ahead of [0, 0.05, 0.1, 5]) {
      const only = play(classId, ahead, false, [basic])[basic];
      expect(only).toBeLessThanOrEqual(Math.ceil(20.2 / duration(basic)) + 1);
      const both = play(classId, ahead, false);
      const busy = Object.entries(both).reduce((sum, [id, n]) => sum + n * duration(id), 0);
      expect(busy).toBeLessThanOrEqual(20.2 + 2 * duration(basic));
    }
  });
});

it('a refusal says when the hero is really free, so that the client does not wait for a blow that never was', () => {
  const d = ready('warrior');
  const t = d.fight.now;
  ask(d, 'strike');
  run(d.fight, 0.2);
  ask(d, 'strike');
  expect(of(run(d.fight, TICK), 'deny')[0]).toMatchObject({ what: 'strike', why: 'busy', busy: expect.closeTo(t + spellTiming(skillAt('strike'), d.h.stats).dur, 2) });
});

describe('a parry', () => {
  it('that met nothing is not cut short by a skill, also when it was pressed during a blow', () => {
    const d = ready('warrior');
    const t = d.fight.now;
    ask(d, 'strike');
    until(d.fight, t + 0.1);
    press(d.fight, d.h, 'parry', t + 0.1);
    until(d.fight, t + 0.3);
    ask(d, 'rend', t + 0.3);
    expect(of(run(d.fight, TICK), 'deny').map((e) => e.why)).toEqual(['busy']);
    until(d.fight, t + 0.1 + PARRY.recover);
    ask(d, 'rend');
    expect(of(run(d.fight, TICK), 'cast')).toHaveLength(1);
  });

  it('that met a blow leaves the hero free after the time both sides know', () => {
    const d = ready('warrior');
    const b = throwBlow(d, { ...BLOW, parry: true });
    until(d.fight, b.flash + 0.2);
    press(d.fight, d.h, 'parry', b.flash + 0.2);
    ask(d, 'strike', b.flash + 0.2 + PARRY.free);
    const events = run(d.fight, 0.1);
    expect(of(events, 'parried')).toHaveLength(1);
    expect(of(events, 'deny')).toEqual([]);
    expect(of(events, 'cast')).toHaveLength(1);
  });
});
