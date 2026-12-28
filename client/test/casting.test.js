import assert from 'node:assert/strict';
import test from 'node:test';
import { skillAt, spellTiming } from '@ascension/shared';

test('a held shot stays paid while a free tap is available', async () => {
  const { castOffer } = await import('../src/fight/castClock.js');
  const chain = { kind: 'chain', id: 'fletching', until: 4 };
  const answer = { kind: 'answer', id: 'twinShot', until: 4 };
  assert.equal(castOffer(chain, 3, true), null);
  assert.equal(castOffer(chain, 3, false), chain);
  assert.equal(castOffer(answer, 3, true), answer);
  assert.equal(castOffer(answer, 4, false), null);
});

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

test('the channel stays interruptible through its final pulse and a stale cancel cannot stop a new spell', async () => {
  const { trackCast, stopCast } = await import('../src/fight/castClock.js');
  const queue = [];
  const game = { at: (time, run) => queue.push({ time, run }) };
  let released = 0;
  const u = { actor: { relax: () => released++ } };
  const e = { s: 'fountain', at: 1, hit: 1.42, channelUntil: 2.62 };
  trackCast(game, u, skillAt(e.s), e);
  queue.filter(x => x.time < 2).forEach(x => x.run());
  assert.equal(u.casting, e);
  stopCast(u, { s: e.s, at: 0 });
  assert.equal(u.casting, e);
  stopCast(u, e);
  assert.equal(released, 1);
  assert.equal(e.cancelled, true);
  assert.equal(u.casting, null);
  assert.equal(u.pendingSpells.size, 0);
});

test('Wellkeeper places a healing spring and channels light without sharing Blizzard visuals', () => {
  const pool = skillAt('coldSpring', 10);
  assert.equal(pool.fx, 'spring');
  assert.equal(pool.ends.element, 'light');
  assert.ok(pool.aid[0].grant.some(x => x.id === 'regen'));
  const skill = skillAt('fountain');
  assert.equal(skill.element, 'light');
  assert.equal(skill.fx, 'spring');
  const slow = spellTiming(skill, { speed: 100, attrs: { dex: 0 } });
  const quick = spellTiming(skill, { speed: 100, attrs: { dex: 100 } });
  assert.ok(quick.wind < slow.wind);
  assert.ok(Math.abs((quick.dur - quick.wind) - (slow.dur - slow.wind)) < 1e-8);
});
