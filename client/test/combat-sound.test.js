import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test, { after, before } from 'node:test';
import { CLASSES, COMBOS, ENEMIES, MAX_ATTACK_RATE, SKILLS, skillAt } from '@ascension/shared';
import { clips, voiceOf } from '../src/fight/combatClips.js';
import { endCombatSound, listenForSound, prepareCombatSound, setSound, setVolume, sfx, soundLevels, unlockSound } from '../src/fight/sound.js';

// Record oscillators, noise filters and cached one-shots without a sound card.
let ms = 0;
const voices = [];
const impactLevels = [];
const active = new Set();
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
  createBuffer(_, size, rate) {
    const data = new Float32Array(size);
    return { getChannelData: () => data, duration: size / rate };
  }
  createGain() { return { ...node(), gain: { ...gain } }; }
  createDynamicsCompressor() { return node(); }
  async decodeAudioData(data) { return { duration: (data.byteLength - 44) / 48000 }; }
  createBufferSource() {
    return {
      ...node(), playbackRate: { value: 1 },
      connect(output) { this.output = output; return output; },
      stop() { active.delete(this); },
      start(when, offset, length) {
        if (length != null) {
          assert.ok(offset + length <= this.buffer.duration);
          assert.ok(this.playbackRate.value > .6 && this.playbackRate.value < 1.3);
          active.add(this);
          voices.push(['clip', Math.round(offset * 1000), Math.round(length * 1000)]);
          impactLevels.push(this.output.gain.value);
          return;
        }
        assert.ok(this.playbackRate.value >= .95 && this.playbackRate.value <= 1.05);
        if (this.output.gain) impactLevels.push(this.output.gain.value);
        voices.push(['buffer', this.buffer.duration]);
      },
    };
  }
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

test('menu sounds respect Effects volume, mute, disabled controls and repeated clicks', () => {
  const handlers = new Map();
  const bind = {
    addEventListener: (key, fn) => handlers.set(key, fn),
    removeEventListener(key, fn) { if (handlers.get(key) === fn) handlers.delete(key); },
  };
  Object.assign(window, bind);
  Object.assign(document, bind);
  const { effects } = soundLevels();
  const off = listenForSound();
  const click = (state = '.btn-primary') => handlers.get('click')({
    isTrusted: true,
    target: { closest: selector => selector.includes('.slab-action') && { matches: query => query.includes(state) } },
  });
  try {
    assert.ok(play(click).length);
    assert.deepEqual(play(click, 15), []);
    assert.deepEqual(play(() => click(':disabled')), []);
    assert.deepEqual(play(() => click('[aria-busy=true]')), []);
    setSound(false);
    assert.deepEqual(play(click), []);
    setSound(true);
    setVolume('effects', 0);
    assert.deepEqual(play(click), []);
  } finally {
    setSound(true);
    setVolume('effects', effects);
    off();
  }
  assert.equal(handlers.size, 0);
});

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

test('rapid attacks preserve the critical rhythm without stacking duplicate contacts', () => {
  for (let i = 0; i < 12; i++) {
    const attack = () => sfx.hit({ crit: i % 2, e: 'blade' });
    const one = play(attack, 140);
    assert.equal(one.filter(([kind, duration]) => kind === 'buffer' && duration < 1).length, 1);
    assert.deepEqual(play(attack, 10), []);
  }
});

test('a streak of critical strikes leaves room for the next warning', () => {
  const crit = () => sfx.hit({ crit: 1 });
  const strike = (wait) => {
    play(crit, wait);
    return impactLevels.at(-1);
  };
  const first = strike(500);
  const repeat = strike(140);
  assert.ok(repeat > 0 && repeat < first);
  play(() => sfx.flash(true), 120);
  assert.ok(strike(20) < repeat);
  assert.equal(strike(500), first);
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

test('every enemy has separate audible attack, hurt and defeat sounds inside the mono WAV', async () => {
  const pcm = await readFile(new URL('../src/fight/combat.wav', import.meta.url));
  assert.equal(pcm.toString('ascii', 8, 12), 'WAVE');
  assert.equal(pcm.readUInt16LE(22), 1);
  assert.equal(pcm.readUInt32LE(24), 24000);
  assert.equal(pcm.readUInt16LE(34), 16);
  assert.equal(pcm.toString('ascii', 36, 40), 'data');
  let end = 44;
  for (const [key, [start, length]] of Object.entries(clips)) {
    const from = 44 + start * 48;
    assert.ok(from >= end, key);
    end = from + length * 48;
    assert.ok(end <= pcm.length, key);
    let peak = 0;
    for (let i = from; i < end; i += 2) peak = Math.max(peak, Math.abs(pcm.readInt16LE(i)));
    assert.ok(peak > 5000 && peak < 32767, key);
    assert.equal(pcm.readInt16LE(from), 0);
    assert.equal(pcm.readInt16LE(end - 2), 0);
  }
  for (const enemy of Object.values(ENEMIES)) {
    const { family } = voiceOf(enemy);
    for (const action of ['Attack', 'Hurt', 'Down']) assert.ok(clips[family + action], enemy.id);
  }
});

test('combat loads once, preserves max-speed crits and limits simultaneous creature calls', async t => {
  const fetchClip = t.mock.method(globalThis, 'fetch', async url => new Response(await readFile(url)));
  await Promise.all([prepareCombatSound(), prepareCombatSound()]);
  assert.equal(fetchClip.mock.callCount(), 1);
  const crit = () => sfx.hit({ crit: 1 });
  const hit = () => sfx.monster(ENEMIES.cellarRat, 'Hurt', 3);
  const dies = () => sfx.monster(ENEMIES.cellarRat, 'Down', 3);
  const interval = 1000 / MAX_ATTACK_RATE;
  assert.ok(clips.flurry[1] < interval);
  assert.deepEqual(play(crit, 600), [['clip', ...clips.critical]]);
  const opening = impactLevels.at(-1);
  for (let i = 0; i < 12; i++) {
    assert.deepEqual(play(() => { crit(); crit(); }, interval), [['clip', ...clips.flurry]]);
    assert.ok(impactLevels.at(-1) < opening);
  }
  assert.deepEqual(play(() => { hit(); hit(); dies(); dies(); }), [['clip', ...clips.ratHurt], ['clip', ...clips.ratDown]]);
  assert.deepEqual(play(() => sfx.monster(ENEMIES.golem, 'Attack', 40)), []);
  assert.deepEqual(play(() => sfx.monster(ENEMIES.golem, 'Attack', 6)), [['clip', ...clips.constructAttack]]);
  assert.deepEqual(play(() => sfx.roar(ENEMIES.embermaw)), [['clip', ...clips.roar]]);
  try {
    setVolume('effects', 0);
    assert.deepEqual(play(() => { crit(); hit(); dies(); }, 900), []);
    setVolume('effects', 78);
    setSound(false);
    assert.deepEqual(play(() => { crit(); hit(); dies(); }, 900), []);
  } finally {
    setSound(true);
    endCombatSound();
  }
  assert.equal(active.size, 0);
});
