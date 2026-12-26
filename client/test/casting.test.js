import assert from 'node:assert/strict';
import test from 'node:test';
import { skillAt } from '@ascension/shared';
import { chances } from '../src/fight/chances.js';

test('a combo lights up only if the spell will land before the poison expires', () => {
  const target = { id: 4, x: 0, z: 3, radius: 0.5, lasts: (effect) => effect === 'poison' ? 11.6 : 0 };
  const hint = (dex) => {
    const me = { x: 0, z: 0, stats: { attrs: { dex }, speed: 100 } };
    return chances([skillAt('cataclysm')], me, target, [target], 10).keys;
  };
  assert.deepEqual(hint(1), {});
  assert.deepEqual(hint(100), { cataclysm: 'poison' });
});

test('a late cancellation suppresses a falling spell without stopping the next cast', async () => {
  const { trackCast, stopCast } = await import('../src/fight/castClock.js');
  const queue = [];
  const game = { at: (time, run) => queue.push({ time, run }) };
  const u = {};
  const falling = { s: 'cataclysm', at: 10, hit: 11.2 };
  trackCast(game, u, skillAt(falling.s), falling);
  queue.filter((e) => e.time <= 11.24).forEach((e) => e.run());
  assert.equal(u.casting, null);
  const next = { s: 'fireball', at: 11.4, hit: 11.8 };
  trackCast(game, u, skillAt(next.s), next);
  stopCast(u, { s: 'cataclysm', at: 6 });
  assert.ok(!falling.cancelled);
  stopCast(u, { s: 'cataclysm', at: 10 });
  assert.ok(falling.cancelled);
  assert.equal(u.casting, next);
  queue.forEach((e) => e.run());
  assert.equal(u.pendingSpells.size, 0);
});
