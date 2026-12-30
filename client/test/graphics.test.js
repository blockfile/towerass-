import test from 'node:test';
import assert from 'node:assert/strict';
import { Group, MeshStandardMaterial, Vector3 } from 'three';
import { CLASSES } from '@ascension/shared';
import { FrameBudget, resolveGraphics } from '../src/lib/graphics.js';
import { skillDemo } from '../src/lib/skillDemo.js';
import { joint, disposeTree } from '../src/three/kit.js';
import { fit, portrait, vestments } from '../src/three/atelier.js';
import { bindGarments, leggings, mantle, sleeve } from '../src/three/skin.js';

test('graphics honours a manual choice and uses a lighter preset on phones', () => {
  assert.equal(resolveGraphics('High', true, 2, 4), 'High');
  assert.equal(resolveGraphics('Saver', false, 16, 16), 'Saver');
  assert.equal(resolveGraphics(null, true, 4, 8), 'Saver');
  assert.equal(resolveGraphics('Auto', true, undefined, 4), 'Saver');
  assert.equal(resolveGraphics('Auto', true, undefined, 8), 'Balanced');
  assert.equal(resolveGraphics('unknown', false), 'High');
});

test('adaptive resolution ignores stalls, backs off over several frames and recovers gradually', () => {
  const budget = new FrameBudget(.875, 1.25);
  let density = 1.25;
  const run = (frames, dt) => {
    for (let i=0; i<frames; i++) density = budget.sample(dt, density);
    return density;
  };
  assert.equal(run(40, .05), 1.25);
  assert.equal(run(4, 1), 1.25);
  assert.equal(run(31, .05), 1.125);
  assert.equal(run(400, .05), .875);
  assert.equal(run(240, 1/60), .875);
  assert.equal(run(1600, 1/60), 1.25);
  assert.equal(run(200, 1/48), 1.25);
});

test('each starting class can preview three different skills without spending points', () => {
  for (const [classId, cls] of Object.entries(CLASSES)) {
    const picks = [cls.basic, ...cls.paths.map(path => path.skills[0])];
    assert.equal(new Set(picks).size, 3);
    const c = { classId, skills: {}, stats: { speed: 100, attrs: { dex: 0 } } };
    for (const id of picks) assert.ok(skillDemo(c, id)[0].cue, id);
    assert.deepEqual(c.skills, {});
  }
});

test('faces have independent expressions and valid normals on each layer', () => {
  for (const id of Object.keys(CLASSES).filter(id => id !== 'necromancer')) {
    const j = { head: new Group() };
    const material = new MeshStandardMaterial();
    fit(j.head, portrait(j, id, '#eda779', material, null, true), material);
    assert.notEqual(j.browL, j.browR);
    assert.equal(j.eyes.parent, j.head);
    assert.equal(j.fringe.parent, j.head);
    j.head.traverse(o => {
      if (!o.isMesh) return;
      const { normal, position, color } = o.geometry.attributes;
      for (const a of [normal, position, color]) {
        assert.equal(a.count, position.count);
        assert.ok(a.array.every(Number.isFinite), id);
      }
    });
    disposeTree(j.head);
  }
});

test('garments blend across moving joints and preserve the bind pose', () => {
  const object = new Group(), material = new MeshStandardMaterial();
  const hips = joint(object, 0, .86), chest = joint(hips, 0, .1);
  const upper = joint(chest, .28, .44), fore = joint(upper, 0, -.27), hand = joint(fore, 0, -.27);
  const thigh = joint(hips, .12, -.04), shin = joint(thigh, 0, -.4);
  const sections = [sleeve(upper, fore, hand, 1, '#abc', '#def'), leggings(thigh, shin, '#abc', '#123')];
  mantle(sections, chest, '#abc', '#def', '#fed', .55, 1.1);
  vestments({ hips }, '#abc', '#def', '#fea', '#eee', sections, material);
  const mesh = bindGarments({ object }, material, sections);
  const { skinWeight, skinIndex, position } = mesh.geometry.attributes;
  const mixed = new Set();
  const v = new Vector3(), u = new Vector3();
  for (let i=0; i<position.count; i++) {
    const weight = skinWeight.getY(i);
    assert.ok(Math.abs(skinWeight.getX(i) + weight - 1) < .00001);
    if (weight > 0 && weight < 1) mixed.add(mesh.skeleton.bones[skinIndex.getY(i)]);
    u.fromBufferAttribute(position, i);
    assert.ok(mesh.applyBoneTransform(i, v.copy(u)).distanceTo(u) < .00001);
  }
  for (const bone of [fore, hand, shin]) assert.ok(mixed.has(bone));
  fore.rotation.x = -1.3;
  object.updateMatrixWorld(true);
  u.fromBufferAttribute(position, 0);
  assert.ok(mesh.applyBoneTransform(0, v.copy(u)).distanceTo(u) > .2);
  disposeTree(object);
});
