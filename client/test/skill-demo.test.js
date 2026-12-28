import assert from 'node:assert/strict';
import test from 'node:test';
import { Group, Vector3 } from 'three';
import { wraith } from '../src/fight/wraith.js';
import { LOAN_PRICE, SKILLS, placeOfSkill, skillAt, spellTiming } from '@ascension/shared';
import { skillDemo } from '../src/lib/skillDemo.js';
import { castFx, fxOf } from '../src/three/spells.js';

const hero = (classId, skills = {}) => ({
  classId, skills, stats: { speed: 125, attrs: { dex: 70 } },
});

test('every selectable skill has a complete example before learning and at max rank', () => {
  for (const skill of Object.values(SKILLS)) {
    if (skill.step) continue;
    const { id, max, lent } = skill;
    const source = placeOfSkill(lent || id).classId;
    const classId = lent ? (source === 'mage' ? 'cleric' : 'mage') : source;
    for (const skills of [{}, { [id]: max }]) {
      const c = hero(classId, skills);
      const before = structuredClone(c);
      const steps = skillDemo(c, id);
      assert.ok(steps.length, id);
      for (const { s, target, cue, result, trait, reaction, wind } of steps) {
        assert.ok(cue && result && ['self', 'ally', 'enemy'].includes(target), id);
        if (skill.kind === 'passive') assert.ok(trait, id);
        if (!s) {
          assert.ok(trait && (reaction || target === 'self'), id);
          continue;
        }
        assert.ok(s.clip && Number.isFinite(wind) && wind >= 0, id);
        if (s.kind === 'shot') assert.ok(fxOf(s.fx).shot, id);
        if (['zone', 'leap'].includes(s.kind)) assert.equal(typeof castFx(s).land, 'function', id);
      }
      assert.deepEqual(c, before, id);
    }
  }
});

test('examples honor learned, unlearned and borrowed ranks and use the caster’s wind-up', () => {
  const c = hero('mage', { fireball: 6 });
  const [fire] = skillDemo(c, 'fireball');
  assert.equal(fire.s.level, 6);
  assert.equal(fire.wind, spellTiming(skillAt('fireball', 6), c.stats).wind);
  assert.equal(skillDemo(c, 'starfall')[0].s.level, 1);
  assert.equal(skillDemo(c, 'lent_twinShot')[0].s.level, LOAN_PRICE);
});

test('demonstrations distinguish support, enemy, self and passive activation', () => {
  const cleric = hero('cleric');
  assert.equal(skillDemo(cleric, 'mend')[0].target, 'ally');
  assert.equal(skillDemo(cleric, 'callBack')[0].result, 'Revive');
  assert.equal(skillDemo(hero('mage'), 'manaWard')[0].target, 'self');
  assert.equal(skillDemo(hero('bard'), 'dirgeOfDoubt')[0].target, 'enemy');
  assert.equal(skillDemo(hero('bard'), 'quickstep')[0].target, 'ally');
  assert.equal(skillDemo(hero('warrior'), 'shieldRush')[0].reaction, 'parry');
  const [viper] = skillDemo(hero('archer'), 'viperShot');
  assert.equal(viper.s.id, 'quickArrow');
  assert.equal(viper.result, 'Poison');
  assert.equal(skillDemo(hero('archer'), 'eagleEye')[0].s, undefined);
});

test('only the selected skill’s own follow-ups are included', () => {
  const c = hero('archer', { twinShot: 6, crosswind: 4 });
  assert.equal(skillDemo(c, 'twinShot').length, 1);
  assert.deepEqual(skillDemo(c, 'crosswind').map(a => [a.s.id, a.s.level]),
    [['twinShot', 6], ['fletching', 4], ['lastFeather', 4]]);
  assert.deepEqual(skillDemo(hero('mage'), 'hangingStar').map(a => a.s.kind), ['aid', 'zone']);
});

test('the Necromancer preview and combat show a single spirit that follows its owner', () => {
  const c = hero('necromancer');
  assert.equal(skillDemo(c, 'raiseDead')[0].result, 'Wraith attacks');
  assert.equal(skillDemo(c, 'soulKeeper')[0].s.id, 'raiseDead');
  assert.equal(skillDemo(c, 'wakeBell')[0].target, 'ally');
  const root = new Group();
  const owner = { id: 1, actor: { object: new Group() }, has: () => false };
  const ghost = wraith(root, owner);
  const [mesh] = root.children;
  ghost.update(.25, 0);
  assert.equal(mesh.visible, false);
  owner.has = id => id === 'wraith';
  ghost.update(.25, .25);
  assert.equal(mesh.visible, true);
  const start = mesh.position.clone();
  owner.actor.object.position.x += 3;
  ghost.update(.25, .5);
  assert.ok(mesh.position.x - start.x > 2);
  const beams = [];
  ghost.strike({ beam: (p, q) => beams.push([p, q]) }, { actor: { at: () => new Vector3(0, 1, 5) } });
  assert.deepEqual(beams[0][0], mesh.position);
  assert.equal(root.children.length, 1);
  owner.down = true;
  ghost.update(.25, .75);
  assert.equal(mesh.visible, false);
  ghost.dispose();
  assert.equal(root.children.length, 0);
});

test('Hammerfall uses a cone sweep even though it shares a dash palette', () => {
  const s = skillAt('hammerfall');
  const a = { object: { position: { x: 0, z: 0 } } };
  const radii = [];
  castFx(s).cast({ sweep: (_p, _c, opts) => radii.push(opts.r) }, { a, s, i: 0, yaw: 0 });
  assert.equal(radii[0], s.r);
});

test('integrated bonuses preserve the original cast and target in examples', () => {
  const c = hero('archer', { longDraw: 10, windstep: 10, steadyGrip: 5 });
  const [own] = skillDemo(c, 'longDraw');
  const [party] = skillDemo(c, 'windstep');
  assert.equal(own.target, 'enemy');
  assert.equal(own.result, 'Self +14 DEX / AGI');
  assert.equal(party.target, 'self');
  assert.equal(party.party, true);
  assert.equal(party.result, 'Party +12 AGI');
  const rhythm = skillDemo(c, 'steadyGrip');
  assert.deepEqual(rhythm.map(step => step.s.n), [1, 1, 2]);
  assert.equal(rhythm[2].buff.value, 14);
  assert.equal(skillAt('quickArrow', 1).n, 1);
});
