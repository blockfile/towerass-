import { expect, it } from 'vitest';
import { SKILLS, SUPERIOR, jobSkills } from '@ascension/shared';
import { duel, evenDice, of, press, run } from './support/arena.js';

function practice(job, slots, extra = {}, foes = 1) {
  const skills = { ...Object.fromEntries(slots.map(id => [id, 1])), ...extra };
  const { fight, h, foe } = duel({
    party: [[SUPERIOR[job].classId, { level: 95, job, jobLevel: 70, skills, slots, stats: { mana: 200 } }]],
    dice: evenDice, foes,
  });
  function play(skill, time = 1, tx = 0) {
    press(fight, h, 'cast', fight.now, { skill, tx, tz: 0 });
    const events = run(fight, time);
    expect(of(events, 'deny')).toEqual([]);
    return events;
  }
  return { fight, h, foe, play };
}

it('a linked Wind Walker can return a spent dodge charge', () => {
  const { fight, h, play } = practice('sharpshooter', ['pinningShot', 'splitVolley', 'lanceBolt']);
  play('pinningShot');
  play('splitVolley');
  h.charges = 0;
  h.chargeAt = fight.now + 20;
  expect(of(play('lanceBolt'), 'sequence')).toMatchObject([{ effect: 'restore', count: 3 }]);
  expect(h.charges).toBe(1);
  expect(h.sequence).toBeNull();
});

it('a same-key chain can extend into six real casts across both jobs', () => {
  const slots = ['judgement', 'radiance', 'pilgrimFlurry', 'mountainFall'];
  const { fight, play, h } = practice('dawnhammer', slots, { judgement: 5, hammerAndDawn: 2 });
  const skills = [...Array(3).fill('judgement'), 'radiance', 'pilgrimFlurry', 'mountainFall'];
  const events = skills.flatMap((id, index) => play(id, index === 0 ? 1.3 : 1));
  expect(of(events, 'cast').map(x => x.s)).toEqual(['judgement', 'hammerfall', 'dawnstroke', ...slots.slice(1)]);
  expect(of(events, 'sequence', { effect: 'finish' })).toMatchObject([{ s: 'mountainFall', count: 6 }]);
  expect(h.sequence).toBeNull();
  expect(h.ready.mountainFall).toBeGreaterThan(fight.now);
  expect(h.mana).toBeLessThan(h.stats.mana);
});

it('one payoff covers a whole flurry without granting extra links per hit or enemy', () => {
  const slots = ['ghostWalk', 'secondShadow', 'nightParade'];
  const { play, h } = practice('duskwalker', slots, {}, 3);
  play('ghostWalk');
  play('secondShadow');
  const events = play('nightParade');
  expect(of(events, 'sequence')).toMatchObject([{ effect: 'finish', count: 3 }]);
  const hits = of(events, 'dmg', { s: 'nightParade' });
  expect(hits.length).toBeGreaterThan(5);
  expect(h.sequence).toBeNull();
  const control = practice('duskwalker', slots, {}, 3);
  control.play('secondShadow');
  const plain = of(control.play('nightParade'), 'dmg', { s: 'nightParade' });
  expect(hits.length).toBe(plain.length);
  for (let i = 0; i < hits.length; i++) {
    expect(hits[i].n).toBeGreaterThan(plain[i].n * 1.15);
    expect(hits[i].n).toBeLessThan(plain[i].n * 1.21);
  }
});

it('real elemental reactions can extend a sequence, defensive casts spend it early', () => {
  const { play, h } = practice('stormcaller', ['frostNova', 'fork', 'starfall', 'staticMantle']);
  play('frostNova');
  expect(of(play('fork'), 'sequence')).toMatchObject([{ effect: 'link', count: 2 }]);
  expect(of(play('starfall', 1.25), 'sequence')).toMatchObject([{ effect: 'link', count: 3 }]);
  expect(of(play('staticMantle'), 'sequence')).toMatchObject([{ effect: 'shelter', count: 4 }]);
  expect(h.shield).toBeGreaterThan(h.stats.atk * .74);
  expect(h.sequence).toBeNull();
});

it('misses, repeated attacks, cancelled casts, expiry and falling cannot carry a chain', () => {
  const { fight, h, play } = practice('stormcaller', ['frostNova', 'fork', 'sunLance', 'staticMantle']);
  play('fork', 1, 9);
  expect(h.sequence).toBeFalsy();
  play('frostNova');
  play('sunLance', .12);
  fight.cancelCast(h, fight.now);
  expect([...h.sequence.keys]).toEqual(['frostNova']);
  h.ready.frostNova = 0;
  play('frostNova');
  expect(h.sequence.keys.size).toBe(1);
  run(fight, 3);
  expect(h.sequence).toBeNull();
  expect(of(play('sunLance', 1.6), 'sequence')).toHaveLength(0);
  expect(h.sequence.keys.size).toBe(1);
  h.down = true;
  fight.tendWays();
  expect(h.sequence).toBeNull();
});

for (const j of Object.values(SUPERIOR)) {
  it(j.name + ' has a working independent starter, link and finisher', () => {
    const attacks = jobSkills(j.id).filter(id => SKILLS[id].advanced && SKILLS[id].power);
    // The Sharpshooter finishes with the piercing master shot. Wind Walker now supports the party.
    if (j.id === 'sharpshooter') attacks.push(j.master);
    expect(attacks).toHaveLength(j.classId === 'archer' ? 1 : 2);
    // Each promotion now chains from a base technique, leaving a hotkey free.
    const start = { monk:'risingPalm', warrior:'rend', necromancer:'evilEye', assassin:'venomBlade',
      mage:'frostNova', cleric:'radiance', bard:'dissonance', archer:'pinningShot' };
    if (j.classId === 'archer') attacks.unshift('splitVolley');
    attacks.unshift(start[j.classId]);
    const { play, h } = practice(j.id, attacks);
    const events = attacks.flatMap(id => play(id, SKILLS[id].channel ? 2.1 : 1.2));
    expect(of(events, 'sequence', { effect: 'finish' })).toMatchObject([{ s: attacks[2], count: 3 }]);
    expect(h.sequence).toBeNull();
  });
}
