import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Group, Vector3 } from 'three';
import { SKILLS } from '@ascension/shared';
import { castFx } from '../src/three/spells.js';
import { brushCast, brushPool } from '../src/three/brush.js';

test('every active skill has a finite, bounded release effect which clears after the first pulse', () => {
  const group = new Group();
  const brushes = brushPool(group);
  const check = at => assert.ok(at.toArray().every(Number.isFinite));
  const v = { brushes, gain:1, thrift:1, emit:({at}) => check(at), puff:check,
    chunks:check, beam:(a,b) => { check(a); check(b); } };
  const at = new Vector3(1,0,4), spot = new Vector3(-4,0,6);
  for (const s of Object.values(SKILLS)) {
    if (s.kind === 'passive') continue;
    const c = { ...castFx(s), s, at, spot, yaw:.35, i:0 };
    brushCast(v,c);
    const n = brushes.items.length;
    assert.ok(n > 0 && n <= 3, s.id);
    brushCast(v,{ ...c, i:1 });
    assert.equal(brushes.items.length,n,s.id);
    brushes.update(.14);
    assert.equal(brushes.mesh.count,n,s.id);
    assert.ok(brushes.mesh.instanceMatrix.array.every(Number.isFinite),s.id);
    assert.ok(brushes.mesh.instanceColor.array.every(Number.isFinite),s.id);
    brushes.update(.9);
    assert.equal(brushes.mesh.count,0,s.id);
  }
  assert.deepEqual(at.toArray(),[1,0,4]);
  assert.deepEqual(spot.toArray(),[-4,0,6]);
  brushes.dispose();
  assert.equal(group.children.length,0);
});
