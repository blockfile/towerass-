import test from 'node:test';
import assert from 'node:assert/strict';
import { VOICE_RATE, VOICE_SAMPLES } from '@ascension/shared';
import { decodeSample, encodeSample } from '../src/net/voiceCodec.js';

test('voice companding preserves polarity, speech levels and silence', () => {
  assert.equal(decodeSample(encodeSample(0)), 0);
  for (let i = -1000; i <= 1000; i++) {
    const x = i / 1000;
    assert.ok(Math.abs(x - decodeSample(encodeSample(x))) < .035 * Math.abs(x) + .0002);
  }
});

test('capture sends 40 ms frames, carries fractional sample times and suppresses silence', async t => {
  let Capture;
  const frames = [];
  globalThis.registerProcessor = (_, value) => { Capture = value; };
  globalThis.AudioWorkletProcessor = class {
    port = { postMessage: data => frames.push(data.frame.slice()) };
  };
  t.after(() => {
    delete globalThis.registerProcessor;
    delete globalThis.AudioWorkletProcessor;
    delete globalThis.sampleRate;
    delete globalThis.currentTime;
  });
  await import('../src/net/voiceCapture.js');
  for (const hz of [44100, 48000]) {
    globalThis.sampleRate = hz;
    const mic = new Capture({ processorOptions: { rate: VOICE_RATE, samples: VOICE_SAMPLES } });
    const second = amplitude => {
      for (let i = 0; i < hz; i += 128) {
        globalThis.currentTime = i / hz;
        const block = new Float32Array(Math.min(128, hz - i));
        for (let j = 0; j < block.length; j++) block[j] = amplitude * Math.sin(2 * Math.PI * 320 * (i + j) / hz);
        mic.process([[block]]);
      }
    };
    frames.length = 0;
    second(0);
    assert.equal(frames.length, 0);
    second(.3);
    assert.equal(frames.length, 25);
    assert.ok(frames.every(f => f.length === VOICE_SAMPLES && f.some(v => decodeSample(v) > .27)));
    second(0);
    assert.ok(frames.length < 35);
  }
});
