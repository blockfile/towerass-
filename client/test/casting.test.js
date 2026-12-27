import assert from 'node:assert/strict';
import test from 'node:test';
import { skillAt, spellTiming } from '@ascension/shared';

test('Dexterity can let a delayed spell land before a target effect expires', () => {
  const skill = skillAt('cataclysm');
  const lands = (dex) => .08 + spellTiming(skill, { attrs: { dex }, speed: 100 }).wind + skill.delay;
  assert.ok(lands(1) > 1.6);
  assert.ok(lands(100) < 1.6);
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
