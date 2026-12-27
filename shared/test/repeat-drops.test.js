import assert from 'node:assert/strict';
import test from 'node:test';
import { DIFFICULTIES, FINE_FLOOR, findChances, repeatDrops } from '../src/index.js';

test('repeat wins count relics once and exclude the first-clear gift', () => {
  const { any, relic, legendary } = repeatDrops(100, 'legendary');
  assert.equal(any, 88.4);
  assert.equal(relic, 42);
  // 46.4% ordinary roll at 3%, plus 42% relic roll with Common excluded.
  assert.ok(Math.abs(legendary - 3.142) < 1e-9);
});

test('a repeat win can first give Legendary gear on floor 50 on every difficulty', () => {
  for (const { id } of DIFFICULTIES) {
    assert.deepEqual(repeatDrops(FINE_FLOOR - 1, id), { ...findChances(id), legendary: 0 });
    assert.ok(repeatDrops(FINE_FLOOR, id).legendary > 0);
  }
});
