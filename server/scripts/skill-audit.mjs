/**
 * Exercise every rank on a stationary target. A neutral attack value makes it easy to spot
 * multi-hit, ticking and follow-up damage that a tooltip coefficient alone cannot predict.
 * Run with --json for the individual measurements. Use balance.mjs for live party rotations.
 */
import assert from 'node:assert/strict';
import { SKILLS, modsOf, placeOfSkill, skillAt, skillOf, skillWords, startingAttrs, targetedAid } from '@ascension/shared';
import { cast, duel, evenDice, of, press, run } from '../test/support/arena.js';

const tested = new Set();
const samples = [];
const check = (s) => {
  const key = s.id + ':' + s.level;
  assert.doesNotMatch(skillWords(s.id, s.level), /NaN|Infinity|undefined/, key);
  for (const n of [s.cd, s.mana, s.wind, s.dur, s.power]) {
    assert.ok(n == null || (Number.isFinite(n) && n >= 0), key);
  }
  tested.add(key);
};

function exercise(base, rank) {
  const { id, kind } = base;
  const skill = skillAt(id, rank);
  if (kind === 'passive') {
    check(skill);
    const bonuses = modsOf({ [id]: rank });
    assert.deepEqual(bonuses, skill.mods, id);
    assert.ok(Object.values(bonuses).length && Object.values(bonuses).every(Number.isFinite), id);
    samples.push({ id, rank, kind, bonuses });
    return;
  }
  const chain = kind === 'chain';
  const key = chain ? skill.of : id;
  const { classId, job } = placeOfSkill(id);
  const caster = base.lent ? (placeOfSkill(base.lent).classId === 'mage' ? 'warrior' : 'mage') : classId;
  const skills = chain ? { [key]: 5, [id]: rank } : { [key]: rank };
  // Supply a blunt follow-up to break placed traps. Its own hit is excluded below.
  if (skill.jar) skills.lent_earthshaker = 1;
  const stats = { atk: 800, matk: 800, mana: 2000, crit: 0, critDmg: 150, attrs: startingAttrs() };
  const { fight, h, foe } = duel({
    party: [[caster, { level: 100, jobLevel: 70, job, skills, slots: Object.keys(skills), stats }], ['warrior', { level: 100 }], ...(skill.links > 1 ? ['cleric'] : [])],
    dice: evenDice,
  });
  if (['throwSphere', 'fury', 'asuraStrike'].includes(id)) {
    fight.give(h, 'spiritOrbs', { value: 5, until: fight.now + 60, h });
    if (id === 'asuraStrike') {
      Object.assign(h.skills, { throwSphere: 3, fury: 3 });
      fight.give(h, 'fury', { value: .18, until: fight.now + 15, h });
    }
  }
  assert.equal(h.stats.atk, stats.atk, id);
  assert.equal(h.stats.matk, stats.matk, id);
  h.hp = Math.floor(h.stats.hp * 0.65);
  const ally = fight.heroes[1];
  ally.stats.hp = 100000;
  ally.hp = 50000;
  const revive = skill.aid.some(a => a.raise);
  if (revive) Object.assign(ally, { down: true, hp: 0 });
  Object.assign(foe, { boss: true, radius: 1.5, armor: 0, evasion: 0 });
  if (skill.mirror) fight.reward(h, 'parry', true);
  if (chain) check(skill);
  let trigger = 0;
  const sequence = chain ? [key, ...skill.steps] : [key];
  for (const [index, part] of sequence.entries()) {
    const s = skillOf(h, part, skills[part] ?? rank);
    const to = targetedAid(s) ? ally : foe;
    cast(fight, h, key, to);
    const events = run(fight, Math.max(0.7, s.dur + 0.05));
    if (s.stands) fight.hurt(h, 1, foe, fight.now);
    if (s.dare) fight.reward(ally, 'parry', true);
    if (s.again || s.jar) {
      const follow = s.jar ? 'lent_earthshaker' : key;
      if (s.links > 1) {
        const other = fight.heroes[2];
        press(fight, h, 'cast', fight.now, { skill: follow, allyId: other.id, tx: other.x, tz: other.z });
      } else cast(fight, h, follow, foe);
      const next = run(fight, 1);
      assert.equal(of(next, 'cast')[0]?.s, follow, id);
      events.push(...next);
    }
    if (index === sequence.length - 1) events.push(...run(fight, 16));
    if (s.jar) {
      assert.ok(of(events, 'dmg', { s: id }).length, id);
      trigger += of(events, 'dmg', { s: 'lent_earthshaker' }).reduce((n, hit) => n + hit.n, 0);
    }
    assert.equal(of(events, 'cast')[0]?.s, part, id + ' rank ' + rank + ' ' + JSON.stringify(of(events, 'deny')));
    check(s);
    for (const e of events) if (e.k === 'dmg' || e.k === 'heal') assert.ok(Number.isFinite(e.n), part);
  }
  for (const u of [foe, h, ally]) {
    assert.ok([u.x, u.z, u.hp].every(Number.isFinite), id);
    for (const status of u.statuses.values()) assert.ok(Number.isFinite(status.until), id);
  }
  if (revive) assert.equal(ally.down, false, id);
  const damage = (h.tally.damage - trigger) / stats.atk;
  if (skill.power > 0 || skill.again || skill.stands || skill.dare || skill.jar) assert.ok(damage > 0, id + ' rank ' + rank);
  if (skill.aid.some(a => a.heal)) assert.ok(h.tally.healing > 0, id + ' rank ' + rank);
  assert.ok(Number.isFinite(damage) && Number.isFinite(h.tally.healing), id);
  samples.push({ id, rank, caster, kind, damage, cd: skill.cd, mana: skill.mana, healing: Math.round(h.tally.healing) });
}

let expected = 0;
for (const base of Object.values(SKILLS)) {
  expected += base.max;
  // Chain steps have no keys of their own. Exercise them on their root key in the real order.
  if (base.step) continue;
  for (let rank = 1; rank <= base.max; rank++) exercise(base, rank);
}
assert.equal(tested.size, expected);
if (process.argv.includes('--json')) console.log(JSON.stringify(samples));
else console.log('Verified', tested.size, 'ranks across', Object.keys(SKILLS).length, 'skills.');
