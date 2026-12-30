import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera } from 'three';
import { atlasLab, labyrinth, ground, openCells } from '@ascension/shared';
import { rotateMove, TrailCamera } from '../src/fight/trailCamera.js';
import { followBends } from '../src/fight/bends.js';

function road(id, day = 18) {
  const lab = id === 100 ? labyrinth(100, day) : atlasLab(id, day);
  const g = { view: new TrailCamera(), me: { x: lab.start.ax + .7, z: lab.start.az },
    camera: new PerspectiveCamera(), size: { width: 960, height: 450 }, shake: 0, foes: () => [],
    path: { lab, follow: true }, ground: ground(openCells(lab, [])) };
  g.view.frame(g, .03, 0);
  return g;
}

function run(g, dt, speed, limit) {
  const { view, me, path: { lab: { stair } } } = g;
  for (let i = 0; i < limit; i++) {
    const [dx, dz] = followBends(g, ...rotateMove(0, -1, view.yaw), true);
    assert.ok(Math.abs(Math.hypot(dx, dz) - 1) < 1e-6);
    [me.x, me.z] = g.ground.step(me.x, me.z, dx * speed * dt, dz * speed * dt);
    view.frame(g, dt, i * dt);
    if (Math.hypot(me.x - stair.ax, me.z - stair.az) < 1) return true;
  }
  return false;
}

test('holding forward rounds bends from an offset start on every approach, including a low FPS sprint', () => {
  for (const [dt, speed, day] of [[.05, 14, 18], [1/60, 6, 119]]) {
    for (let i = 1; i <= 100; i++) {
      const g = road(i, day);
      assert.ok(run(g, dt, speed, 1600 / (speed * dt)), 'floor ' + i + ' stopped at ' + JSON.stringify(g.me));
    }
  }
});

test('recover at the outside of a turn, release control for manual input, combat and auto-walk', () => {
  const g = road(1);
  g.me = { x: 40, z: -169.35 };
  assert.ok(run(g, .05, 12, 300));
  for (const move of [[1,0], [0,1], [.7,-.7], [0,0]]) assert.deepEqual(followBends(g, ...move, true), move);
  const forward = rotateMove(0, -.75, g.view.yaw);
  assert.deepEqual(followBends(g, ...forward, false), forward);
  g.path.auto = 0;
  assert.deepEqual(followBends(g, .1, -.9, true), [.1, -.9]);
  g.path.auto = null;
  g.view.turn(140, 0, 700);
  assert.deepEqual(followBends(g, ...forward, true), forward);
  assert.equal(g.view.bearing, null);
});
