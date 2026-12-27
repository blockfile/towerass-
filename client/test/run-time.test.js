import assert from 'node:assert/strict';
import test from 'node:test';
import { runTime } from '../src/lib/format.js';

test('run clock keeps whole elapsed seconds and can show long fights', () => {
  assert.equal(runTime(-0.01), '0:00');
  assert.equal(runTime(59.99), '0:59');
  assert.equal(runTime(60), '1:00');
  assert.equal(runTime(3604.9), '60:04');
});
