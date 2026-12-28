import assert from 'node:assert/strict';
import test from 'node:test';
import { CLASSES, SKILLS, castReduction, channelDuration, cleanCastRanks, placeOfSkill, skillAt, spellTiming } from '../src/index.js';

test('every prepared spell grows steadily through its last rank across all six classes', () => {
  const classes = new Set();
  for (const s of Object.values(SKILLS).filter(s => s.castTime)) {
    const first = skillAt(s.id);
    assert.equal(first.wind, s.wind);
    classes.add(placeOfSkill(s.lent ?? s.id).classId);
    for (let rank = 2; rank <= s.max; rank++) {
      const skill = skillAt(s.id, rank);
      assert.ok(skill.wind > skillAt(s.id, rank - 1).wind, s.id + ' rank ' + rank);
      assert.ok(skill.dur > skill.wind);
      if (s.lent) assert.equal(skill.wind, skillAt(s.lent, rank).wind);
      const normal = spellTiming(skill, { speed: 100 });
      const fast = spellTiming(skill, { speed: 100, attrs: { dex: 100 }, castSpeed: .12 });
      assert.ok(Math.abs(fast.wind - skill.wind * .8 * .88) < .00001);
      assert.ok(Math.abs((normal.dur - normal.wind) - (fast.dur - fast.wind)) < .00001);
      assert.ok(normal.dur > normal.wind + channelDuration(skill));
    }
  }
  assert.deepEqual(classes, new Set(Object.keys(CLASSES)));
});

test('cast time is separate from the impact delay, cooldown, and attack cycle', () => {
  const low = skillAt('cataclysm');
  const high = skillAt('cataclysm', 10);
  assert.equal(low.wind, 1.2);
  assert.equal(high.wind, 2.4);
  assert.equal(low.delay, high.delay);
  assert.equal(low.cd, high.cd);
  assert.equal(low.leaves, undefined);
  assert.equal(high.leaves, 'cinderfield');
  assert.equal(castReduction({ dex: 100 }), .2);
  for (const id of ['strike', 'mend', 'twinShot', 'fanOfKnives', 'chord', 'windstep', 'arcaneBolt']) {
    assert.ok(!skillAt(id, 10).castTime);
  }
});

test('invalid and stale selections never override the learned rank, including during job changes', () => {
  const skills = { fireball: 8, arcaneBolt: 4, skyAnswers: 2, blizzard: 8, kindling: 4 };
  assert.deepEqual(cleanCastRanks(skills, { fireball: 2, arcaneBolt: 2, skyAnswers: 3, blizzard: 8, kindling: 3, nope: 1 }), { fireball: 2 });
  assert.deepEqual(cleanCastRanks(skills, { fireball: 5, blizzard: 4 }, ['blizzard']), { blizzard: 4 });
  assert.deepEqual(cleanCastRanks({ ...skills, skyAnswers: undefined }, { skyAnswers: 1 }), {});
});
