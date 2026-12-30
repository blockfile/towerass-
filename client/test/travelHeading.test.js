import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3 } from 'three';
import { TrailCamera, rotateMove } from '../src/fight/trailCamera.js';
import { followBends } from '../src/fight/bends.js';
import { TownCamera } from '../src/town/camera.js';

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + ' vs ' + b);

function scene(town, yaw) {
  const view = town ? new TownCamera() : new TrailCamera();
  const camera = new PerspectiveCamera();
  const size = { width: 844, height: 390 };
  const me = { x: 0, y: 0, z: 42, speed: 4 };
  const game = { view, camera, me, size, shake: 0, foes: () => [],
    path: { follow: true, lab: {} }, ground: { cells: [] } };
  if (town) view.behind(me.x, me.z, 0);
  else view.frame(game, .01, 0);
  view.angle = view.yaw = yaw;
  function step(x, z, dt, free = true) {
    const move = town ? view.toGround(x, z, dt)
      : followBends(game, ...rotateMove(x, z, view.yaw), free, dt);
    me.x += move[0] * dt * me.speed;
    me.z += move[1] * dt * me.speed;
    me.yaw = Math.atan2(...move);
    if (town) view.update(dt, camera, size, me);
    else view.frame(game, dt, 0);
    return move;
  }
  return { game, view, camera, step };
}

for (const town of [false, true]) {
  const place = town ? 'town' : 'trail';
  test(place + ' turns behind a held direction without curving the path', () => {
    for (const [x, z] of [[-1, 0], [1, 0], [.45, -.45], [-.55, .04]]) {
      for (const fps of [20, 60]) {
        const yaw = x < 0 ? 3.05 : -3.05;
        const { step, camera } = scene(town, yaw);
        const [dx, dz] = rotateMove(x, z, yaw);
        for (let i = 0; i < fps * 2; i++) {
          const [mx, mz] = step(x, z, 1 / fps);
          near(mx, dx);
          near(mz, dz);
          if (i >= fps * .55) {
            const look = camera.getWorldDirection(new Vector3());
            near((look.x * dx + look.z * dz) / Math.hypot(look.x, look.z), Math.hypot(dx, dz));
          }
        }
        const [fx, fz] = step(0, -1, 1 / fps);
        near(fx * dx + fz * dz, Math.hypot(dx, dz));
      }
    }
  });

  test(place + ' keeps tap and reverse steady, resets on release and respects manual look', () => {
    const { view, step } = scene(town, 0);
    step(-1, 0, .05);
    for (let i = 0; i < 15; i++) step(0, 1, .05);
    near(view.yaw, 0);
    for (let i = 0; i < 15; i++) step(-1, 0, .05);
    near(view.yaw, Math.PI / 2);
    step(0, 0, .05);
    const [x, z] = step(-1, 0, .05);
    near(x, 0);
    near(z, 1);
    view.turn(50, 0, 800);
    const turned = view.yaw;
    for (let i = 0; i < 15; i++) step(1, 0, .05);
    near(view.yaw, turned);
  });
}

test('combat, tactical view and auto-walk release a turn in progress', () => {
  for (const mode of ['combat', 'overhead', 'route']) {
    const { game, view, step } = scene(false, .3);
    for (let i = 0; i < 5; i++) step(1, 0, .05);
    assert.ok(view.yaw < .3);
    if (mode === 'overhead') view.switchView();
    if (mode === 'route') game.path.auto = 0;
    const yaw = view.yaw;
    assert.deepEqual(step(1, 0, .05, mode !== 'combat'), rotateMove(1, 0, yaw));
    assert.equal(view.heading.angle, null);
    if (mode !== 'route') near(view.yaw, yaw);
  }
});
