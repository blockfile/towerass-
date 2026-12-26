import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { ITEM_TEMPLATES } from '@ascension/shared';
import { forgeForHand, triangles } from '../src/three/forge/hand.js';

const pieces = Object.values(ITEM_TEMPLATES);
const pictures = new URL('../src/art/items/', import.meta.url);

test('every item has its own 256 px transparent WebP within the 16 KiB budget', () => {
  const seen = new Map();
  for (const { id } of pieces) {
    const bytes = readFileSync(new URL(id + '.webp', pictures));
    assert.ok(bytes.length <= 16 * 1024, id);
    assert.equal(bytes.toString('ascii', 0, 4), 'RIFF', id);
    assert.equal(bytes.readUInt32LE(4) + 8, bytes.length, id);
    assert.equal(bytes.toString('ascii', 8, 16), 'WEBPVP8X', id);
    assert.ok(bytes[20] & 0x10, id);
    assert.deepEqual([bytes.readUIntLE(24, 3) + 1, bytes.readUIntLE(27, 3) + 1], [256, 256], id);
    const key = bytes.toString('base64');
    assert.ok(!seen.has(key), `${id} shares the picture of ${seen.get(key)}`);
    seen.set(key, id);
  }
});

async function recipes(folder) {
  const byId = new Map();
  for (const file of readdirSync(folder).filter((name) => /^f\d+\.js$/.test(name))) {
    const { default: floor } = await import(new URL(file, folder));
    for (const [id, recipe] of Object.entries(floor)) {
      assert.equal(file, `f${ITEM_TEMPLATES[id]?.floor}.js`, id);
      assert.equal(typeof recipe, 'function', id);
      assert.ok(!byId.has(id), id);
      byId.set(id, recipe);
    }
  }
  return byId;
}

test('all added equipment and relics have a painter on their floor', async () => {
  const paint = await recipes(new URL('../art/loot/', import.meta.url));
  const expected = pieces.filter((t) => !t.weapon && !/^[a-z]{2}\./.test(t.id));
  const legacy = (await import('../art/items/relics.js')).default;
  assert.deepEqual([...paint.keys(), ...Object.keys(legacy)].sort(), expected.map((t) => t.id).sort());
});

test('each forged weapon builds in hand, including both daggers and the parts used by skills', async () => {
  const forge = await recipes(new URL('../src/three/forge/floors/', import.meta.url));
  const expected = pieces.filter((t) => t.weapon && !/^[a-z]{2}\./.test(t.id));
  assert.deepEqual([...forge.keys()].sort(), expected.map((t) => t.id).sort());
  for (const { id, weapon } of expected) {
    for (const side of weapon === 'daggers' ? ['R', 'L'] : ['R']) {
      const made = forgeForHand(id, forge.get(id), { side, trim: '#e9a640' });
      assert.ok(made.body && triangles(made) <= 900, id);
      for (const mesh of [made.body, made.strings, made.light, made.orb?.geometry].filter(Boolean)) {
        for (const attribute of Object.values(mesh.attributes)) assert.ok(attribute.array.every(Number.isFinite), id);
      }
      if (weapon === 'sword' || weapon === 'daggers') {
        assert.ok(made.rows?.length && made.spine?.length, id);
      } else {
        assert.ok(made.collars.length, id);
      }
      if (weapon === 'staff') {
        assert.ok(made.orb?.geometry && made.orb.at.every(Number.isFinite), id);
        made.body.computeBoundingBox();
        assert.ok(made.body.boundingBox.max.y <= 1.3, id);
      }
      if (weapon === 'lute') assert.ok(made.strings, id);
    }
  }
});
