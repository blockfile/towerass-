import assert from 'node:assert/strict';
import test from 'node:test';
import { makeDrums, makeImpacts } from '../src/fight/percussion.js';
import { themes } from '../src/fight/themes.js';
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

test('each location has its own tune, with a playable part for every measure', () => {
  const tunes = new Set();
  for (const { tune, chords } of Object.values(themes)) {
    assert.equal(tune.length, chords.length);
    assert.ok(!tunes.has(JSON.stringify(tune)));
    tunes.add(JSON.stringify(tune));
    for (const measure of tune) for (const [beat, note, length] of measure) {
      assert.ok(Number.isInteger(beat) && beat >= 0 && beat < 8);
      assert.ok(note > 0 && note <= 127 && length > 0 && beat + length <= 8);
    }
  }
});

test('percussion and impact buffers have bounded peaks and quiet edges', () => {
  const ctx = { createBuffer(_, size) {
    const data = new Float32Array(size);
    return { getChannelData: () => data };
  } };
  const impacts = makeImpacts(ctx);
  const rms = (data) => Math.sqrt(data.reduce((sum, v) => sum + v * v, 0) / data.length);
  for (const [name, sample] of Object.entries({ ...impacts, ...makeDrums(ctx) })) {
    const pcm = sample.getChannelData(0);
    assert.ok(pcm[0] === 0 && pcm.at(-1) === 0, name);
    assert.ok(pcm.every(v => Math.abs(v) <= 1) && rms(pcm) > .01, name);
  }
  // The extra crack on a crit should be audible after a normal hit has decayed.
  const tail = (sound) => rms(sound.getChannelData(0).slice(800, 2100));
  assert.ok(tail(impacts.crit) > 1.5 * tail(impacts.hit));
});

test('each score loops on one clock, even across pauses and scene changes', (t) => {
  const clocks = new Set();
  t.mock.method(globalThis, 'setInterval', (fn) => { clocks.add(fn); return fn; });
  t.mock.method(globalThis, 'clearInterval', (fn) => clocks.delete(fn));
  t.mock.method(globalThis, 'setTimeout', (fn) => fn());
  const starts = [];
  const check = (value, time) => assert.ok(Number.isFinite(value) && Number.isFinite(time));
  const param = { setValueAtTime: check, exponentialRampToValueAtTime: check, linearRampToValueAtTime: check, setTargetAtTime: check, cancelScheduledValues() {} };
  const node = { connect() { return this; }, disconnect() {}, setPeriodicWave() {}, gain: { ...param }, pan: {}, frequency: { ...param }, detune: param, delayTime: {}, playbackRate: {},
    start(at) { starts.push(at); }, stop(at) { assert.ok(at > starts.at(-1)); } };
  let buffers = 0;
  const ctx = {
    sampleRate: 48000, currentTime: 0, createPeriodicWave: () => ({}), createOscillator: () => node,
    createGain: () => node, createStereoPanner: () => node, createConvolver: () => node,
    createBiquadFilter: () => node, createBufferSource: () => node,
    createBuffer(_, size) {
      buffers++;
      return { getChannelData: () => new Float32Array(size) };
    },
  };
  const set = createScore(ctx, node);
  const initial = buffers;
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
    assert.equal(buffers, initial);
    const before = starts.length;
    ctx.currentTime += 300;
    tick();
    assert.ok(starts.length - before < 30);
    assert.ok(starts.slice(before).every((at) => at >= ctx.currentTime));
  }
  set(null);
  assert.equal(clocks.size, 0);
});
