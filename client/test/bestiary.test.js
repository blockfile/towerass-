import { buildGuardian } from '../src/three/foes/regalia.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { Box3 } from 'three';
import { ENEMIES, FLOORS } from '@ascension/shared';
import { disposeTree } from '../src/three/kit.js';

const idle = {
  time: 0.7, attack: 0, heavy: false, leap: false, cast: 0,
  guard: 0, hit: 0, death: 0, past: 0, walk: 0, stride: 0,
};
const poses = [
  {}, { walk: 1, stride: 0.72 }, { attack: -1 }, { attack: 1 },
  { attack: -1, heavy: true }, { attack: 1, heavy: true }, { attack: 1, leap: true },
  { cast: 0.62 }, { guard: 1 }, { hit: 1 }, { death: 0.5 }, { death: 1 },
];

function inspect(model, enemy) {
  const { id, rank } = enemy;
  assert.ok(model.height > 0 && model.height <= 4.7, `${id} height ${model.height}`);
  let triangles = 0;
  let draws = 0;
  model.object.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const { attributes, index } = mesh.geometry;
    draws++;
    triangles += (index?.count ?? attributes.position.count) / 3;
    assert.ok(attributes.color.array.every(Number.isFinite), `${id} vertex colours`);
  });
  assert.ok(draws > 0 && draws <= 2, `${id} uses ${draws} draws`);
  assert.ok(triangles > 0 && triangles <= (rank === 'boss' ? 6000 : 2500), `${id} has ${triangles} triangles`);

  // Compute skinned vertex bounds, so a bad joint transform cannot hide behind a static bounding sphere.
  const bounds = new Box3();
  for (const pose of poses) {
    model.animate({ ...idle, ...pose });
    model.object.updateMatrixWorld(true);
    bounds.setFromObject(model.object, true);
    const values = [...bounds.min.toArray(), ...bounds.max.toArray()];
    assert.ok(!bounds.isEmpty() && values.every(Number.isFinite), `${id} failed pose ${JSON.stringify(pose)}`);
    if (pose.death === 1) assert.ok(Math.abs(bounds.min.y) < 0.2, `${id} fell to y=${bounds.min.y}`);
  }
}

test('the Gatekeeper stays within the skinned mesh budget through every attack and death', async () => {
  const { gatekeeper } = await import('../src/three/foes/f001.js');
  const knight = gatekeeper();
  try {
    inspect(knight, ENEMIES.gatekeeper);
  } finally {
    disposeTree(knight.object);
  }
});

test('both Threshold patrols stay within the skinned mesh budget', async () => {
  const models = await import('../src/three/foes/f001.js');
  for (const id of ['cellarRat', 'coldCandle']) {
    const model = models[id]();
    try {
      inspect(model, ENEMIES[id]);
    } finally {
      disposeTree(model.object);
    }
  }
});

test('every upper-floor enemy builds, moves, and stays within the fight render budget', async () => {
  for (const floor of FLOORS.filter((f) => f.id >= 51)) {
    const models = await import(`../src/three/foes/f${String(floor.id).padStart(3, '0')}.js`);
    const ids = [floor.boss, ...floor.minions];
    assert.deepEqual(Object.keys(models).sort(), ids.sort(), `floor ${floor.id}`);
    for (const id of ids) {
      const model = id === floor.boss ? buildGuardian(models[id], ENEMIES[id]) : models[id]();
      try {
        inspect(model, ENEMIES[id]);
      } finally {
        disposeTree(model.object);
      }
    }
  }
});
