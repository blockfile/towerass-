import assert from 'node:assert/strict';
import test from 'node:test';
import { createScore, scoreFor } from '../src/fight/music.js';

test('music follows locations and phases, leaving the result fanfare clear', () => {
  assert.equal(scoreFor('/town'), 'town');
  assert.equal(scoreFor('/shop/market'), 'shop');
  assert.equal(scoreFor('/tower'), 'tower');
  assert.equal(scoreFor('/fight/1', 'way'), 'tower');
  assert.equal(scoreFor('/fight/1', 'wave'), 'battle');
  assert.equal(scoreFor('/fight/1', 'boss'), 'boss');
  assert.equal(scoreFor('/fight/1', 'won'), null);
  assert.equal(scoreFor('/fight/1', 'lost'), null);
});

test('each score loops on one clock, even across pauses and scene changes', (t) => {
  const clocks = new Set();
  t.mock.method(globalThis, 'setInterval', (fn) => { clocks.add(fn); return fn; });
  t.mock.method(globalThis, 'clearInterval', (fn) => clocks.delete(fn));
  t.mock.method(globalThis, 'setTimeout', (fn) => fn());
  const starts = [];
  const check = (value, time) => assert.ok(Number.isFinite(value) && Number.isFinite(time));
  const param = { setValueAtTime: check, exponentialRampToValueAtTime: check, linearRampToValueAtTime: check, setTargetAtTime: check, cancelScheduledValues() {} };
  const node = { connect() { return this; }, disconnect() {}, setPeriodicWave() {}, gain: param, pan: {}, frequency: param, detune: param,
    start(at) { starts.push(at); }, stop(at) { assert.ok(at > starts.at(-1)); } };
  const ctx = { currentTime: 0, createPeriodicWave: () => ({}), createOscillator: () => node, createGain: () => node, createStereoPanner: () => node };
  const set = createScore(ctx, node);
  for (const scene of ['town', 'shop', 'tower', 'battle', 'boss']) {
    set(scene);
    const count = starts.length;
    set(scene);
    assert.equal(starts.length, count);
    assert.equal(clocks.size, 1);
    const [tick] = clocks;
    for (let i = 0; i < 990; i++) {
      ctx.currentTime += .115;
      tick();
    }
    assert.ok(starts.length - count > 100);
    const before = starts.length;
    ctx.currentTime += 300;
    tick();
    assert.ok(starts.length - before < 30);
    assert.ok(starts.slice(before).every((at) => at >= ctx.currentTime));
  }
  set(null);
  assert.equal(clocks.size, 0);
});
