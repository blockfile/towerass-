import assert from 'node:assert/strict';
import test from 'node:test';
import { daylightAt } from '../src/town/daylight.js';

test('Lastlight shares a repeating 24-minute day across visits', () => {
  for (const [minute, phase] of [[0, 'Night'], [5, 'Dawn'], [8, 'Day'], [17, 'Dusk'], [20, 'Night']]) {
    const time = minute * 60000;
    assert.equal(daylightAt(time).phase, phase);
    assert.deepEqual(daylightAt(time), daylightAt(time + 24 * 60000));
  }
  assert.equal(daylightAt(0).night, 1);
  assert.equal(daylightAt(12 * 60000).day, 1);
});

test('the light changes smoothly through sunrise, sunset and midnight', () => {
  for (const minute of [5, 6, 8, 17, 18, 20, 24]) {
    const before = daylightAt(minute * 60000 - 1);
    const after = daylightAt(minute * 60000 + 1);
    for (const key of ['day', 'night']) {
      assert.ok(Math.abs(before[key] - after[key]) < .0001);
      assert.ok(after[key] >= 0 && after[key] <= 1);
    }
  }
});
