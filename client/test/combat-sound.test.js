import assert from 'node:assert/strict';
import test, { after, before } from 'node:test';
import { CLASSES, COMBOS, SKILLS, skillAt } from '@ascension/shared';
import { setSound, sfx, unlockSound } from '../src/fight/sound.js';

// Record oscillator and noise-filter starts without a sound card or real-time waits.
let ms = 0;
const voices = [];
const gain = { setTargetAtTime() {}, cancelScheduledValues() {}, setValueAtTime() {}, exponentialRampToValueAtTime() {} };
const node = () => ({ connect: (output) => output, start() {}, stop() {} });
const source = (kind) => ({
  ...node(),
  frequency: {
    setValueAtTime(hz) { voices.push([kind, hz]); },
    exponentialRampToValueAtTime() {},
  },
});
class AudioContext {
  sampleRate = 48000;
  get currentTime() { return ms / 1000; }
  createPeriodicWave() { return {}; }
  createBuffer() { return { getChannelData: () => new Float32Array(1) }; }
  createGain() { return { ...node(), gain: { ...gain } }; }
  createDynamicsCompressor() { return node(); }
  createBufferSource() { return node(); }
  createBiquadFilter() { return { ...source('noise'), Q: {} }; }
  createOscillator() { return source('tone'); }
}
before(() => {
  Object.assign(globalThis, { AudioContext, window: { AudioContext }, document: { hidden: false } });
  test.mock.method(performance, 'now', () => ms);
  unlockSound();
});
after(() => {
  test.mock.restoreAll();
  for (const key of ['AudioContext', 'window', 'document']) delete globalThis[key];
});
const play = (fn, wait = 300) => {
  ms += wait;
  voices.length = 0;
  fn();
  return [...voices];
};

test('a critical strike has a distinct sound and cuts through the first ordinary hit in a volley', () => {
  const normal = play(() => sfx.hit({ e: 'blade' }, false));
  const heavy = play(() => sfx.hit({ e: 'blade' }, true));
  const critical = play(() => sfx.hit({ e: 'blade', crit: 1 }, false));
  assert.equal(new Set([normal, heavy, critical].map(String)).size, 3);
  assert.ok(normal.length && heavy.length && critical.length);
  assert.deepEqual(play(() => sfx.hit({ crit: 1, low: 1 }, true)), critical);
  assert.deepEqual(play(() => {
    sfx.hit({ e: 'blade' });
    for (let i = 0; i < 9; i++) sfx.hit({ crit: 1 });
  }), [...normal, ...critical]);
  for (const event of [{ echo: 1 }, { dot: 'burn' }, { c: 'shatter' }]) assert.deepEqual(play(() => sfx.hit(event)), []);
});

test('all active skills and combos have cues, and each basic attack sounds different', () => {
  const cue = (s) => play(() => s.kind === 'song' ? sfx.song(s.id, true) : sfx.skill(s, true));
  for (const { id, kind } of Object.values(SKILLS)) {
    if (kind === 'chain' || kind === 'passive') continue;
    const skill = skillAt(id);
    assert.ok(cue(skill).length, id);
    if (skill.castTime) assert.ok(play(() => sfx.charge(skill)).length, id);
  }
  for (const id of Object.keys(COMBOS)) assert.ok(play(() => sfx.combo(id, true)).length, id);
  const basics = Object.values(CLASSES).map((hero) => String(cue(skillAt(hero.basic))));
  assert.equal(new Set(basics).size, basics.length);
});

test('near-simultaneous ally spells share a cue without suppressing either warning, and mute silences both', () => {
  const cast = () => sfx.skill(skillAt('fireball'), false);
  assert.ok(play(cast).length);
  assert.deepEqual(play(cast, 20), []);
  const red = play(() => sfx.flash(false), 0);
  const gold = play(() => sfx.flash(true), 0);
  assert.ok(red.length && gold.length);
  assert.notDeepEqual(red, gold);
  setSound(false);
  try {
    assert.deepEqual(play(() => { cast(); sfx.hit({ crit: 1 }); sfx.flash(true); }), []);
  } finally {
    setSound(true);
  }
});
