import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ATTRS, CARD_COPY_LIMIT, CARD_DEFS, DIFFICULTY_IDS, ENEMIES, ITEM_TEMPLATES, MAX_ATTACK_RATE, VARIANT_HUNTS, PATTERNS,
  RARITY_IDS, TOP_FLOOR, attackRate, cardCapacity, cardChance, cardRemovalCost, cardSkill,
  cardText, cardValues, floorOf, heroStats, huntStrength, secondaryBonus, makeItem, regionOf, skillAt, spellTiming, startingAttrs,
} from '../src/index.js';

const cards = Object.values(CARD_DEFS);
const weapons = cards.filter((c) => c.slot === 'weapon');
const slots = ['weapon', 'helmet', 'armor', 'boots', 'gloves', 'ring'];
const equipped = (templateId, ...ids) => ({ templateId, cards: ids });
const weapon = (...ids) => equipped('f3.sword', ...ids);
const gear = (slot, ...ids) => slot === 'weapon' ? weapon(...ids) : equipped('en.' + slot, ...ids);
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, a + ' vs ' + b);

test('each of the 301 floor enemies has its own ID, display name and effect', () => {
  const encountered = [];
  for (let n = 1; n <= TOP_FLOOR; n++) {
    const { name: room, minions, boss } = floorOf(n);
    for (const id of [...minions, boss]) {
      const card = CARD_DEFS[id];
      assert.ok(card, id);
      encountered.push(id);
      assert.equal(card.id, id);
      assert.equal(card.name, ENEMIES[id].name);
      assert.equal(card.rank, id === boss ? 'Boss' : 'Monster', id);
      assert.equal(card.floor, n, id);
      assert.equal(card.room, room, id);
      assert.equal(card.region, regionOf(n).name, id);
      assert.ok(slots.includes(card.slot), id);
      assert.ok(card.family.trim(), id);
      assert.ok(card.value > 0 && Number.isFinite(card.value), id);
      assert.doesNotMatch(card.effect, /@|undefined|NaN/, id);
    }
  }
  assert.equal(encountered.length, 301);
  assert.deepEqual(encountered.sort(), Object.keys(ENEMIES).sort());
  assert.deepEqual(cards.filter(c => c.rank !== 'Variant').map(c => c.id).sort(), encountered);
  assert.equal(cards.filter((c) => c.rank === 'Boss').length, 100);
  assert.equal(cards.filter((c) => c.rank === 'Monster').length, 201);
  assert.equal(cards.filter((c) => c.rank === 'Variant').length, 8);
  assert.equal(cards.length, 309);
  assert.deepEqual(new Set(cards.map((c) => c.slot)), new Set(slots));
  for (const key of ['name', 'effect']) {
    const seen = new Set();
    for (const c of cards) {
      const text = c[key].normalize('NFKC').trim().toLowerCase();
      assert.ok(text && !seen.has(text), c.id + ' duplicates or lacks ' + key);
      seen.add(text);
    }
  }
});

test('each variant is local to its own floor and grants exactly its two advertised attributes', () => {
  const attr = items => heroStats({ classId: 'mage', level: 40, attrs: startingAttrs(), items }).attrs;
  const base = attr([]);
  assert.deepEqual(cards.filter(c => c.rank === 'Variant').map(c => c.id), Object.values(VARIANT_HUNTS).map(v => v.id));
  for (const [floor, { id, base: enemy, move, stats, value, slot }] of Object.entries(VARIANT_HUNTS)) {
    assert.equal(CARD_DEFS[id].floor, Number(floor));
    assert.ok(floorOf(Number(floor)).minions.includes(enemy));
    assert.ok(PATTERNS[move] && !ENEMIES[enemy].patterns.includes(move));
    const recipe = { ...gear(slot, id), stats: {} };
    const expected = { ...base };
    for (const key of stats) expected[key] += value;
    assert.deepEqual(attr([recipe]), expected);
    assert.equal(cardText(id), stats.map(key => key.toUpperCase()).join(' and ') + ' +' + value + '.');
  }
});

test('each boss follows its difficulty odds and regular monsters stay at 0.03% per kill', () => {
  const boss = { normal: .001, hard: .002, nightmare: .003, abyssal: .005, legendary: .01 };
  assert.deepEqual(DIFFICULTY_IDS, Object.keys(boss));
  for (const c of cards) {
    for (const d of DIFFICULTY_IDS) {
      const base = c.rank === 'Boss' ? boss[d] : c.rank === 'Variant' ? .04 : .0003;
      assert.equal(cardChance(c.id, d), base, c.id + ' ' + d);
      const leader = c.rank === 'Monster' && c.floor < TOP_FLOOR;
      assert.equal(cardChance(c.id, d, true), leader ? .0015 : base, c.id + ' ' + d + ' leader');
    }
  }
  for (const id of ['unknown', 'constructor', '__proto__']) {
    assert.equal(cardChance(id, 'normal'), 0);
    assert.equal(cardChance('gatekeeper', id), 0);
    assert.equal(cardText(id), '');
  }
});

