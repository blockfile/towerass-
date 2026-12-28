import assert from 'node:assert/strict';
import test from 'node:test';
import { ELEMENTS } from '@ascension/shared';
import { blowStyle, placeBlow } from '../src/fight/blows.js';

test('only an actual critical hit has a CRIT label, independent of strength', () => {
  for (const [flags, tone] of [[{}, 'damage'], [{ up: 1 }, 'strong'], [{ a: 1 }, 'strong'], [{ low: 1 }, 'low']]) {
    const e = { ...flags, e: 'fire' };
    const color = e.low ? '' : ELEMENTS.fire.color;
    assert.deepEqual(blowStyle(e), { tone, color, tag: null });
    assert.deepEqual(blowStyle({ ...e, crit: 1 }), { tone, color, tag: 'CRIT' });
  }
});

test('combo bursts use the combo element and copied damage is labelled separately', () => {
  assert.deepEqual(blowStyle({ c: 'overload' }), { tone: 'damage', color: ELEMENTS.lightning.color, tag: null });
  assert.deepEqual(blowStyle({ echo: 1, e: 'shadow' }), { tone: 'damage', color: ELEMENTS.shadow.color, tag: 'Echo' });
});

test('a burst of six hits stays separate beside the same boss on phones and desktop', () => {
  for (const [width, height, top] of [[320, 568, 180], [390, 844, 180], [844, 390, 70], [1440, 900, 100]]) {
    const occupied = [];
    for (let i = 0; i < 6; i++) {
      const p = placeBlow({ x: width / 2, y: top + 22 }, { width, height }, occupied, true, top);
      assert.ok(p.x > 36 && p.x < width - 36 && p.y > top + 54 && p.y < height);
      if (width === 320) assert.ok(p.x < 190 || p.y < 308, 'potions stay clear on a short phone');
      assert.ok(occupied.every(({ x, y }) => Math.abs(x - p.x) >= 75 || Math.abs(y - p.y) >= 55));
      occupied.push(p);
    }
  }
});

test('property weakness and resistance keep independent critical and echo labels', () => {
  assert.equal(blowStyle({ rate: 140, e: 'fire' }).tone, 'strong');
  assert.equal(blowStyle({ rate: 65, e: 'poison' }).tone, 'low');
  assert.equal(blowStyle({ rate: 140, crit: 1 }).tag, 'CRIT');
  assert.equal(blowStyle({ rate: 65, echo: 1 }).tag, 'Echo');
});
