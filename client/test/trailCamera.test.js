import assert from 'node:assert/strict';
import test from 'node:test';
import { PerspectiveCamera } from 'three';
import { atlasLab, labyrinth, regionOf } from '@ascension/shared';
import { TrailCamera, entryAngle, rotateMove } from '../src/fight/trailCamera.js';
import { biome, relief } from '../src/three/wildlands.js';

test('every trail starts facing its first lane and movement follows the camera', () => {
  for (let id = 1; id <= 100; id++) {
    const lab = id === 100 ? labyrinth(100, 18) : atlasLab(id, 18);
    const lane = lab.legs[0].find(c => c.k === 'lane');
    const [x,z] = rotateMove(0,-1,entryAngle(lab));
    const dx = lane.bx-lane.ax, dz = lane.bz-lane.az;
    assert.ok((x*dx+z*dz)/Math.hypot(dx,dz) > .999, 'floor '+id);
    assert.ok(biome(regionOf(id).id).grass);
    for (const cell of lab.legs[0]) {
      for (const d of [-cell.r,0]) assert.equal(relief(cell.ax,cell.az,d,id),-.047);
    }
  }
});

test('manual movement and the rotated waypoint indicator agree', () => {
  for (const angle of [-3.1,-.4,0,1.5,Math.PI]) {
    const [x,z] = rotateMove(.4,-.6,angle);
    assert.ok(Math.abs(Math.hypot(x,z)-Math.hypot(.4,.6)) < 1e-6);
    assert.ok(Math.abs(Math.sin(Math.atan2(x,-z)+angle-Math.atan2(.4,.6))) < 1e-6);
  }
});

test('camera pulls back near enemies and returns to tactical framing for the climb and boss', () => {
  const view = new TrailCamera();
  const camera = new PerspectiveCamera(40,1.6,1,260);
  const game = { camera, me:{ x:1,z:2 }, path:{ lab:atlasLab(6,5), follow:()=>{} },
    foes:()=>[], size:{ width:1024,height:640 }, shake:0 };
  const frame = () => view.frame(game,.05,0);
  assert.equal(frame(),true);
  const quietHeight = camera.position.y;
  game.foes = () => [{ x:2,z:2 }];
  for (let i=0;i<20;i++) frame();
  assert.ok(camera.position.y > quietHeight+2);
  view.switchView();
  assert.equal(frame(),false);
  assert.equal(camera.fov,40);
  assert.equal(view.yaw,0);
  view.turn(90,50,1024);
  assert.equal(frame(),true);
  assert.notEqual(view.yaw,0);
  game.path.climb = {};
  assert.equal(frame(),false);
  game.path = null;
  assert.equal(frame(),false);
  assert.equal(view.yaw,0);
  assert.equal(camera.near,1);
});

test('the desktop follow view sees farther up the road and keeps the hero above the hotbar', () => {
  const lab = atlasLab(6, 4);
  function view(touch) {
    const camera = new PerspectiveCamera(40, 16/9, 1, 260);
    const game = { camera, me: { x: 0, z: 0 }, path: { lab, follow() {} },
      foes: () => [], size: { width: 1280, height: 720 }, shake: 0 };
    const follow = new TrailCamera({ touch });
    follow.frame(game, .05, 0);
    const foot = camera.position.clone().set(0, 0, 0).project(camera);
    const dir = camera.getWorldDirection(camera.position.clone());
    const at = camera.position.clone().addScaledVector(dir, (1.55 - camera.position.y) / dir.y);
    return { height: camera.position.y, foot: foot.y, ahead: Math.hypot(at.x, at.z) };
  }
  const desktop = view(false), phone = view(true);
  assert.ok(desktop.height > phone.height + 1);
  assert.ok(desktop.foot > -.85 && desktop.foot < -.2);
  assert.ok(desktop.ahead > 1 && phone.ahead < .3);
});