test('socket count follows the equipment template across every rarity and forge state', () => {
  const capacities = { atk: 1, speed: 2, crit: 3 };
  const seen = new Set();
  for (const { id: templateId, slot, lean } of Object.values(ITEM_TEMPLATES)) {
    const expected = slot === 'weapon' ? capacities[lean] : Number(slots.includes(slot));
    assert.ok(Number.isInteger(expected), templateId);
    seen.add(expected);
    assert.equal(cardCapacity({ templateId }), expected, templateId);
    for (const rarity of RARITY_IDS) {
      for (const flaw of [undefined, 'cracked', 'broken']) {
        assert.equal(cardCapacity({ templateId, rarity, enhance: 15, flaw }), expected, templateId);
      }
    }
  }
  assert.deepEqual(seen, new Set([0, 1, 2, 3]));
  assert.equal(cardCapacity(), 0);
  assert.equal(cardCapacity({ templateId: 'unknown', slot: 'weapon', lean: 'crit' }), 0);
  for (const level of [1, 50, 100]) {
    assert.deepEqual(cardRemovalCost({ level, enhance: 15, cards: ['gatekeeper'] }), { gold: 50 + 5 * level, core: 1 });
  }
});

test('every tooltip and loadout agree on one copy and the maximum of two identical weapon copies', () => {
  assert.equal(CARD_COPY_LIMIT, 2);
  for (const { id, slot, effect, value } of cards) {
    const original = gear(slot, id);
    assert.equal(cardText(id), effect, id);
    assert.equal(cardText(id, 1), effect, id);
    assert.deepEqual(cardValues([original]), { [id]: value }, id);
    const two = cardText(id, 2);
    // Both bonuses stack. Preserve durations, thresholds and trigger cooldowns.
    const amounts = [...effect.matchAll(/\d+(?:\.\d+)?/g)].filter(([n]) => Number(n) === value);
    assert.ok(amounts.length, id);
    if (slot === 'weapon') {
      const bonus = CARD_DEFS[id].hunt ? huntStrength(CARD_DEFS[id].floor) : secondaryBonus({ [id]: value }, id);
      const digits = /\d+(?:\.\d+)?/g;
      const before = effect.match(digits).map(Number);
      const after = two.match(digits).map(Number);
      assert.equal(effect.replace(digits, '#'), two.replace(digits, '#'), id);
      const scaled = before.filter((n, i) => after[i] !== n);
      assert.deepEqual(scaled, bonus ? [value, bonus] : [value], id);
      before.forEach((n, i) => assert.ok(after[i] === n || after[i] === n * 2, id));
    } else assert.equal(two, effect, id);
    for (const count of [2, 3, 8]) {
      assert.equal(cardText(id, count), two, id);
      const copies = gear(slot, ...Array(count).fill(id));
      assert.deepEqual(cardValues([copies]), { [id]: value * (slot === 'weapon' ? 2 : 1) }, id);
    }
    for (const other of slots) {
      if (slot !== other) assert.deepEqual(cardValues([gear(other, id)]), {}, id + ' on ' + other);
    }
  }
  assert.equal(cardText('theAscendant', 2), 'While Focus is active, deal +14% damage. +16% damage to bosses.');
  assert.equal(cardText('gravity', 2), 'Your channeled spells build +28% more Break. Cast times −20%.');
  assert.equal(cardText('coalheart', 2), 'After using a fire skill, gain +10% attack speed for 5 s.');
  assert.equal(cardText('stairWyrm', 2), 'After a Perfect Dodge, recover 0.4 s of dodge recharge. Once every 5 s.');
});

test('every pair of different weapon cards can share three sockets with one repeated ID', () => {
  for (const a of weapons) for (const b of weapons) {
    if (a.id === b.id) continue;
    const expected = { [a.id]: 2 * a.value, [b.id]: b.value };
    assert.deepEqual(cardValues([weapon(a.id, b.id, a.id)]), expected);
    assert.deepEqual(cardValues([weapon(b.id, a.id, a.id)]), expected);
  }
  const all = [
    weapon('gatekeeper', 'cellarRat', 'sergeantVane'), gear('helmet', 'coldCandle'), gear('gloves', 'footlocker'),
    gear('ring', 'drainSnail'), gear('armor', 'cisternHeart'), gear('boots', 'cisternToad'),
  ];
  const before = structuredClone(all);
  assert.deepEqual(cardValues(all), {
    gatekeeper: 5, cellarRat: 5, sergeantVane: 8, coldCandle: 6, footlocker: 12, drainSnail: 2, cisternHeart: 5, cisternToad: 6,
  });
  assert.deepEqual(all, before);
});

