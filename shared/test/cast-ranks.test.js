import assert from 'node:assert/strict';
import test from 'node:test';
import { CLASSES, SKILLS, castReduction, channelDuration, cleanCastRanks, heroStats, makeItem, placeOfSkill, skillAt, spellTiming, startingAttrs } from '../src/index.js';

test('preparation scales with rank for all classes, with a faster release for trained Asura', () => {
  const classes = new Set();
  for (const s of Object.values(SKILLS).filter(s => s.castTime)) {
    const first = skillAt(s.id);
    assert.equal(first.wind, s.wind);
    classes.add(placeOfSkill(s.lent ?? s.id).classId);
    for (let rank = 2; rank <= s.max; rank++) {
      const skill = skillAt(s.id, rank);
      const previous = skillAt(s.id, rank - 1).wind;
      assert.ok(s.id === 'asuraStrike' ? skill.wind < previous : skill.wind > previous, s.id + ' rank ' + rank);
      assert.ok(skill.dur > skill.wind);
      if (s.lent) assert.equal(skill.wind, skillAt(s.lent, rank).wind);
      const normal = spellTiming(skill, { speed: 100 });
      const fast = spellTiming(skill, { speed: 100, attrs: { dex: 100 }, castSpeed: .12 });
      assert.ok(Math.abs(fast.wind - skill.wind / 3 * .88) < .00001);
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
  assert.equal(high.wind, 5);
  assert.equal(low.delay, high.delay);
  assert.equal(low.cd, high.cd);
  assert.equal(low.leaves, undefined);
  assert.equal(high.leaves, 'cinderfield');
  assert.equal(castReduction({ dex: 100 }), 2 / 3);
  assert.equal(castReduction({ dex: 113 }), .75);
  assert.equal(castReduction({ dex: 150 }), .75);
  for (const id of ['strike', 'mend', 'twinShot', 'fanOfKnives', 'chord', 'windstep', 'arcaneBolt']) {
    assert.ok(!skillAt(id, 10).castTime);
  }
});

test('trained Stormcaller gear and two Last Lantern cards bring strong casts into the half to one second range', () => {
  const items = ['f99.staff', 'f100.helmet'].map(templateId => makeItem({ templateId, level: 100, rarity: 'legendary' }));
  const mage = { classId: 'mage', job: 'stormcaller', jobLevel: 70, level: 100, attrs: { ...startingAttrs(), dex: 99 }, items };
  const plain = heroStats(mage);
  assert.equal(plain.castSpeed, .12);
  items[0].cards = ['lastLantern'];
  assert.equal(heroStats(mage).castSpeed, .20);
  items[0].cards.push('lastLantern');
  const caster = heroStats(mage);
  assert.equal(caster.attrs.dex, 113);
  assert.equal(caster.castSpeed, .28);
  const timings = { fireball: [3, .54], cloudburst: [3, .54], starfall: [4, .72], blizzard: [4.5, .81], cataclysm: [5, .90] };
  for (const [id, [base, quick]] of Object.entries(timings)) {
    const s = skillAt(id, 10);
    assert.equal(s.wind, base);
    assert.ok(spellTiming(s, plain).wind > quick);
    assert.ok(Math.abs(spellTiming(s, caster).wind - quick) < 1e-6);
    const swift = spellTiming(s, { ...caster, cardPace: { cast: 30 } }, .3);
    assert.ok(Math.abs(swift.wind - base / 6) < 1e-6);
  }
  assert.equal(skillAt('skysplitter', 10).wind, .9);
  const quick = spellTiming(skillAt('cataclysm', 10), { ...caster, cardPace: { cast: 3 } });
  assert.ok(quick.wind < .90);
});

test('invalid and stale selections never override the learned rank, including during job changes', () => {
  const skills = { fireball: 8, arcaneBolt: 4, skyAnswers: 2, blizzard: 8, kindling: 4 };
  assert.deepEqual(cleanCastRanks(skills, { fireball: 2, arcaneBolt: 2, skyAnswers: 3, blizzard: 8, kindling: 3, nope: 1 }), { fireball: 2 });
  assert.deepEqual(cleanCastRanks(skills, { fireball: 5, blizzard: 4 }, ['blizzard']), { blizzard: 4 });
  assert.deepEqual(cleanCastRanks({ ...skills, skyAnswers: undefined }, { skyAnswers: 1 }), {});
});
