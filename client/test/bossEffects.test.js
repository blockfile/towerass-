import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { BOSSES, PATTERNS, inShape } from '@ascension/shared';
import { BossEffects, traceStrike } from '../src/fight/bossEffects.js';
import { ATTACK_STYLE } from '../src/fight/attackStyle.js';
import { GOLD, Mark } from '../src/fight/telegraph.js';
import { clearing, keepClear } from '../src/three/clear.js';

test('curved world-space strike paths and player spell masks agree with the server', () => {
  for (const [k, kind] of [['snake', 6], ['bow', 7], ['fork', 8]]) {
    for (const yaw of [0, 1.1, 2.8, -2, 2 * Math.PI]) {
      const s = { k, x: 2, z: -5, len: 15, bend: 3.8, yaw, w: 1.65 };
      const m = new Mark(s, GOLD, { tint: '#96abce' });
      m.uniforms.alpha.value = 1;
      keepClear([m]);
      const e = clearing.warnings.value[0].elements;
      assert.deepEqual(e.slice(0, 7), [kind, s.x, s.z, yaw, s.len, s.w / 2, s.bend]);
      let seen = 0;
      traceStrike(s, .5, (x, z) => {
        assert.ok(inShape(s, x, z, .001));
        seen++;
      });
      assert.equal(seen, k === 'fork' ? 52 : 30);
      m.dispose();
    }
  }
  keepClear([]);
});

test('all 300 moves build bounded meshes and clear on interrupt in both motion settings', () => {
  const root = new THREE.Group();
  const fx = new BossEffects(root);
  for (const { signatures, ultimate, property } of BOSSES) {
    assert.ok(ATTACK_STYLE[property]);
    for (const id of [...signatures, ultimate]) {
      const marks = PATTERNS[id].steps.map(step => ({
        school: property, volley: step.shots, s: step.shape && { ...step.shape, x: 0, z: 0, yaw: .2 },
        t0: 0, flash: .5, hit: 1, turn: step.turn ?? 0, gold: !!step.parry,
        foe: { x: 0, z: 0, radius: .95, rawYaw: .2 },
      }));
      for (const calm of [false, true]) {
        fx.update(marks, [], .85, calm);
        assert.ok(root.children.some(m => m.count > 0), id);
        for (const m of root.children) {
          assert.ok(m.count <= m.instanceMatrix.count);
          assert.ok(m.instanceMatrix.array.subarray(0, m.count * 16).every(Number.isFinite), id);
        }
      }
    }
  }
  fx.update([], [], .9, false);
  assert.ok(root.children.every(m => !m.count));
  fx.dispose();
  assert.equal(root.children.length, 0);
});
