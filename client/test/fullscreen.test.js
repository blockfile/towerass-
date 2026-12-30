import test from 'node:test';
import assert from 'node:assert/strict';
import { toggleFullScreen, isFullScreen } from '../src/lib/fullscreen.js';

function device() {
  const doc = new EventTarget();
  const events = [];
  const orientation = {
    async lock(direction) { events.push([direction, isFullScreen(doc)]); },
    unlock() { events.push('unlock'); },
  };
  doc.defaultView = { screen: { orientation }, innerWidth: 390, innerHeight: 844 };
  doc.documentElement = {
    async requestFullscreen() {
      await Promise.resolve();
      doc.fullscreenElement = this;
      doc.dispatchEvent(new Event('fullscreenchange'));
    },
  };
  doc.exitFullscreen = () => {
    doc.fullscreenElement = null;
    doc.dispatchEvent(new Event('fullscreenchange'));
  };
  return { doc, events, orientation, toggle: (phone = true) => toggleFullScreen(doc, phone, m => events.push(m)) };
}

test('phone requests landscape after entering fullscreen and releases it on system back or button exit', async () => {
  const { doc, events, toggle } = device();
  await toggle();
  doc.exitFullscreen();
  await toggle();
  await toggle();
  assert.deepEqual(events, [['landscape', true], 'unlock', ['landscape', true], 'unlock']);
  assert.equal(isFullScreen(doc), false);
});

test('desktop fullscreen never locks rotation', async () => {
  const { doc, events, toggle } = device();
  await toggle(false);
  assert.equal(isFullScreen(doc), true);
  await toggle(false);
  assert.deepEqual(events, []);
});

test('rotation denial keeps fullscreen and suggests turning a portrait phone', async () => {
  const { doc, events, orientation, toggle } = device();
  orientation.lock = async () => { throw new Error('unsupported'); };
  await toggle();
  assert.equal(isFullScreen(doc), true);
  assert.match(events[0], /sideways/);
  doc.exitFullscreen();
  doc.defaultView.innerWidth = 900;
  await toggle();
  assert.equal(events.length, 1);
});

test('a browser without fullscreen support never attempts a lock', async () => {
  const { doc, events, toggle } = device();
  doc.documentElement = {};
  await toggle();
  assert.match(events[0], /unavailable/);
  assert.equal(events.length, 1);
});
