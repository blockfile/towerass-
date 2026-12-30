import assert from 'node:assert/strict';
import test from 'node:test';
import { Box3 } from 'three';
import { FLOORS, regionOf, bossOf } from '@ascension/shared';
import { floorStyle } from '../src/three/floorStyle.js';
import { guardianArt } from '../src/three/guardianArt.js';
import { realms } from '../src/three/expeditionArt.js';
import { biome } from '../src/three/wildlands.js';
import { landmarkShape } from '../src/three/realmScenery.js';
import { box, taper } from '../src/three/foes/forms.js';

test('each region has distinct scenery and every floor has a compact version', () => {
  const regions = new Map();
  for (const { id } of FLOORS) {
    const region = regionOf(id).id;
    const p = biome(region, id);
    assert.equal(p.region, region);
    for (const small of p.meadow ? [false] : [false, true]) {
      const g = landmarkShape(p, id, id % 2 === 0, true, small);
      const { position, color, flex } = g.attributes;
      const count = g.index?.count ?? position.count;
      assert.ok(count > 0 && count % 3 === 0, region);
      assert.equal(color.count, position.count);
      assert.equal(flex.count, position.count);
      for (const attr of [position, color, flex]) assert.ok(attr.array.every(Number.isFinite), region);
      assert.equal(!!g.userData.wood, region === 'forest');
      if (!small) {
        regions.set(region, p.grass);
        assert.equal(!!g.userData.floating, region === 'celestial' || region === 'unknown');
      }
      g.dispose();
    }
  }
  assert.equal(regions.size, 8);
  assert.equal(new Set(regions.values()).size, regions.size);
});

test('rounded armour stays in its original bounds and follows the upper joint offset', () => {
  const plate = box(2, 1, .8);
  const bounds = new Box3().setFromBufferAttribute(plate.attributes.position);
  assert.ok(bounds.min.distanceTo({ x:-1, y:-.5, z:-.4 }) < 1e-6);
  assert.ok(bounds.max.distanceTo({ x:1, y:.5, z:.4 }) < 1e-6);
  const tapered = taper(1, 2, 3, 1, 2, .5);
  const pos = tapered.attributes.position;
  const tip = [];
  for (let i = 0; i < pos.count; i++) if (pos.getY(i) === 1.5) tip.push(pos.getZ(i));
  assert.ok(tip.length >= 8);
  assert.ok(Math.abs((Math.min(...tip) + Math.max(...tip)) / 2 - .5) < 1e-6);
  plate.dispose();
  tapered.dispose();
});

test('each floor has its own setting and uses its guardian’s true element', () => {
  const unique = new Set();
  for (const { id } of FLOORS) {
    const style = floorStyle(id);
    assert.equal(style.property, bossOf(id).property);
    assert.equal(style.boss, bossOf(id).id);
    unique.add([style.landform, style.scenery, style.road, style.sky, style.motif].join('/'));
    const p = biome(regionOf(id).id, id);
    assert.match(p.sky, /^#[\da-f]{6}$/i);
    const art = guardianArt(style, { ...realms[style.scenery], wall: '#456789', stone: '#aabbcc' });
    assert.ok(art.solid.length && art.glow.length, style.boss);
    for (const g of [...art.solid, ...art.glow]) {
      assert.ok(g.attributes.position.array.every(Number.isFinite), style.boss);
      g.dispose();
    }
  }
  assert.equal(unique.size, 100);
});
