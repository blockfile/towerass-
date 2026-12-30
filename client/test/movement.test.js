import test from 'node:test';
import assert from 'node:assert/strict';
import { movementTime, nextReport, remotePosition, stickMotion } from '../src/fight/movement.js';

test('stick sprint uses deliberate overtravel, releases inside the ring and respects room locks', () => {
  assert.deepEqual(stickMotion(0, 0, true, true), { x: 0, z: 0, sprint: false });
  assert.deepEqual(stickMotion(0, 30, true, false), { x: 0, z: .5, sprint: false });
  assert.deepEqual(stickMotion(0, -60, true, false), { x: 0, z: -1, sprint: false });
  assert.deepEqual(stickMotion(60, 80, true, false), { x: .6, z: .8, sprint: false });
  assert.deepEqual(stickMotion(0, -74, true, false), { x: 0, z: -1, sprint: true });
  assert.equal(stickMotion(60, -80, true, false).sprint, true);
  assert.equal(stickMotion(-120, -20, true, false).sprint, false);
  assert.equal(stickMotion(60, 0, true, true).sprint, true);
  assert.equal(stickMotion(52, 0, true, true).sprint, false);
  assert.equal(stickMotion(100, 0, false, true).sprint, false);
  assert.equal(stickMotion(0, -105, false, false).sprint, false);
});

test('sprint and full deflection scale with the visible stick on short screens', () => {
  for (const r of [48, 52, 64]) {
    assert.deepEqual(stickMotion(0, -r, true, false, r), { x: 0, z: -1, sprint: false });
    assert.equal(stickMotion(0, -r - 10, true, false, r).sprint, true);
    assert.equal(stickMotion(0, -r, true, true, r).sprint, true);
    assert.equal(stickMotion(r, 0, true, true, r).sprint, true);
    assert.equal(stickMotion(r * .8, 0, true, true, r).sprint, false);
    assert.equal(stickMotion(0, 0, true, true, r).sprint, false);
  }
});

test('walking keeps pace on low frame rates without taking a huge step on resume', () => {
  for (const fps of [10, 15, 30, 60]) assert.equal(fps * movementTime(1 / fps), 1);
  assert.equal(movementTime(20), .125);
});

test('send twenty positions each second even at 30 fps, with no catch-up burst after a stall', () => {
  for (const fps of [30, 60, 144]) {
    let last = 0, sent = 0;
    for (let i = 1; i <= fps; i++) {
      const next = nextReport(last, i / fps);
      if (next !== last) sent++;
      last = next;
    }
    assert.equal(sent, 20);
    assert.equal(nextReport(last, 5), 5);
    assert.equal(nextReport(5, 5.01), 5);
  }
});

// A 15 fps phone seen in 30 Hz snapshots, then stopping at x = 2.
const walk = () => Array.from({ length: 20 }, (_, i) => ({
  t: i / 30, rows: new Map([[7, [7, Math.min(2, Math.floor(i / 2) / 3), -1]]]),
}));
test('remote motion advances evenly through repeated positions and settles at the last report', () => {
  const frames = walk(), out = {};
  let last;
  for (let i = 2; i < 19; i++) {
    for (const k of [0, .5]) {
      assert.ok(remotePosition(frames, i, 7, k, out));
      if (last != null && i < 10) assert.ok(Math.abs(out.x - last - 1 / 12) < 1e-6);
      assert.ok(out.x <= 2);
      last = out.x;
    }
  }
  assert.deepEqual(out, { x: 2, z: -1 });
});

test('warps, missing heroes and long gaps fall back to normal snapshot handling', () => {
  const frames = walk();
  assert.equal(remotePosition(frames, 4, 8, .4, {}), false);
  frames[6].rows.get(7)[1] += 20;
  assert.equal(remotePosition(frames, 4, 7, .4, {}), false);
  const delayed = walk();
  delayed[5].t += .2;
  assert.equal(remotePosition(delayed, 4, 7, .4, {}), false);
});
