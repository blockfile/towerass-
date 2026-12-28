import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CARD_DEFS, ELEMENTS, ENEMIES, FAVORED_SIZE, IMBUEMENTS, PROPERTIES, WEAPON_KINDS, bossOf,
  cardValues, heroStats, huntBonuses, huntStrength, makeItem, monsterRank, propertyRate, weaponElement,
} from '../src/index.js';
import { BESTIARY } from '../src/bestiary.js';

test('each encounter has a race, size and tier, and all weaknesses are playable', () => {
  assert.equal(Object.keys(BESTIARY).length, 301);
  assert.deepEqual(Object.keys(BESTIARY).sort(), Object.keys(ENEMIES).sort());
  for (const foe of Object.values(ENEMIES)) {
    assert.ok(['small', 'medium', 'large'].includes(foe.size));
    assert.ok([1, 2, 3, 4].includes(foe.propertyLevel));
    assert.ok(Object.hasOwn(PROPERTIES, foe.property));
    assert.equal(monsterRank(foe, true), foe.rank === 'boss' ? 'Boss' : 'Elite');
    for (const element of Object.keys(PROPERTIES[foe.property])) assert.ok(ELEMENTS[element]);
    if (foe.property !== 'neutral') assert.ok(IMBUEMENTS.some(id => propertyRate(foe, id) > 100), foe.id);
    for (const id of Object.keys(ELEMENTS)) {
      const n = propertyRate(foe, id);
      assert.ok(n >= 35 && n <= 175, foe.id);
    }
  }
  assert.equal(new Set(Object.values(ENEMIES).map(e => e.race)).size, 10);
  assert.deepEqual(Object.keys(FAVORED_SIZE).sort(), WEAPON_KINDS.toSorted());
});

test('race and property are independent and Light only replaces a weaker option', () => {
  const vane = bossOf(3);
  assert.equal(vane.property, 'undead');
  assert.equal(propertyRate(vane, 'fire'), 140);
  assert.equal(propertyRate(vane, 'poison'), 65);
  assert.equal(propertyRate(vane, 'blade'), 100);
  assert.equal(propertyRate({ ...vane, race: 'dragon' }, 'fire'), 140);
  assert.equal(propertyRate({ ...vane, propertyLevel: 4 }, 'fire'), 175);
  assert.equal(weaponElement(vane, 'blade', 'poison', true), 'light');
  assert.equal(weaponElement(vane, 'blade', 'fire', true), 'fire');
  assert.equal(weaponElement(vane, 'blade', 'poison', false), 'poison');
  assert.equal(weaponElement(bossOf(100), 'blade', 'shadow', true), 'shadow');
});

test('every race and property has a stronger endgame card, with bounded stacking', () => {
  const cards = Object.values(CARD_DEFS);
  for (const field of ['race', 'property']) {
    for (const key of new Set(Object.values(ENEMIES).map(f => f[field]))) {
      const pair = cards.filter(c => c.hunt?.[field] === key).sort((a, b) => a.floor - b.floor);
      assert.equal(pair.length, 2, key);
      assert.ok(pair[0].floor <= 80 && pair[1].floor >= 81, key);
      assert.ok(huntStrength(pair[1].floor) > huntStrength(pair[0].floor));
      for (const c of pair) {
        const current = huntBonuses({ [c.id]: c.value });
        const n = field === 'race' ? current.attacks[key] : current.wards[key];
        assert.equal(n, huntStrength(c.floor));
        assert.ok(c.effect.includes(n + '%'));
      }
    }
  }
  const cardsOn = ids => cardValues([{ templateId: 'f3.sword', cards: ids }]);
  assert.equal(huntBonuses(cardsOn(['sunSwallower', 'sunSwallower', 'skyrend'])).attacks.dragon, 20);
  const staff = { ...makeItem({ templateId: 'en.staff', level: 3, rarity: 'common' }), extraSockets: 2 };
  const haste = id => heroStats({ classId: 'mage', level: 20, items: [{ ...staff, cards: [id, id] }] }).castSpeed;
  assert.equal(haste('lastLantern'), .16);
  assert.equal(haste('gravity'), .20);
});
