import assert from 'node:assert/strict';
import test from 'node:test';
import { Group, PerspectiveCamera } from 'three';
import { BUFFS, STATUSES } from '@ascension/shared';
import { auraColor, BuffAuras } from '../src/three/buffAuras.js';

const camera = new PerspectiveCamera();
camera.position.set(4, 9, 7);
camera.lookAt(0, 0, 0);
camera.updateMatrixWorld();
const hero = (...ids) => ({
  kind: 'hero', actor: { object: new Group(), height: 1.95 },
  st: new Map(ids.map(id => [id, { until: 10 }])),
});

test('each attribute buff and class stance produces a finite ribbon mesh', () => {
  const batch = new BuffAuras(new Group());
  for (const id of [...Object.keys(BUFFS), 'windWalker', 'fury', 'falconPact', 'consecrated', 'echo']) {
    assert.ok(STATUSES[id] && auraColor(id), id);
    const u = hero(id);
    batch.update([u], u, 1, camera);
    assert.ok(batch.mesh.visible, id);
    assert.equal(batch.count % 6, 0, id);
    for (const attr of [batch.positions, batch.tints]) {
      assert.ok(attr.array.subarray(0, batch.points * 2 * attr.itemSize).every(Number.isFinite), id);
    }
  }
  batch.dispose();
});

test('a refresh preserves motion, expiration restores the remaining aura, and clearing drops it', () => {
  const root = new Group(), batch = new BuffAuras(root);
  const u = hero('regen', 'fury');
  u.st.get('regen').until = null;
  batch.update([u], u, 2, camera);
  const first = batch.active.get(u.actor);
  assert.equal(first.art.shape, 'flames');
  u.st.set('fury', { until: 12 });
  batch.update([u], u, 11, camera);
  assert.equal(batch.active.get(u.actor), first);
  batch.update([u], u, 12, camera);
  assert.equal(batch.active.get(u.actor).art.shape, 'halo');
  u.st.clear();
  batch.update([u], u, 13, camera);
  assert.equal(batch.mesh.visible, false);
  batch.dispose();
  assert.equal(root.children.length, 0);
});

test('no trails follow downed, hidden, absent or veiled opponents', () => {
  const batch = new BuffAuras(new Group());
  const units = Array.from({ length: 5 }, () => hero('knifeDance'));
  units[0].down = true;
  units[1].gone = true;
  units[2].actor.object.visible = false;
  units[3].veiled = true;
  units[4].kind = 'foe';
  batch.update(units, null, 2, camera);
  assert.equal(batch.count, 0);
  batch.update(units, units[3], 2, camera);
  assert.ok(batch.count > 0);
  batch.dispose();
});

test('sixteen buffed players share a bounded mesh, with motion disabled in calm mode', () => {
  const root = new Group(), batch = new BuffAuras(root);
  const units = Array.from({ length: 16 }, (_, i) => {
    const u = hero('fury', 'swift', 'stillFlame', 'windWalker');
    u.actor.object.position.x = i * 2;
    return u;
  });
  batch.update(units, units[0], 1, camera, 1);
  const full = batch.points;
  assert.equal(root.children.length, 1);
  assert.ok(full * 2 < batch.positions.count);
  assert.ok(batch.indices.array.subarray(0, batch.count).every(i => i < full * 2));
  batch.update(units, units[0], 2, camera, .4, true);
  assert.ok(batch.points < full);
  const before = batch.positions.array.slice();
  batch.update(units, units[0], 4, camera, .4, true);
  assert.deepEqual(batch.positions.array, before);
  batch.clear();
  assert.equal(batch.mesh.geometry.drawRange.count, 0);
  batch.dispose();
});
