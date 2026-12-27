import { describe, expect, it } from 'vitest';
import { skillAt } from '@ascension/shared';
import { duel, evenDice, of, press, run } from './support/arena.js';

// The centre catches several knives. Each flank catches two, outside the smoke and a few ticks later.
// A visible ally keeps enemies from searching while the assassin is hidden.
function setup(rank, job, extra = {}) {
  const skills = { smokeVeil: 1, fanOfKnives: rank, ...extra };
  const assassin = { level: 55, job, jobLevel: job ? 60 : 30, skills, stats: { crit: 0 } };
  const { fight, h } = duel({ party: [['assassin', assassin], 'cleric'], foes: 3, dice: evenDice });
  const [centre, left, right] = fight.foes;
  Object.assign(centre, { z: 0.7 });
  Object.assign(left, { x: -3.2, z: 4.4, radius: 0.95 });
  Object.assign(right, { x: 3.2, z: 4.4, radius: 0.95 });
  function use(skill, seconds = 0.4) {
    press(fight, h, 'cast', fight.now, { skill, tx: centre.x, tz: centre.z });
    const events = run(fight, seconds);
    expect(of(events, 'deny')).toEqual([]);
    expect(of(events, 'cast', { id: h.id, key: skill })).toHaveLength(1);
    return events;
  }
  return { fight, h, centre, left, right, use };
}

it('applies the overlap reduction separately to each enemy in a fan', () => {
  const { centre, left, right, use } = setup(10);
  const hits = of(use('fanOfKnives', 0.75), 'dmg', { s: 'fanOfKnives' });
  const full = hits[0].n;
  for (const foe of [centre, left, right]) {
    const [first, ...rest] = hits.filter(hit => hit.id === foe.id);
    expect(first.n).toBe(full);
    expect(rest.length).toBeGreaterThan(0);
    // Opportunist adds 20% once bleeding. Each overlapping knife retains 70%.
    for (const hit of rest) expect(Math.abs(hit.n - full * 1.2 * 0.7)).toBeLessThan(1);
  }
});

describe('Smoke veil into Fan of knives', () => {
  it.each([1, 10])('makes every rank %i knife critical, including later hits after the veil breaks', (rank) => {
    const { fight, h, centre, left, right, use } = setup(rank);
    const count = skillAt('fanOfKnives', rank).n;
    use('smokeVeil');
    expect(fight.hidden(h)).toBe(true);
    expect(h.stats.crit).toBe(0);
    expect(fight.value(h, 'keen')).toBe(0);

    const early = use('fanOfKnives', 0.25);
    const [{ list }] = of(early, 'shots', { by: h.id });
    expect(list).toHaveLength(count);
    expect(of(early, 'dmg', { s: 'fanOfKnives', id: centre.id })).toHaveLength(count - 4);
    expect(fight.hidden(h)).toBe(false);

    const late = run(fight, 0.5);
    for (const foe of [left, right]) {
      expect(of(late, 'dmg', { s: 'fanOfKnives', id: foe.id })).toHaveLength(2);
    }
    const events = [...early, ...late];
    expect(new Set(of(events, 'gone').map((e) => e.id))).toEqual(new Set(list.map(([id]) => id)));
    const hits = of(events, 'dmg', { by: h.id, s: 'fanOfKnives' });
    expect(hits).toHaveLength(count);
    for (const hit of hits) expect(hit).toMatchObject({ crit: 1, a: 1 });
    for (const foe of [centre, left, right]) {
      expect(of(events, 'ambush', { by: h.id, s: 'fanOfKnives', id: foe.id })).toHaveLength(1);
    }

    const after = use('twinFangs', 2.2);
    expect(of(after, 'dmg', { s: 'twinFangs' })).toHaveLength(2);
    expect(new Set(of(after, 'dmg', { dot: 'bleed' }).map((e) => e.id))).toEqual(new Set([centre.id, left.id, right.id]));
    expect(of(after, 'dmg').some((e) => e.crit || e.a)).toBe(false);
    expect(of(after, 'ambush')).toEqual([]);
  });

  it('uses the same ambush for a Duskwalker’s free answer while the ordinary fan is cooling down', () => {
    const { h, fight, use } = setup(5, 'duskwalker');
    const plain = of(use('fanOfKnives', 0.7), 'dmg', { s: 'fanOfKnives' });
    expect(plain).toHaveLength(skillAt('fanOfKnives', 5).n);
    expect(plain.some((hit) => hit.crit || hit.a)).toBe(false);

    use('smokeVeil');
    fight.reward(h, 'dodge', true);
    const ready = h.ready.fanOfKnives;
    expect(ready).toBeGreaterThan(fight.now);
    const reply = of(use('fanOfKnives', 0.7), 'dmg', { s: 'fanOfKnives' });
    expect(h.ready.fanOfKnives).toBe(ready);
    expect(reply).toHaveLength(plain.length);
    for (const hit of reply) expect(hit).toMatchObject({ crit: 1, a: 1 });
  });

  it('scales each Duskwalker echo from the critical knife without multiplying it twice', () => {
    const { h, fight, use } = setup(5, 'duskwalker', { secondShadow: 1 });
    use('secondShadow');
    use('smokeVeil');
    const share = fight.value(h, 'echo');
    expect(share).toBeGreaterThan(0);
    const events = use('fanOfKnives', 0.7);
    const damage = of(events, 'dmg', { s: 'fanOfKnives', e: 'blade' });
    const knives = damage.filter((e) => !e.echo);
    const echoes = damage.filter((e) => e.echo);
    expect(echoes.some((e) => e.crit)).toBe(false);
    expect(knives).toHaveLength(skillAt('fanOfKnives', 5).n);
    expect(echoes).toHaveLength(knives.length);
    knives.forEach((knife, i) => {
      expect(knife).toMatchObject({ crit: 1, a: 1 });
      expect(echoes[i].id).toBe(knife.id);
      expect(Math.abs(echoes[i].n - knife.n * share)).toBeLessThan(1);
    });
  });

  it('spends the ambush on Shadowstep alone when it starts a Duskwalker chain', () => {
    const { use } = setup(1, 'duskwalker', { shadowstep: 1, comeAndGo: 1 });
    use('smokeVeil');
    const events = [...use('shadowstep'), ...use('shadowstep'), ...use('shadowstep'), ...use('fanOfKnives', 0.7)];
    expect(of(events, 'cast').map((e) => e.s)).toEqual(['shadowstep', 'backCut', 'gone', 'fanOfKnives']);
    expect(of(events, 'ambush').map((e) => e.s)).toEqual(['shadowstep']);
    expect(of(events, 'dmg', { a: 1 })).toMatchObject([{ s: 'shadowstep', crit: 1 }]);
    expect(of(events, 'dmg', { s: 'fanOfKnives', e: 'blade' })).toHaveLength(skillAt('fanOfKnives', 1).n);
  });
});
