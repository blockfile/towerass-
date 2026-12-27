import assert from 'node:assert/strict';
import test from 'node:test';
import { PerspectiveCamera, Vector3 } from 'three';
import { frameClimb } from '../src/fight/climb.js';
import { STAIR, stairLane, stairPosition } from '../src/three/stair.js';

const hall = { ax: 4, az: -117, r: 5.5 };
const entry = { x: 2.5, z: hall.az + 4 };

test('the party climbs one tread at a time in separate lanes and finishes at the arch', () => {
  const { n, rise, run } = STAIR;
  for (const lane of [-1.64, -0.82, 0, 0.82, 1.64]) {
    const pos = (progress) => stairPosition(hall, entry, lane, progress);
    assert.deepEqual(pos(0), { ...entry, y: 0 });
    for (let i = 0; i < n; i++) {
      const t = 0.46 + 0.54 * (i + 0.5) * run / (n * run + 0.7);
      const step = pos(t);
      assert.equal(step.x, hall.ax + lane);
      assert.ok(Math.abs(step.y - (i + 1) * rise) < 0.05);
    }
    assert.equal(pos(1).y, n * rise);
    assert.deepEqual(pos(1.25), pos(1));
  }
});

test('six to eight climbers stay inside the rails and reach the landing in two rows', () => {
  for (const n of [6, 7, 8]) {
    const positions = Array.from({ length: n }, (_, i) => {
      const { lane, row } = stairLane(i, n);
      assert.ok(Math.abs(lane) <= 1.65);
      const p = stairPosition(hall, entry, lane, 1, row);
      assert.ok(Math.abs(p.y - STAIR.n * STAIR.rise) < .01);
      return p;
    });
    for (const [i, p] of positions.entries()) for (const q of positions.slice(0, i)) {
      assert.ok(Math.hypot(p.x - q.x, p.z - q.z) >= .8);
    }
  }
});

test('the climb keeps the hero in frame in landscape, portrait and reduced motion', () => {
  for (const aspect of [1.6, 0.46]) for (const calm of [true, false]) {
    const camera = new PerspectiveCamera(40, aspect, 1, 260);
    const position = new Vector3();
    const focus = { x: entry.x, z: entry.z - 0.7 };
    const game = { camera, calm, path: { climb: {}, lab: { stair: hall } }, me: { u: { actor: { object: { position } } } }, focus };
    let view;
    for (let i = 0; i <= 100; i++) {
      const t = game.path.climb.t = i / 100;
      const p = stairPosition(hall, entry, -1.64, t);
      position.set(p.x, p.y, p.z);
      camera.position.set(focus.x, 15.5, focus.z + 11.6);
      frameClimb(game);
      for (const h of [0, 1.7]) {
        const screen = position.clone().add(new Vector3(0, h, 0)).project(camera);
        assert.ok(Math.abs(screen.x) < 1 && Math.abs(screen.y) < 1 && Math.abs(screen.z) < 1, JSON.stringify({ t, aspect, calm, screen }));
      }
      if (calm && view) assert.deepEqual(camera.matrixWorld, view);
      view = camera.matrixWorld.clone();
    }
  }
});
