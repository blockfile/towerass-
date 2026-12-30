import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3 } from 'three';
import { TOWN_SPAWN, townHeight } from '@ascension/shared';
import { TownCamera } from '../src/town/camera.js';

function scene(width, height, offset = 0) {
  const size = { width, height };
  const view = new TownCamera({ touch: width < 1000 });
  const camera = new PerspectiveCamera(50, width / height);
  const { x, z, yaw } = TOWN_SPAWN;
  const hero = { x: x + offset, z, yaw, y: townHeight(x + offset, z), speed: 0 };
  view.behind(hero.x, z, yaw);
  const update = dt => view.update(dt, camera, size, hero);
  return { view, camera, update };
}

test('Lastlight opens on the crown, crosses the water near the skiffs, then turns into town', () => {
  const { view, camera, update } = scene(1440, 810);
  view.arrive();
  update(0);
  const crown = new Vector3(0, 400, 0).project(camera);
  assert.ok(camera.position.y > 390 && Math.abs(crown.x) < .1 && Math.abs(crown.y) < .5);
  let bay = false;
  let square = false;
  for (let frame = 0; frame < 600 && view.arriving; frame++) {
    const prev = camera.quaternion.clone();
    update(1 / 60);
    const { x, y, z } = camera.position;
    assert.ok(y > 1 && prev.angleTo(camera.quaternion) < .035, 'continuous camera bearing');
    if (x < -60 && y < 6 && z > 79 && z < 105) {
      const boat = new Vector3(-62, 2, 79).project(camera);
      if (Math.abs(boat.x) < .5 && Math.abs(boat.y) < .5 && boat.z < 1) bay = true;
    }
    if (bay && x > -35 && y > 12) square = true;
  }
  assert.ok(bay && square && !view.arriving);
});

test('arrival lands on the live hero camera at offset spawns, including touch and portrait views', () => {
  for (const [width, height, fps, offset] of [[1440, 810, 120, 0], [844, 390, 30, 3], [390, 844, 60, -3]]) {
    const shot = scene(width, height, offset);
    const play = scene(width, height, offset);
    shot.view.arrive();
    const dt = 1 / fps;
    let frames = 0;
    while (shot.view.arriving && frames++ < 10 * fps) {
      const before = shot.camera.position.clone();
      shot.update(dt);
      play.update(dt);
      if (!shot.view.arriving) assert.ok(before.distanceTo(shot.camera.position) < .01);
    }
    assert.ok(!shot.view.arriving);
    assert.ok(shot.camera.position.equals(play.camera.position));
    assert.ok(shot.camera.quaternion.equals(play.camera.quaternion));
  }
});

test('one skip press returns to gameplay immediately without flying through the remaining path', () => {
  const { view, camera, update } = scene(844, 390, 2);
  update(0);
  const eye = camera.position.clone();
  view.arrive();
  update(.03);
  assert.equal(view.skip(), true);
  assert.equal(view.skip(), false);
  update(.03);
  assert.equal(view.arriving, false);
  assert.ok(eye.distanceTo(camera.position) < 1e-6);
});
