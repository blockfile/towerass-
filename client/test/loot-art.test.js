import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { ITEM_TEMPLATES, RARITY_IDS } from '@ascension/shared';
import { variantFile, variantKey } from '../src/art/variant.js';
import { forgeForHand, triangles } from '../src/three/forge/hand.js';
import { weaponVariant } from '../src/three/forge/variants.js';

const pieces = Object.values(ITEM_TEMPLATES);
const pictures = new URL('../src/art/items/', import.meta.url);

test('every item and rarity has its own 256 px transparent WebP within the 16 KiB budget', () => {
  const seen = new Map();
  for (const { id: template } of pieces) for (const rarity of RARITY_IDS) {
    const variant = variantKey(template, rarity);
    const id = variant ?? template;
    const path = variant ? new URL('../public/' + variantFile(variant), import.meta.url) : new URL(template + '.webp', pictures);
    const bytes = readFileSync(path);
    assert.ok(bytes.length <= 16 * 1024, id);
    assert.equal(bytes.toString('ascii', 0, 4), 'RIFF', id);
    assert.equal(bytes.readUInt32LE(4) + 8, bytes.length, id);
    assert.equal(bytes.toString('ascii', 8, 16), 'WEBPVP8X', id);
    assert.ok(bytes[20] & 0x10, id);
    assert.deepEqual([bytes.readUIntLE(24, 3) + 1, bytes.readUIntLE(27, 3) + 1], [256, 256], id);
    const key = createHash('sha256').update(bytes).digest('hex');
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
  const { default: bows } = await import('../src/three/forge/bows.js');
  const { default: knuckles } = await import('../src/three/forge/knuckles.js');
  const { default: books } = await import('../src/three/forge/grimoires.js');
  for (const [id, recipe] of Object.entries({ ...bows, ...books, ...knuckles })) forge.set(id, recipe);
  const expected = pieces.filter((t) => t.weapon && (['bow', 'grimoire', 'knuckles'].includes(t.weapon) || !/^[a-z]{2}\./.test(t.id)));
  assert.deepEqual([...forge.keys()].sort(), expected.map((t) => t.id).sort());
  for (const t of expected) checkWeapon(t, forge.get(t.id));
});

test('every rarity keeps its weapon within the hand budget and supports its skills', () => {
  for (const piece of pieces.filter(t => t.weapon)) {
    for (const rarity of RARITY_IDS.slice(1)) {
      checkWeapon(piece, () => weaponVariant(piece, rarity), rarity);
    }
  }
});

function checkWeapon({ id: template, weapon }, recipe, rarity) {
  const id = variantKey(template, rarity) ?? template;
  for (const side of ['daggers', 'knuckles'].includes(weapon) ? ['R', 'L'] : ['R']) {
    const made = forgeForHand(template, recipe, { side, trim: '#e9a640' });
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
    if (weapon === 'grimoire') {
      made.body.computeBoundingBox();
      const { min, max } = made.body.boundingBox;
      assert.ok(min.x >= -.27 && max.x <= .27 && min.y >= -.32 && max.y <= .32, id);
      assert.ok(max.z - min.z < .3 && max.z - min.z > .1, id);
      if (['rare', 'epic', 'legendary'].includes(rarity)) assert.ok(made.light, id);
    }
    if (weapon === 'lute') assert.ok(made.strings, id);
  }
}
