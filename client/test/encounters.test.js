import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Group, Vector3 } from 'three';
import { ARENA } from '@ascension/shared';
import { createEncounters } from '../src/three/encounters.js';
import { roomMask } from '../src/three/roomMask.js';

function room(t) {
  const game = { root: new Group(), units: new Map(), ground: ARENA };
  const effects = createEncounters(game);
  t.after(() => effects.dispose());
  const layer = game.root.children[0];
  const paint = (markers, now = 0) => effects.update([{ markers }], now);
  return { game, effects, layer, paint };
}

test('encounter markers follow a live target until a verdict locks, even with reduced motion', (t) => {
  const { game, paint, layer } = room(t);
  game.calm = true;
  game.units.set(11, { x: 3, z: -1 });
  const mark = { id: 7, kind: 'judgment', x: .5, z: 0, r: 3.3, start: 2, until: 7, target: 11 };
  paint([mark], 4);
  const field = layer.children[0];
  const { uniforms } = field.children[0].material;
  assert.deepEqual(field.position.toArray(), [3, 0, -1]);
  assert.equal(uniforms.elapsed.value, .4);
  assert.equal(uniforms.time.value, 0);
  delete mark.target;
  paint([mark], 6);
  assert.deepEqual(field.position.toArray(), [.5, 0, 0]);
  assert.equal(uniforms.elapsed.value, .8);
});

test('the dangerous exterior reaches the far edge while the safe radius tracks the server', (t) => {
  const { paint, layer } = room(t);
  const mark = { id: 1, kind: 'collapse', x: 3, z: 4, r: 9, outer: true, start: 1, until: 4 };
  paint([mark], 2);
  const ring = layer.children[0].children[0];
  const { uniforms } = ring.material;
  assert.equal(uniforms.roomRadius, roomMask.roomRadius);
  assert.equal(uniforms.outside.value, true);
  assert.ok(ring.scale.x >= ARENA.reach + 5);
  paint([{ ...mark, r: 7 }], 10);
  assert.equal(uniforms.radius.value, 7);
  assert.equal(uniforms.elapsed.value, 1);
});

test('artillery arcs from the cannon while the landing warning stays in place', t => {
  const { paint, layer } = room(t);
  const gun = { id: 'gun', kind: 'cannon', x: 4, z: 1, r: 1.7 };
  const shot = { id: 'shell', kind: 'shell', x: -2, z: -1, r: 2.8, start: 1, until: 3 };
  paint([gun, shot], 2);
  const impact = layer.children[1];
  assert.deepEqual(impact.position.toArray(), [-2, 0, -1]);
  const ball = impact.children[1];
  assert.equal(ball.position.x, 3);
  assert.ok(ball.position.y > 3);
  paint([gun, shot], 3);
  assert.equal(ball.position.length(), 0);
});

test('a brazier becomes a refuge and cleanup frees the shared resources exactly once', () => {
  const game = { root: new Group(), units: new Map(), ground: ARENA };
  const effects = createEncounters(game);
  const layer = game.root.children[0];
  const marker = { id: 1, kind: 'brazier', x: 3, z: 0, r: 2 };
  const marker2 = { ...marker, x: -3 };
  effects.update([{ markers: [marker] }, { markers: [marker2] }], 1);
  assert.equal(layer.children.length, 2);
  const a = layer.children[0], b = layer.children[1];
  assert.equal(a.children[1].getObjectByName('body').children[0].geometry, b.children[1].getObjectByName('body').children[0].geometry);
  const released = new Map();
  function watch() {
    layer.traverse(o => {
      for (const resource of [o.geometry, o.material]) {
        if (!resource || released.has(resource)) continue;
        released.set(resource, 0);
        resource.addEventListener('dispose', () => released.set(resource, released.get(resource) + 1));
      }
    });
  }
  watch();
  effects.update([{ markers: [{ ...marker, kind: 'flame' }] }], 2);
  const flame = layer.children[0];
  assert.equal(flame.name, 'flame');
  assert.ok(flame.getObjectByName('floating'));
  assert.equal(released.get(a.children[0].material), 1);
  assert.equal(released.get(b.children[0].material), 1);
  watch();
  effects.update([], 3);
  assert.equal(layer.children.length, 0);
  effects.dispose();
  assert.equal(game.root.children.length, 0);
  for (const count of released.values()) assert.equal(count, 1);
});

test('all modeled objectives are bounded, and a merchant stays beside the jar after pickup', (t) => {
  const { paint, layer } = room(t);
  const props = 'crystal seal captive courier snare cannon shell banner brazier flame root chest merchant shrine portal platform star switch ice vault tracks spoor keeper secret'.split(' ');
  const markers = props.map(kind => ({ id: kind === 'merchant' ? 'nook' : kind, kind, r: 1.7, x: 0, z: 0, fill: .75 }));
  paint(markers);
  for (const group of layer.children) {
    const [field, model] = group.children;
    assert.ok(model, group.name);
    assert.equal(field.material.uniforms.elapsed.value, .75);
    if (group.name === 'merchant') assert.ok(model.position.x > 1);
    const size = new Box3().setFromObject(model, true).getSize(new Vector3());
    assert.ok(size.x > 0 && size.z > 0 && size.y > 0 && size.y < 2.5, group.name);
    assert.ok(Math.max(size.x, size.z) <= field.material.uniforms.radius.value * 2, group.name);
  }
});
