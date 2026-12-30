import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../src/index.js';

const rows = Object.entries(G.LOOT_ROWS).flatMap(([floor, list]) => list.map(([id, name, kind, lean]) => ({ floor: Number(floor), id, name, kind, lean, slot: G.WEAPON_KINDS.includes(kind) ? 'weapon' : kind })));
const pieces = Object.values(G.ITEM_TEMPLATES);
const open = G.openPlaces();

test('every floor has the kinds the rule gives it, and three floors in a row bring every slot', () => {
  assert.deepEqual(Object.keys(G.LOOT_ROWS).map(Number), G.FLOORS.map((f) => f.id));
  assert.deepEqual(G.WEAPON_KINDS, G.CLASS_IDS.map((c) => G.CLASSES[c].weapon));
  for (const f of G.FLOORS) {
    assert.deepEqual(G.LOOT_ROWS[f.id].map((r) => r[2]).sort(), G.kindsOn(f.id).sort(), `floor ${f.id}`);
    if (f.id > 98) continue;
    const near = new Set(rows.filter((r) => r.floor >= f.id && r.floor < f.id + 3).map((r) => r.slot));
    assert.equal(near.size, G.SLOT_IDS.length, `floors ${f.id} to ${f.id + 2}`);
  }
});

test('nothing is found on two floors, and no two things share a name', () => {
  assert.equal(new Set(rows.map((r) => r.id)).size, rows.length);
  const seen = new Map();
  for (const t of pieces) {
    const name = t.name.toLowerCase();
    assert.ok(!seen.has(name), `${t.id} and ${seen.get(name)} are both called ${t.name}`);
    seen.set(name, t.id);
    assert.ok(!/['"]/.test(t.name) && t.name === t.name.trim(), `${t.id}: ${t.name}`);
  }
  for (const r of rows) if (/^f\d/.test(r.id)) assert.equal(r.id, `f${r.floor}.${r.kind}`);
});

test('every id resolves, and what is in old bags is still there', () => {
  assert.equal(pieces.filter(t => !t.keeper).length, rows.length - open.length + 100);
  for (const [id, t] of Object.entries(G.ITEM_TEMPLATES)) {
    assert.equal(t.id, id);
    assert.equal(t.region, G.regionOf(t.floor).id, id);
    assert.ok(G.SLOTS[t.slot].leans[t.lean], `${id} leans to ${t.lean}`);
  }
  for (const { prefix, id: region } of Object.values(G.REGIONS)) {
    for (const set of [prefix, `${prefix}2`]) for (const kind of [...G.WEAPON_KINDS, ...G.SLOT_IDS.slice(1)]) assert.equal(G.ITEM_TEMPLATES[`${set}.${kind}`]?.region, region, `${set}.${kind}`);
  }
});

test('a slot never leans the same way twice in a row on the way up', () => {
  for (const slot of G.SLOT_IDS) {
    const way = [...new Map(rows.filter((r) => r.slot === slot).map((r) => [r.floor, r])).values()];
    way.reduce((below, r) => {
      assert.notEqual(r.lean, below.lean, `${slot} on floors ${below.floor} and ${r.floor}`);
      return r;
    });
    for (const lean of Object.keys(G.SLOTS[slot].leans)) assert.ok(way.filter((r) => r.lean === lean).length >= way.length / 4, `${slot} ${lean}`);
  }
  for (const f of G.FLOORS.filter((x) => x.id % 2)) assert.equal(new Set(rows.filter((r) => r.floor === f.id && r.slot === 'weapon').map((r) => r.lean)).size, 1, `weapons of floor ${f.id}`);
});

test('every boss leaves one relic, on its own floor, with a power somebody can use', () => {
  const relics = pieces.filter((t) => t.boss);
  assert.deepEqual(relics.map((t) => t.boss), G.BOSSES.map((b) => b.id));
  assert.equal(new Set(relics.map((t) => JSON.stringify([t.slot, t.power]))).size, 100, 'no two relics are the same but for the name');
  for (const t of relics) {
    assert.equal(t.floor, G.ENEMIES[t.boss].floorId, t.id);
    assert.equal(G.relicOf(t.boss), t);
    assert.notEqual(t.slot, 'weapon');
    assert.ok(G.powerFits(t.power)?.length !== 0, t.id);
    assert.ok(Object.keys(t.power).every((mod) => G.POWERS[mod]) && G.powerWords(t.power).endsWith('.'), t.id);
  }
});

test('all 750 floor drops, 100 boss relics and two exclusive keeper necklaces are named', () => {
  assert.deepEqual(open, []);
  assert.equal(rows.length, 750);
  assert.equal(pieces.length, 852);
  const exclusive = pieces.filter(t => t.keeper);
  assert.deepEqual(exclusive.map(t => t.floor), [60, 98]);
  for (const t of exclusive) {
    assert.equal(t.slot, 'necklace');
    assert.equal(G.SECRET_KEEPERS[t.floor].gear, t.id);
    assert.ok(!G.lootOf(t.floor).includes(t));
    assert.ok(!t.boss && !t.bound);
    assert.deepEqual(G.modsOfItem(G.makeItem({ templateId: t.id, level: t.floor, rarity: 'rare' })), t.power);
    assert.equal(Object.keys(t.power).length, 2);
  }
});

test('each floor gives its own pieces and filters weapons by class', () => {
  for (const f of G.FLOORS) {
    const loot = G.lootOf(f.id);
    assert.deepEqual(loot.map((t) => t.id), G.LOOT_ROWS[f.id].map(([id]) => id), `floor ${f.id}`);
    assert.deepEqual(loot.map((t) => t.weapon ?? t.slot), G.LOOT_ROWS[f.id].map((r) => r[2]), `floor ${f.id}`);
    for (const t of loot) assert.ok(t.region === f.region && t.floor === f.id && !t.boss, `floor ${f.id} ${t.id}`);
    for (const c of G.CLASS_IDS) {
      const mine = G.lootOf(f.id, G.CLASSES[c].weapon);
      assert.equal(mine.length, f.id % 2 ? 3 : 5);
      assert.equal(mine.filter((t) => t.weapon).length, f.id % 2);
    }
  }
});

// ---- worth

const LEVELS = [5, 10, 20, 40, 70, 100];
const SLOTS = Object.values(G.SLOTS);
/** What one share of mana is worth in shares of HP. The number for power does not know mana. */
const MANA = 0.78;
const curve = (stat, level) => G.STATS[stat].base + G.STATS[stat].perLevel * level;
/** Power of a hero in gear with these leanings: { [slot]: lean } */
function powerIn(classId, level, leans) {
  const items = SLOTS.map((s) => {
    const { mana = 0, hp = 0, ...rest } = s.leans[leans[s.id]];
    const stats = { ...rest, hp: hp + mana * MANA };
    return { templateId: 'en.ring', stats: Object.fromEntries(Object.entries(stats).map(([k, m]) => [k, curve(k, level) * m * 1.7])) };
  });
  return G.powerOf(G.heroStats({ classId, level, items }));
}
const plain = Object.fromEntries(SLOTS.map((s) => [s.id, Object.keys(s.leans)[0]]));

test('all ways a slot can lean are worth the same', () => {
  const rng = new G.Rng(11);
  const others = Array.from({ length: 40 }, () => Object.fromEntries(SLOTS.map((s) => [s.id, rng.pick(Object.keys(s.leans))])));
  const mean = (slot, lean) => {
    let sum = 0;
    for (const classId of G.CLASS_IDS) for (const level of LEVELS) for (const o of others) sum += Math.log(powerIn(classId, level, { ...o, [slot]: lean }));
    return Math.exp(sum / (G.CLASS_IDS.length * LEVELS.length * others.length));
  };
  for (const { id, leans } of SLOTS) {
    const worth = Object.keys(leans).map((lean) => mean(id, lean));
    assert.ok(Math.max(...worth) / Math.min(...worth) < 1.015, `${id}: ${worth.map(Math.round)}`);
  }
});

test('no choice of leanings is much stronger than plain gear', () => {
  const all = SLOTS.reduce((list, s) => list.flatMap((x) => Object.keys(s.leans).map((lean) => ({ ...x, [s.id]: lean }))), [{}]);
  for (const level of [10, 50, 100]) {
    const base = powerIn('warrior', level, plain);
    const best = Math.max(...all.map((x) => powerIn('warrior', level, x)));
    assert.ok(best < base * 1.12, `level ${level}: ${(best / base).toFixed(3)}`);
  }
});

test('the best powers in every slot are worth about a tenth', () => {
  for (const classId of G.CLASS_IDS) {
    for (const level of LEVELS) {
      const stats = (mods) => G.heroStats({ classId, level, items: mods.map((power, i) => ({ templateId: i ? 'en.ring' : 'en.sword', rarity: 'legendary', power, stats: { ...G.SLOTS[G.SLOT_IDS[i]].leans[plain[G.SLOT_IDS[i]]] } })) });
      const none = stats(Array(8).fill(null));
      for (const mod of Object.keys(G.POWERS)) {
        const s = stats(Array(8).fill(mod));
        const attack = (x) => x.atk * G.critFactor(x) * G.haste(x);
        const staying = (x) => x.hp / (1 - G.mitigation(x.def, level));
        assert.ok(attack(s) < attack(none) * 1.13, `${classId} ${level} ${mod}: ${(attack(s) / attack(none)).toFixed(3)} damage`);
        assert.ok(staying(s) < staying(none) * 1.14, `${classId} ${level} ${mod}: ${(staying(s) / staying(none)).toFixed(3)} to live on`);
      }
    }
  }
});

test('ordinary boots unlock their fixed power at Mythical, and relics keep their own', () => {
  const rng = new G.Rng(3);
  const roll = (templateId, rarity, classId) => G.rollItem(rng, { templateId, rarity, level: 30, classId });
  for (const classId of G.CLASS_IDS) {
    for (let i = 0; i < 60; i++) {
      for (const [rarity, share] of [['epic', 0.5], ['legendary', 1]]) {
        const item = roll('wa.boots', rarity, classId);
        const { good } = G.POWERS[item.power];
        assert.ok(!good || good.includes(classId), `${classId} ${item.power}`);
        assert.deepEqual(G.modsOfItem(item), { [item.power]: Math.round(G.POWERS[item.power].share * share * 1e4) / 1e4 });
      }
    }
  }
  for (const rarity of ['common', 'uncommon', 'rare']) assert.deepEqual(G.modsOfItem(roll('wa.boots', rarity, 'mage')), {});
  const relic = roll('b.sunder', 'legendary', 'mage');
  assert.equal(relic.power, undefined);
  assert.deepEqual(G.modsOfItem(relic), G.ITEM_TEMPLATES['b.sunder'].power);
  assert.ok(!G.POWERS[roll('wa.boots', 'epic').power].good, 'without a class, one for everybody');
});

test('the level a find needs rises with it, and wearableLevel is its other side', () => {
  for (let level = 2; level <= 116; level++) assert.ok(G.levelNeeded({ level }) >= G.levelNeeded({ level: level - 1 }));
  for (let hero = 1; hero <= 100; hero++) for (let level = 1; level <= 116; level++) assert.equal(G.levelNeeded({ level }) <= hero, level <= G.wearableLevel(hero), `${hero} ${level}`);
});

test('weapons roll the same attack stats and powers regardless of who picks them up', () => {
  for (const weapon of G.WEAPON_KINDS) {
    const owner = G.weaponClass(weapon).id;
    const types = { sword: ['atk'], daggers: ['atk'], staff: ['matk'], mace: ['atk', 'matk'], lute: ['atk', 'matk'], bow: ['atk'], grimoire: ['matk'], knuckles: ['atk'] }[weapon];
    for (let seed = 0; seed < 100; seed++) {
      const roll = classId => G.rollItem(new G.Rng(seed), { classId, templateId: 'en.' + weapon, level: 70, rarity: 'legendary' });
      const item = roll(owner);
      for (const finder of G.CLASS_IDS) assert.deepEqual(roll(finder), item);
      const stats = G.itemStats(item);
      assert.deepEqual(['atk', 'matk'].filter(k => k in stats), types);
      assert.equal(item.subs.length, 4);
      const fits = G.powerFits(G.modsOfItem(item));
      assert.ok(!fits || fits.includes(owner), weapon + ' ' + item.power);
      if (types.length === 1) assert.notEqual(item.power, 'atkPct');
    }
  }
});

test('grimoires use spell attack and grant the Necromancer a fixed build on every weapon floor', () => {
  const starter = G.makeItem({ templateId: 'en.grimoire', level: 1, rarity: 'common' });
  const stats = items => G.heroStats({ classId: 'necromancer', level: 1, items });
  assert.ok(stats([starter]).matk > stats([]).matk);
  assert.equal(stats([starter]).atk, stats([]).atk);
  assert.equal(G.weaponClass('grimoire').id, 'necromancer');
  for (const floor of G.FLOORS) {
    const books = G.lootOf(floor.id).filter(t => t.weapon === 'grimoire');
    assert.equal(books.length, floor.id % 2, floor.id);
    for (const t of books) {
      const book = G.makeItem({ templateId: t.id, level: t.floor, rarity: 'legendary' });
      assert.equal(G.itemProfile(t, book.rarity).affinity, 'necromancer');
      assert.ok(book.stats.matk > 0 && G.itemStats(book).cdr > 0, t.id);
      assert.equal(book.power, t.bound ? undefined : { atk: 'matkPct', crit: 'castSpeed', speed: 'vsStatus' }[t.lean], t.id);
      for (const hero of Object.values(G.CLASSES)) assert.equal(G.canEquip(hero.weapon, book), hero.id === 'necromancer', t.id);
    }
  }
  for (const id of ['matkPct', 'dot', 'vsSlow', 'buffTime']) assert.ok(G.powerFits({ [id]: 1 }).includes('necromancer'));
});

test('every template has a fixed recipe across drops and unlocks extra traits in order', () => {
  for (const t of Object.values(G.ITEM_TEMPLATES)) {
    let unlocked = [];
    for (const rarity of G.RARITIES) {
      const spec = { templateId: t.id, level: t.floor, rarity: rarity.id };
      const item = G.rollItem(new G.Rng(85), { ...spec, classId: 'mage' });
      assert.deepEqual(G.rollItem(new G.Rng(840), { ...spec, classId: 'assassin' }), item, t.id);
      assert.equal(item.subs.length, rarity.subs, t.id);
      assert.equal(Object.keys(G.itemStats(item)).length, Object.keys(item.stats).length + rarity.subs, t.id);
      const order = item.subs.map(s => s.stat);
      assert.deepEqual(order.slice(0, unlocked.length), unlocked, t.id);
      unlocked = order;
      const { affinity } = G.itemProfile(t, rarity.id);
      if (['warrior', 'archer', 'assassin'].includes(affinity)) assert.equal(G.itemStats(item).matk, undefined, t.id);
      if (affinity === 'mage' || affinity === 'necromancer') {
        for (const key of ['crit', 'critDmg', 'atk']) assert.equal(G.itemStats(item)[key], undefined, t.id);
      }
      if (t.slot === 'ring' && !t.boss && !t.bound) assert.ok(item.power && affinity, t.id);
    }
  }
});

test('ring signatures apply in combat, stack with DEX and respect the gear cap', () => {
  const ring = templateId => G.makeItem({ templateId, rarity: 'legendary', level: 70 });
  const assassin = ring('en2.ring');
  const mage = ring('fo2.ring');
  assert.ok(assassin.stats.crit && G.modsOfItem(assassin).critDmg);
  assert.ok(mage.stats.matk && G.modsOfItem(mage).cooldown);
  const stats = items => G.heroStats({ classId: 'mage', level: 70, items });
  assert.ok(stats([mage]).cooldown > 0.05);
  const skill = { cd: 10 };
  const timed = { ...stats([mage]), attrs: { dex: 20 } };
  assert.ok(Math.abs(G.cooldownSeconds(skill, timed) - 9.8 * (1 - timed.cooldown)) < 1e-6);
  assert.equal(stats(Array(8).fill(mage)).cooldown, .2);
  const focus = stats([ring('f20.ring')]);
  assert.equal(focus.castSpeed, .06);
  assert.ok(G.totalCastReduction({ ...focus, attrs: { dex: 20 } }) > .06);
});

test('every ordinary ring has a distinct build and each class has choices', () => {
  const builds = new Set();
  const jobs = new Set();
  const rings = Object.values(G.ITEM_TEMPLATES).filter(t => t.slot === 'ring' && !t.boss);
  for (const t of rings) {
    const { affinity, weights, subs, power } = G.itemProfile(t, 'legendary');
    jobs.add(affinity);
    const recipe = JSON.stringify([weights, subs, power]);
    assert.ok(!builds.has(recipe), t.id);
    builds.add(recipe);
    assert.ok(G.POWERS[power], t.id);
    const fits = G.powerFits(G.modsOfItem(G.makeItem({ templateId: t.id, rarity: 'common', level: 1 })));
    assert.ok(!fits || fits.includes(affinity), t.id);
  }
  assert.equal(builds.size, 50);
  assert.deepEqual(jobs, new Set(G.CLASS_IDS));
});
