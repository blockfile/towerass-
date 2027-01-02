import assert from 'node:assert/strict';
import test from 'node:test';
import { PerspectiveCamera, Plane, Raycaster, Vector3 } from 'three';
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

test('isometric lens projects and picks the same ground point after rotation and resize', () => {
  const view = new TrailCamera(), perspective = new PerspectiveCamera(40, 1.6, 1, 260);
  perspective.userData.detail = 'balanced';
  const game = { me:{ x:11,z:17 }, focus:{ x:12,z:15 }, path:null };
  view.allowIso = true;
  view.switchView();
  assert.equal(view.iso, true);
  game.camera = view.lens(game, perspective);
  assert.ok(game.camera.isOrthographicCamera);
  assert.equal(game.camera.userData.detail, 'balanced');
  const plane = new Plane(new Vector3(0,1,0),0);
  for (const [width,height,aside] of [[1280,720,0],[390,844,0],[844,390,1.7]]) {
    game.size = { width,height };
    assert.equal(view.frame(game,.05,0),false);
    view.frameIso(game,1.15,aside);
    const camera = game.camera;
    assert.ok(Math.abs(camera.right / camera.top - width / height) < 1e-8);
    camera.lookAt(game.focus.x + aside, .4, game.focus.z);
    camera.updateMatrixWorld();
    const spot = new Vector3(10,0,14), projected = spot.clone().project(camera);
    const ray = new Raycaster();
    ray.setFromCamera(projected, camera);
    assert.ok(ray.ray.intersectPlane(plane, new Vector3()).distanceTo(spot) < 1e-6);
  }
  game.path = { gate:{ climb:0, list:[] } };
  assert.equal(view.lens(game,perspective),perspective);
  game.path = { climb: {} };
  assert.equal(view.lens(game,perspective),perspective);
  assert.equal(view.activeLens,null);
  game.path = null;
  game.boss = { arrival:{} };
  assert.equal(view.lens(game,perspective),perspective);
  game.boss = null;
  assert.equal(view.lens(game,perspective),game.camera);
  view.switchView();
  assert.equal(view.lens(game,perspective),perspective);
  assert.equal(view.close,true);
  view.switchView();
  assert.equal(view.close,false);
  view.switchView();
  view.turn(10,0,900);
  assert.ok(view.close && !view.iso);
});

test('views without the isometric option still toggle between the original two views', () => {
  const view = new TrailCamera();
  for (const close of [true,false,true,false]) {
    view.switchView();
    assert.equal(view.close,close);
    assert.equal(view.iso,false);
  }
});