test('legacy gear, unknown IDs, mismatched slots and excess sockets give no extra bonuses', () => {
  assert.deepEqual(cardValues(), {});
  assert.deepEqual(cardValues([{ templateId: 'f3.sword' }, {}, weapon()]), {});
  assert.deepEqual(cardValues([weapon('__proto__', 'unknown', 'constructor')]), {});
  assert.deepEqual(cardValues([equipped('unknown', 'gatekeeper')]), {});
  assert.deepEqual(cardValues([equipped('en2.sword', 'gatekeeper', 'cellarRat')]), { gatekeeper: 5 });
  assert.deepEqual(cardValues([equipped('fo.sword', 'gatekeeper', 'cellarRat', 'sergeantVane')]), { gatekeeper: 5, cellarRat: 5 });
  assert.deepEqual(cardValues([weapon('coldCandle', 'cellarRat', 'gatekeeper', 'sergeantVane')]), { gatekeeper: 5, cellarRat: 5 });
});

function stats(...pieces) {
  const items = pieces.map(({ templateId, cards }) => ({ ...makeItem({ templateId, level: 35, rarity: 'common' }), cards }));
  return heroStats({ classId: 'warrior', level: 35, attrs: startingAttrs(), items });
}

test('attribute cards add to their named stats, including mixed and two-copy combinations', () => {
  const bonuses = {
    polishingCloth: startingAttrs(), hungryTongs: { str: 3 }, puffedCourtier: { vit: 3 },
    moonMole: { agi: 3 }, ringOwl: { int: 3 }, lostLookout: { dex: 3 }, wishbone: { luk: 3 },
    cavePainting: { str: 2, vit: 2 }, lostDigit: { dex: 2, agi: 2 }, rabbitFoot: { luk: 2, agi: 2 },
    twoStarDog: { dex: 4 }, clippedPenny: { luk: 4 },
  };
  for (const [id, bonus] of Object.entries(bonuses)) {
    const { slot } = CARD_DEFS[id];
    const base = stats(gear(slot));
    const boosted = stats(gear(slot, id));
    for (const k of ATTRS) assert.equal(boosted.attrs[k] - base.attrs[k], bonus[k] ?? 0, id + ' ' + k);
  }
  const mixed = stats(weapon('twoStarDog', 'clippedPenny', 'twoStarDog'), gear('helmet', 'polishingCloth'), gear('ring', 'wishbone'));
  assert.deepEqual(mixed.attrs, { str: 2, agi: 2, vit: 2, int: 2, dex: 10, luk: 9 });
});

test('stacked static bonuses affect hero stats and actual attack and casting times', () => {
  const base = stats(weapon());
  const crit = stats(weapon('sergeantVane', 'sergeantVane', 'emptyWaders'));
  close(crit.critDmg - base.critDmg, 16);
  close(attackRate('warrior', crit) / attackRate('warrior', base), 1.04);
  const fast = stats(weapon('emptyWaders', 'emptyWaders'));
  close(attackRate('warrior', fast) / attackRate('warrior', base), 1.08);
  assert.ok(attackRate('warrior', { ...fast, attrs: { agi: 99 } }) <= MAX_ATTACK_RATE);
  const caster = stats(weapon('lastLantern', 'devourHour', 'lastLantern'), gear('helmet', 'bellringer'));
  close(caster.cooldown, .07);
  close(caster.castSpeed, .16);
  const fire = skillAt('fireball');
  close(spellTiming(fire, caster).wind / spellTiming(fire, base).wind, .84);
  const armor = stats(gear('armor'));
  assert.ok(Math.abs(stats(gear('armor', 'cisternHeart')).hp - 1.05 * armor.hp) < 1);
  assert.ok(Math.abs(stats(gear('armor', 'sandcastle')).def - 1.04 * armor.def) < 1);
});

test('skill changes use the right action, amount and unit without mutating the original skill', () => {
  const cast = (name, ...pieces) => {
    const skill = skillAt(name);
    const before = structuredClone(skill);
    const modified = cardSkill(skill, cardValues(pieces));
    assert.deepEqual(skill, before);
    return modified;
  };
  const buff = cast('ironResolve', weapon('stamper', 'stamper'), gear('helmet', 'oathCandle'));
  close(buff.cd, .84 * skillAt('ironResolve').cd);
  close(buff.mana, .92 * skillAt('ironResolve').mana);
  close(cast('fireball', weapon('stamper')).cd, skillAt('fireball').cd);
  close(cast('fireball', gear('helmet', 'misblownSwan')).mana, .96 * skillAt('fireball').mana);
  close(cast('fireball', gear('helmet', 'foldedPlan')).mana, skillAt('fireball').mana);
  close(cast('starfall', gear('helmet', 'foldedPlan')).mana, .95 * skillAt('starfall').mana);
  close(cast('hymnOfValor', weapon('muffledDrum', 'muffledDrum')).time, skillAt('hymnOfValor').time + 1);
  close(cast('thornSnare', gear('gloves', 'cartographer')).r, skillAt('thornSnare').r + .4);
  close(cast('mend', gear('gloves', 'pettyRuler')).aid[0].r, skillAt('mend').aid[0].r + .5);
  close(cast('spellweave', gear('gloves', 'feathered')).aid[0].r, skillAt('spellweave').aid[0].r + 1.5);
});
