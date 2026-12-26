import assert from 'node:assert/strict';
import test from 'node:test';
import { Mark, RED, GOLD } from '../src/fight/telegraph.js';
import { clearing, keepClear } from '../src/three/clear.js';

test('active attack warnings reach the effects shader at their position, size and angle', (t) => {
  const hidden = new Mark({ k: 'circle', x: 0, z: 0, r: 2 }, RED);
  const line = new Mark({ k: 'line', x: -3, z: 2, len: 8, w: 5, yaw: 1.2 }, GOLD);
  const ring = new Mark({ k: 'ring', x: 1, z: -4, r: 5, w: 2 }, RED);
  const marks = [hidden, line, ring];
  t.after(() => marks.forEach((m) => m.dispose()));
  line.uniforms.alpha.value = 0.6;
  ring.uniforms.alpha.value = 1;
  keepClear(marks);
  assert.equal(clearing.warned.value, 2);
  const [a, b] = clearing.warnings.value;
  assert.deepEqual(a.elements.slice(0, 8), [3, -3, 2, 1.2, 8, 2.5, 0, 0.6]);
  assert.deepEqual(b.elements.slice(0, 8), [5, 1, -4, 0, 5, 1, 0, 1]);
  keepClear([]);
  assert.equal(clearing.warned.value, 0);
});

test('safe spots use local coordinates and disappear when a warning changes', (t) => {
  const shape = { k: 'safe', x: 2, z: -3, spots: [[5, 1, 1], [-1, -3, 2], [0, 0, 3]] };
  const mark = new Mark(shape, RED);
  t.after(() => mark.dispose());
  mark.uniforms.alpha.value = 1;
  keepClear([mark]);
  const values = clearing.warnings.value[0].elements;
  assert.deepEqual(values.slice(4), [3, 4, 1, 1, -3, 0, 2, 0, -2, 3, 3, 0]);
  mark.set({ ...shape, spots: [[2, -3, 1]] });
  keepClear([mark]);
  assert.deepEqual(values.slice(4), [0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0]);
  keepClear([]);
});
