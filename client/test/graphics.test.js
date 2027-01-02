import test from 'node:test';
import assert from 'node:assert/strict';
import { Group, MeshStandardMaterial, Vector3 } from 'three';
import { CLASSES } from '@ascension/shared';
import { Vfx } from '../src/three/vfx.js';
import { detailFor, FRAME_LIMITS, FramePacer, PARTICLES, preferences, sceneryDistance } from '../src/lib/frameRate.js';
import { FrameBudget, mobileResolution, resolutionRange, resolveGraphics } from '../src/lib/graphics.js';
import { coverage } from '../src/three/surfaces.js';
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

test('phone views render at higher density and limit the total pixel count on tablets', () => {
  const area = 844 * 390;
  assert.deepEqual(mobileResolution('Balanced', 3, area), { min: 1.5, start: 2, max: 2.25 });
  assert.deepEqual(mobileResolution('Saver', 2, area), { min: 1.25, start: 1.5, max: 1.5 });
  assert.equal(mobileResolution('High', 3, area).max, 2.5);
  for (const name of ['Saver', 'Balanced', 'High']) {
    assert.deepEqual(mobileResolution(name, 1, area), { min: 1, start: 1, max: 1 });
    const { min, start, max } = mobileResolution(name, 2, 1194 * 834);
    assert.ok(min >= 1 && min <= start && start <= max && max <= 2);
  }
  const pixels = 1280 * 800;
  assert.ok(pixels * mobileResolution('Balanced', 3, pixels).max ** 2 <= 1_800_001);
});

test('phone Auto preserves detail under load and recovers after it passes', () => {
  for (const preset of ['Saver', 'Balanced']) {
    const { min, start, max } = mobileResolution(preset, 3, 844 * 390);
    const budget = new FrameBudget(min, max);
    let density = start;
    for (let i = 0; i < 400; i++) density = budget.sample(.05, density);
    assert.equal(density, min);
    for (let i = 0; i < 2400; i++) density = budget.sample(1/60, density);
    assert.equal(density, max);
  }
});

test('scenery cutaways follow the active target and leave a clear view without MSAA', () => {
  const context = (samples, antialias) => ({
    getRenderTarget: () => samples == null ? null : { samples },
    getContextAttributes: () => ({ antialias }),
  });
  for (const renderer of [context(null, true), context(2, false)]) {
    assert.match(coverage(renderer, 'clear'), /diffuseColor\.a/);
  }
  for (const renderer of [context(null, false), context(0, true)]) {
    assert.match(coverage(renderer, 'clear'), /discard/);
    assert.doesNotMatch(coverage(renderer, 'clear'), /gl_FragCoord|diffuseColor/);
  }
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
  assert.equal(run(200, 1/54), 1.25); // In the neutral band.
  assert.ok(run(200, 1/48) < 1.25);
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

test('each cape has distinct embroidery on the same deformable cloth mesh', () => {
  const colors = new Set();
  let meshSize;
  for (const role of ['warrior', 'assassin', 'mage', 'cleric', 'necromancer']) {
    const sections = [];
    const bones = mantle(sections, new Group(), role, '#123', '#456', '#789', .55, 1.1);
    assert.equal(sections.length, 1);
    assert.equal(bones.length, 3);
    const { geometry } = sections[0];
    const { position, color } = geometry.attributes;
    meshSize ??= position.count;
    assert.equal(position.count, meshSize);
    assert.equal(color.count, meshSize);
    assert.ok(color.array.every(Number.isFinite));
    colors.add(color.array.join(','));
    geometry.dispose();
  }
  assert.equal(colors.size, 5);
});

test('garments blend across moving joints and preserve the bind pose', () => {
  const object = new Group(), material = new MeshStandardMaterial();
  const hips = joint(object, 0, .86), chest = joint(hips, 0, .1);
  const upper = joint(chest, .28, .44), fore = joint(upper, 0, -.27), hand = joint(fore, 0, -.27);
  const thigh = joint(hips, .12, -.04), shin = joint(thigh, 0, -.4);
  const sections = [sleeve(upper, fore, hand, 1, '#abc', '#def'), leggings(thigh, shin, '#abc', '#123')];
  mantle(sections, chest, 'warrior', '#abc', '#def', '#fed', .55, 1.1);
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

test('performance settings default by input device and reject malformed saved values', () => {
  assert.deepEqual(preferences(null, true), { limit: 60, adaptive: true, meter: false });
  assert.equal(preferences(null, false).limit, 0);
  assert.equal(preferences({ limit: -1 }, true).limit, 60);
  const valid = { limit: 0, adaptive: false, meter: true };
  assert.deepEqual(preferences(valid, true), valid);
});

test('frame pacing preserves fractional ticks and respects slower displays', () => {
  for (const hz of [60, 90, 120, 144, 165]) {
    for (const limit of FRAME_LIMITS) {
      const clock = new FramePacer();
      let frames = 0;
      for (let i = 0; i < hz * 5; i++) if (clock.due(1000 * i / hz, limit)) frames++;
      const target = Math.min(limit || hz, hz);
      assert.ok(Math.abs(frames - target * 5) <= 1, `${frames} frames at ${limit} on ${hz} Hz`);
      assert.equal(clock.target, target);
    }
  }
});

test('an FPS change applies immediately and a stalled frame never creates a burst', () => {
  const clock = new FramePacer();
  assert.equal(clock.due(0, 30), true);
  assert.equal(clock.due(8, 30), false);
  assert.equal(clock.due(16, 90), true);
  assert.equal(clock.due(2350, 90), true);
  assert.equal(clock.due(2355, 90), false);
  assert.equal(clock.due(2360, 0), true);
});

test('adaptive quality responds to the effective FPS target and recovers detail', () => {
  const { min, start, max } = resolutionRange('High', true, 3, 844 * 390);
  assert.ok(1.5 <= min && min < max);
  const budget = new FrameBudget(min, max);
  let density = start;
  const play = (fps, target) => {
    for (let i = 0; i < fps * 20; i++) density = budget.sample(1/fps, density, target);
  };
  play(30, 30);
  assert.equal(density, max);
  assert.equal(budget.pressure, 0);
  play(60, 120);
  assert.equal(density, min);
  assert.equal(budget.pressure, 2);
  play(120, 120);
  assert.ok(density > min && density < max); // Gradual recovery after sustained load.
  play(120, 120);
  assert.equal(density, max);
  assert.equal(budget.pressure, 0);
});

test('large boss groups shed cosmetic effects early and preserve nearby scenery', () => {
  const emit = detail => {
    const fx = { particleScale: PARTICLES[detail], alive: 0, dust: Array.from({ length: 100 }, () => []), gain: 1, thrift: 1 };
    Vfx.prototype.emit.call(fx, { at: new Vector3(), color: '#efdb80', n: 100 });
    return fx.alive;
  };
  assert.equal(emit(detailFor(0, false, true)), 100);
  assert.equal(emit(detailFor(0, true, true)), 68);
  assert.equal(emit(detailFor(2, true, true)), 40);
  assert.equal(emit(detailFor(2, true, false)), 100);
  assert.ok(sceneryDistance(59, 2) < sceneryDistance(59, 1));
  assert.equal(sceneryDistance(12, 2), 12);
  assert.equal(sceneryDistance(0, 2), 0);
});
