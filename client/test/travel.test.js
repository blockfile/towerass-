import test from 'node:test';
import assert from 'node:assert/strict';
import { placeOnSeat } from '../src/town/seating.js';
import { JUMP_TIME, TOWN_SEATS } from '@ascension/shared';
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

test('landing on a raised seat keeps the jump arc, then sits and returns to the walking position', () => {
  const spot = TOWN_SEATS.find((s) => s.kind === 'fountain rim');
  const seat = { id: spot.id, sitting: true };
  const anchor = { x: spot.x, z: spot.z + 1, y: 0 };
  const fig = { play(name) { this.clip = name; }, stop() { this.clip = null; } };
  const body = { ...anchor, fig, jumpTime: JUMP_TIME / 2 };
  placeOnSeat(body, seat, 0.3);
  assert.equal(body.y, 0);
  assert.equal(fig.clip, undefined);
  body.jumpTime = null;
  placeOnSeat(Object.assign(body, anchor), seat, 0.1);
  assert.deepEqual([body.x, body.y, body.z, body.yaw, body.speed], [spot.x, spot.y, spot.z, spot.yaw, 0]);
  assert.equal(fig.clip, 'perch');
  placeOnSeat(Object.assign(body, anchor), null, 0.1);
  assert.equal(fig.clip, null);
  assert.ok(body.y > 0 && body.y < spot.y);
  placeOnSeat(Object.assign(body, anchor), null, 0.2);
  assert.deepEqual([body.x, body.y, body.z], [anchor.x, anchor.y, anchor.z]);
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
