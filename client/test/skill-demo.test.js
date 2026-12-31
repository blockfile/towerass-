import assert from 'node:assert/strict';
import test from 'node:test';
import { Group, Vector3 } from 'three';
import { raisedMonsters } from '../src/fight/raised.js';
import { LOAN_PRICE, SKILLS, placeOfSkill, skillAt, spellTiming } from '@ascension/shared';
import { skillDemo } from '../src/lib/skillDemo.js';
import { asuraRush, castFx, fxOf } from '../src/three/spells.js';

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

test('Stormwall previews the actual redirect and only offers another ally from rank four', () => {
  const demo = rank => skillDemo(hero('warrior', { stormwall: rank }), 'stormwall');
  assert.deepEqual(demo(1).map(step => step.result), ['20% redirected']);
  assert.equal(demo(3).length, 1);
  assert.equal(demo(4)[1].cue, 'Select another ally');
  assert.equal(demo(10)[1].result, '70% redirected');
});

test('only the selected skill’s own follow-ups are included', () => {
  const c = hero('archer', { twinShot: 6, crosswind: 4 });
  assert.equal(skillDemo(c, 'twinShot').length, 1);
  assert.deepEqual(skillDemo(c, 'crosswind').map(a => [a.s.id, a.s.level]),
    [['twinShot', 6], ['fletching', 4], ['lastFeather', 4]]);
  assert.deepEqual(skillDemo(hero('mage'), 'hangingStar').map(a => a.s.kind), ['aid', 'zone']);
});

test('Raise dead uses the actual slain models, including duplicate enemies, and removes them on expiry', () => {
  const c = hero('necromancer');
  assert.equal(skillDemo(c, 'raiseDead')[0].result, 'Raised monster attacks');
  assert.equal(skillDemo(c, 'soulKeeper')[0].s.id, 'raiseDead');
  assert.equal(skillDemo(c, 'wakeBell')[0].target, 'ally');
  const actors = [];
  class Model {
    constructor(kind) {
      this.kind = kind;
      this.object = new Group();
      this.height = 1;
      this.radius = .5;
      actors.push(this);
    }
    flash() {}
    update() {}
    place(x, z) { this.object.position.set(x, 0, z); }
    at() { return this.object.position.clone(); }
    play(clip) { this.clip = clip; }
    dispose() { this.object.removeFromParent(); }
  }
  const root = new Group();
  const owner = { actor: { object: new Group() }, st: new Map(), has: id => owner.st.has(id) };
  const summons = raisedMonsters(root, owner, Model);
  summons.update(.25, 0, 0);
  assert.equal(root.children.length, 0);
  owner.st.set('wraith', { raised: [{ id: 17, enemyId: 'cellarRat', x: -3, z: 2, at: 1 }] });
  summons.update(.1, 1, 1);
  assert.equal(actors[0].object.position.x, -3);
  const others = [{ id: 18, enemyId: 'coldCandle' }, { id: 19, enemyId: 'cellarRat' }];
  owner.st.set('wraith', { raised: [...owner.st.get('wraith').raised, ...others] });
  summons.update(.5, 1.5, 1.5);
  assert.deepEqual(actors.map(a => a.kind), ['cellarRat', 'coldCandle', 'cellarRat']);
  const start = actors[0].at();
  owner.actor.object.position.x += 3;
  summons.update(.5, 2, 2);
  assert.ok(actors[0].at().x - start.x > 2);
  const beams = [];
  summons.strike({ beam: from => beams.push(from) }, { actor: { object: new Group(), at: () => new Vector3(0, 1, 5) } }, 18, 2);
  assert.equal(actors[1].clip, 'cast');
  assert.deepEqual(beams, [actors[1].at()]);
  owner.st.set('wraith', { raised: others });
  summons.update(.1, 2.1, 2.1);
  assert.equal(root.children.length, 2);
  assert.equal(actors.length, 3);
  owner.down = true;
  summons.update(.1, 2.2, 2.2);
  assert.equal(root.children.length, 0);
  owner.down = false;
  summons.update(.1, 2.3, 2.3);
  assert.equal(root.children.length, 2);
  owner.st.clear();
  summons.update(.1, 2.4, 2.4);
  assert.equal(root.children.length, 0);
  summons.dispose();
});

test('Hammerfall uses a cone sweep even though it shares a dash palette', () => {
  const s = skillAt('hammerfall');
  const a = { object: { position: { x: 0, z: 0 } } };
  const radii = [];
  castFx(s).cast({ sweep: (_p, _c, opts) => radii.push(opts.r) }, { a, s, i: 0, yaw: 0 });
  assert.equal(radii[0], s.r);
});

test('Zen previews five Spirit Spheres at every rank without a shield', () => {
  const c = hero('monk');
  let previous = Infinity;
  for (let rank = 1; rank <= 10; rank++) {
    c.skills.zen = rank;
    const [step] = skillDemo(c, 'zen');
    assert.equal(step.target, 'self');
    assert.equal(step.result, '5 Spirit Spheres');
    assert.equal(step.s.aid[0].shield, undefined);
    assert.ok(step.s.cd < previous);
    previous = step.s.cd;
  }
});

test('Asura previews one punch and the rush uses only the confirmed landing', () => {
  const [step] = skillDemo(hero('monk', { asuraStrike: 5 }), 'asuraStrike');
  assert.equal(step.result, 'Punch through one enemy');
  assert.equal(step.target, 'enemy');
  const actor = { object: new Group(), moveTo(x, z) { this.move = { x, z }; } };
  const punch = { x: -2, z: 3, tx: 0, tz: 3, yaw: Math.PI / 2 };
  const v = { beam() {}, flare(p) { assert.equal(p.x, 0); assert.equal(p.z, 3); } };
  asuraRush(v, actor, punch, -2, 3, true);
  assert.equal(actor.move, undefined);
  asuraRush(v, actor, punch, 1.8, 3, true);
  assert.deepEqual(actor.move, { x: 1.8, z: 3, yaw: punch.yaw });
});

test('Archer buffs preview their actual recipients without firing arrows', () => {
  const c = hero('archer', { longDraw: 10, windstep: 10, steadyGrip: 5, lanceBolt: 5 });
  const [own] = skillDemo(c, 'longDraw');
  const [party] = skillDemo(c, 'windstep');
  const [wind] = skillDemo(c, 'lanceBolt');
  assert.equal(wind.target, 'self');
  assert.equal(wind.party, true);
  assert.equal(wind.result, 'Wind Walker');
  assert.equal(own.target, 'self');
  assert.equal(own.result, 'Self +14 DEX / AGI');
  assert.equal(party.target, 'self');
  assert.equal(party.party, true);
  assert.equal(party.result, 'Party +12 AGI');
  const rhythm = skillDemo(c, 'steadyGrip');
  assert.deepEqual(rhythm.map(step => step.s.n), [1, 1, 2]);
  assert.equal(rhythm[2].buff.value, 14);
  assert.equal(skillAt('quickArrow', 1).n, 1);
});
