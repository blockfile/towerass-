import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { encounterModel } from '../src/three/encounterProps.js';
import { poseTrap } from '../src/three/traps.js';
import { groveLayer, groveView } from '../src/three/grove.js';

function pose(model) {
  model.updateMatrixWorld();
  return model.children.filter(o => o.visible).map(o => [o.name,...o.matrixWorld.elements]);
}

for (const type of ['press','spike','web','frost','fire','tide','arc','eclipse']) {
  test(type + ' has an independent impact animation with no wind-up', () => {
    const base = encounterModel('trap:'+type, new THREE.MeshStandardMaterial(), new THREE.MeshBasicMaterial());
    assert.deepEqual(base.children.map(o => o.name), ['body','head','drive','spray']);
    let triangles = 0, draws = 0;
    base.traverse(o => {
      if (!o.isMesh) return;
      const g = o.geometry;
      assert.ok(g.attributes.position.array.every(Number.isFinite));
      triangles += (g.index ?? g.attributes.position).count / 3;
      draws++;
    });
    assert.ok(triangles > 0 && triangles <= 3200 && draws <= 6);
    const model = base.clone();
    const marker = {type, yaw:.4, r:2.7};
    const now = 11;
    poseTrap(base, marker, now, false);
    const idle = pose(base);
    poseTrap(model, {...marker, firedAt:now+1}, now, false);
    assert.deepEqual(pose(model), idle);
    assert.equal(model.getObjectByName('spray').visible, false);
    const impact = {...marker, firedAt:now-.18};
    poseTrap(model, impact, now, false);
    assert.notDeepEqual(pose(model)[1], idle[1]);
    assert.equal(model.getObjectByName('spray').visible, true);
    assert.deepEqual(pose(base), idle);
    poseTrap(model, impact, now, true);
    assert.equal(model.getObjectByName('spray').visible, false);
    poseTrap(model, {...marker, firedAt:now-2}, now, false);
    assert.deepEqual(pose(model), idle);
  });
}

test('mobile scenery updates when turning, changing sectors or rotating the phone', t => {
  t.mock.method(THREE.TextureLoader.prototype, 'load', () => new THREE.Texture());
  const camera = new THREE.PerspectiveCamera(55, 2, .1, 100);
  const scene = new THREE.Group();
  const read = groveView();
  const layer = groveLayer(scene, new THREE.BoxGeometry(), [[0,0,-12,1,0],[0,0,12,1,0]], 30);
  const mesh = scene.children[0];
  layer(0,0,read(camera));
  assert.equal(mesh.count, 1);
  assert.equal(mesh.instanceMatrix.array[14], -12);
  const version = mesh.instanceMatrix.version;
  camera.position.x = .1;
  layer(0,0,read(camera));
  assert.equal(mesh.instanceMatrix.version, version);
  camera.rotation.y = Math.PI;
  layer(0,0,read(camera));
  assert.equal(mesh.count, 1);
  assert.equal(mesh.instanceMatrix.array[14], 12);
  const rev = read(camera).revision;
  camera.aspect = .5;
  camera.updateProjectionMatrix();
  assert.ok(read(camera).revision > rev);
  layer(100,0,read(camera));
  assert.equal(mesh.visible, false);
  mesh.castShadow = true;
  layer(0,0,read(camera));
  assert.equal(mesh.count, 2);
  assert.equal(mesh.visible, true);
  layer(0,0,read(camera),true);
  assert.equal(mesh.count, 1);
  assert.equal(mesh.instanceMatrix.array[14], 12);
  assert.deepEqual(mesh.instanceMatrix.updateRanges, [{start:0,count:32}]);
  mesh.material.dispose();
  mesh.geometry.dispose();
  mesh.dispose();
});
