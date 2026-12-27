import test from 'node:test';
import assert from 'node:assert/strict';
import { JUMP_TIME } from '@ascension/shared';
import { beginJump, advanceJump, jumpHeight, travelPose } from '../src/three/travel.js';

test('local and delayed jumps share the same arc, land and allow a new jump', () => {
  const local = {};
  const remote = {};
  assert.ok(beginJump(local));
  assert.equal(beginJump(local), false);
  assert.equal(beginJump(remote, JUMP_TIME), false);
  assert.ok(beginJump(remote, .2));
  const phase = advanceJump(local, .32);
  assert.equal(advanceJump(remote, .12), phase);
  assert.ok(jumpHeight(phase) > 1);
  assert.equal(advanceJump(local, JUMP_TIME), 0);
  assert.equal(jumpHeight(0), 0);
  assert.ok(beginJump(local));
});

test('a jump moves the skeleton and leaves the grounded actor and shadow in place', () => {
  const body = { x: 3, y: .7, z: 4 };
  const rig = { body: { position: { y: 0 } } };
  for (const name of ['chest', 'head', 'legR', 'legL', 'armR', 'armL', 'shinR', 'shinL']) {
    rig[name] = { rotation: { x: 0, y: 0, z: 0 } };
  }
  beginJump(body);
  travelPose(rig, advanceJump(body, .31), 1, .5);
  assert.equal(body.y, .7);
  assert.ok(rig.body.position.y > 1);
  assert.ok(rig.shinL.rotation.x > 0 && rig.shinR.rotation.x > 0);
  assert.ok(rig.chest.rotation.x > 0 && rig.head.rotation.x < 0);
});
