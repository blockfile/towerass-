import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../src/index.js';

const MODELS = ['bat', 'golem', 'slime', 'wolf', 'sprout', 'spider', 'wisp', 'colossus', 'broodmother', 'treant', 'wyrm', 'serpent', 'scarab', 'seraph', 'reaper', 'orrery', 'king', 'hollow', 'gatekeeper', 'priest', 'rat', 'candle', 'toad', 'snail', 'mimic', 'crab', 'crow', 'bellcap', 'moth', 'boar', 'warrior', 'assassin', 'mage', 'cleric', 'bard'];
const ADORN = ['crown', 'horns', 'halo', 'spikes', 'wings', 'chains', 'crystals', 'banner'];

test('drop chances total 100% and match the document, with Mythic folded into Legendary', () => {
  assert.ok(Math.abs(G.RARITIES.reduce((s, r) => s + r.chance, 0) - 1) < 1e-9);
  assert.deepEqual(G.RARITIES.map((r) => r.chance), [0.65, 0.23, 0.09, 0.025, 0.005]);
});

test('difficulty multipliers match section 3.4', () => {
  assert.deepEqual(G.DIFFICULTIES.map((d) => [d.strength, d.reward]), [[1, 1], [1.5, 1.3], [2.2, 1.7], [3.2, 2.3], [4.5, 3]]);
});

test('100 floors in the document’s 8 regions, with no gap', () => {
  assert.equal(G.FLOORS.length, 100);
  assert.deepEqual(Object.values(G.REGIONS).map((r) => r.floors), [[1, 5], [6, 10], [11, 20], [21, 30], [31, 40], [41, 50], [51, 75], [76, 100]]);
  for (const f of G.FLOORS) assert.equal(f.region, G.regionOf(f.id).id);
  assert.equal(new Set(G.FLOORS.map((f) => f.name)).size, 100);
});

test('100 different bosses: id, name, title, look and attacks', () => {
  assert.equal(G.BOSSES.length, 100);
  const distinct = (f) => new Set(G.BOSSES.map(f)).size;
  assert.equal(distinct((b) => b.id), 100);
  assert.equal(distinct((b) => b.name), 100);
  assert.equal(distinct((b) => b.title), 100);
  assert.equal(distinct((b) => JSON.stringify([b.model, b.palette, b.adorn])), 100);
  assert.equal(distinct((b) => JSON.stringify([[...b.patterns].sort(), [...b.later].sort()])), 100);
});

test('every reference resolves', () => {
  const lesser = Object.values(G.ENEMIES).filter((e) => e.rank === 'minion');
  assert.equal(Object.keys(G.ENEMIES).length, 100 + lesser.length);
  for (const e of lesser) assert.ok(G.FLOORS.some((f) => f.minions.includes(e.id)), `${e.id} lives nowhere`);
  for (const p of Object.values(G.PATTERNS)) for (const s of p.steps) if (s.inflict) assert.ok(G.STATUSES[s.inflict.id]?.bad, p.name);
  for (const e of Object.values(G.ENEMIES)) {
    assert.ok(MODELS.includes(e.model), `${e.id} ${e.model}`);
    for (const a of e.adorn) assert.ok(ADORN.includes(a), `${e.id} ${a}`);
    for (const p of [...e.patterns, ...(e.later ?? [])]) assert.ok(G.PATTERNS[p], `${e.id} ${p}`);
    assert.ok(e.speed > 0, e.id);
  }
  for (const r of Object.values(G.REGIONS)) {
    for (const c of Object.values(G.CLASSES)) assert.equal(G.ITEM_TEMPLATES[`${r.prefix}.${c.weapon}`].weapon, c.weapon);
    for (const slot of G.SLOT_IDS.filter((s) => s !== 'weapon')) assert.equal(G.ITEM_TEMPLATES[`${r.prefix}.${slot}`].region, r.id);
  }
  for (const t of Object.values(G.ITEM_TEMPLATES)) if (t.boss) assert.equal(G.regionOf(G.ENEMIES[t.boss].floorId).id, t.region, t.id);
});

test('every floor has three kinds of lesser enemies, and never the same three as the floor below', () => {
  for (const f of G.FLOORS) {
    assert.equal(new Set(f.minions).size, 3, `floor ${f.id}`);
    for (const id of f.minions) assert.equal(G.ENEMIES[id].rank, 'minion', id);
    if (f.id > 1) assert.notDeepEqual([...f.minions].sort(), [...G.floorOf(f.id - 1).minions].sort(), `floor ${f.id}`);
  }
  assert.ok(new Set(G.FLOORS.slice(0, 5).flatMap((f) => f.minions)).size >= 12, 'the first five floors show a dozen different enemies');
});

test('reaction windows shrink from 0.65 s to 0.33 s and always leave room for a dodge', () => {
  assert.equal(G.leadOf(1), 0.65);
  assert.ok(Math.abs(G.leadOf(100) - 0.33) < 1e-9);
  for (let f = 2; f <= 100; f++) assert.ok(G.leadOf(f) < G.leadOf(f - 1));
  assert.ok(G.leadOf(100) > G.ANSWER.perfect, 'a perfect answer always lands in time');
});

test('recommended party grows by one every 20 floors', () => {
  assert.deepEqual([1, 20, 21, 40, 41, 60, 61, 80, 81, 100].map(G.recommendedParty), [1, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
});

test('floors get harder all the way up, and difficulties on each floor', () => {
  const of = (f, d = 'normal', n = 1) => G.foeStats(G.floorOf(f).boss, f, d, n);
  for (let f = 2; f <= 100; f++) {
    assert.ok(of(f).hp > of(f - 1).hp, `hp ${f}`);
    assert.ok(of(f).atk > of(f - 1).atk, `atk ${f}`);
    assert.ok(G.recommendedPower(f) >= G.recommendedPower(f - 1));
  }
  for (const f of [1, 50, 100]) for (let d = 1; d < 5; d++) assert.ok(of(f, G.DIFFICULTY_IDS[d]).hp > of(f, G.DIFFICULTY_IDS[d - 1]).hp);
  assert.equal(of(100, 'normal', 1).hp, of(100, 'normal', 5).hp, 'a lone hero faces the full party HP');
  assert.ok(of(1, 'normal', 5).hp > of(1, 'normal', 1).hp * 4.9);
});

test('shapes contain what they should', () => {
  const at = (s, x, z) => G.inShape(s, x, z, 0);
  assert.ok(at({ k: 'circle', x: 1, z: 1, r: 2 }, 2, 2));
  assert.ok(!at({ k: 'circle', x: 1, z: 1, r: 2 }, 4, 1));
  const donut = { k: 'donut', x: 0, z: 0, r0: 3, r1: 9 };
  assert.ok(!at(donut, 1, 1) && at(donut, 5, 0) && !at(donut, 10, 0));
  const cone = { k: 'cone', x: 0, z: 0, yaw: 0, r: 4, arc: Math.PI / 2 };
  assert.ok(at(cone, 0, 3) && at(cone, 1, 2) && !at(cone, 3, 1) && !at(cone, 0, -2) && !at(cone, 0, 5));
  assert.ok(at({ ...cone, yaw: Math.PI }, 0, -3));
  const line = { k: 'line', x: 0, z: 0, yaw: Math.PI / 2, len: 6, w: 2 };
  assert.ok(at(line, 5, 0.5) && !at(line, 5, 1.5) && !at(line, -1, 0) && !at(line, 7, 0));
  const safe = { k: 'safe', x: 0, z: 0, spots: [[3, 3, 2]] };
  assert.ok(!at(safe, 3, 3) && at(safe, 0, 0));
});

test('leveling and enhancing never lower a stat', () => {
  const rng = new G.Rng(7);
  for (const classId of G.CLASS_IDS) {
    let prev = G.heroStats({ classId, level: 1 });
    for (let level = 2; level <= 100; level++) {
      const s = G.heroStats({ classId, level });
      for (const k of Object.keys(s)) assert.ok(s[k] >= prev[k], `${classId} ${k} at ${level}`);
      prev = s;
    }
  }
  for (const templateId of Object.keys(G.ITEM_TEMPLATES)) {
    const item = G.rollItem(rng, { templateId, rarity: 'epic', level: 12 });
    let prev = G.itemStats(item);
    for (let enhance = 1; enhance <= 15; enhance++) {
      const s = G.itemStats({ ...item, enhance });
      for (const k of Object.keys(s)) assert.ok(s[k] >= prev[k], `${templateId} ${k} +${enhance}`);
      prev = s;
    }
  }
});

test('enhancement costs rise with level and stop at +15', () => {
  const item = G.rollItem(new G.Rng(1), { templateId: 'en.sword', rarity: 'rare', level: 5 });
  let prev = 0;
  for (let enhance = 0; enhance < 15; enhance++) {
    const cost = G.enhanceCost({ ...item, enhance });
    assert.ok(cost.gold > prev);
    prev = cost.gold;
  }
  assert.equal(G.enhanceCost({ ...item, enhance: 15 }), null);
  assert.equal(G.enhanceChance({ ...item, enhance: 15 }), 0);
  assert.ok(G.enhanceChance({ ...item, enhance: 12, failStreak: 3 }) > G.enhanceChance({ ...item, enhance: 12 }));
  assert.equal(G.enhanceChance({ ...item, enhance: 14, failStreak: 99 }), 1);
});

test('rarer items are stronger and have more extra stats', () => {
  G.RARITIES.reduce((prev, r) => {
    const item = G.rollItem(new G.Rng(3), { templateId: 'fo.sword', rarity: r.id, level: 20 });
    assert.equal(item.subs.length, r.subs);
    if (prev) assert.ok(item.stats.atk > prev.stats.atk);
    return item;
  }, null);
});

test('what an item would change is measured against the piece worn in its slot', () => {
  const rng = new G.Rng(4);
  const roll = (templateId, rarity, level, equipped = false) => ({ ...G.rollItem(rng, { templateId, rarity, level }), equipped });
  const [sword, ring, better] = [roll('en.sword', 'common', 1, true), roll('en.ring', 'common', 1, true), roll('en.sword', 'rare', 8)];
  const hero = { classId: 'warrior', level: 5, skills: { strike: 1, ironResolve: 2 }, items: [sword, ring, better] };
  const power = (...items) => G.powerOf(G.heroStats({ ...hero, items }));
  assert.equal(G.gearChange(hero, better), power(better, ring) - power(sword, ring));
  assert.ok(G.gearChange(hero, better) > 0);
  assert.equal(G.gearChange(hero, sword), 0);
  assert.ok(G.gearChange({ ...hero, items: [{ ...better, equipped: true }, ring] }, sword) < 0);
  assert.ok(G.gearChange(hero, roll('en.boots', 'common', 1)) > 0, 'an empty slot');
  assert.equal(G.gearChange(hero, roll('en.staff', 'legendary', 9)), null, 'a weapon of another class');
});

test('EXP carries across several levels and stops at the cap', () => {
  const need = G.expToNext(1) + G.expToNext(2) + 5;
  assert.deepEqual(G.gainExp({ level: 1, exp: 0 }, need), { level: 3, exp: 5 });
  assert.deepEqual(G.gainExp({ level: 99, exp: 0 }, 1e9), { level: 100, exp: 0 });
});

test('floors and difficulties unlock in order', () => {
  assert.ok(G.isUnlocked({}, 1, 'normal'));
  assert.ok(!G.isUnlocked({}, 2, 'normal'));
  assert.ok(!G.isUnlocked({}, 1, 'hard'));
  assert.ok(G.isUnlocked({ 1: 1 }, 2, 'normal'));
  assert.ok(G.isUnlocked({ 1: 1 }, 1, 'hard'));
  assert.ok(!G.isUnlocked({ 1: 1 }, 1, 'nightmare'));
  assert.ok(!G.isUnlocked({ 100: 5 }, 101, 'normal'));
  assert.ok(!G.isUnlocked({}, 1, 'mythic'));
});

test('an account has room for a hero of every class', () => {
  assert.ok(G.CHARACTER_LIMIT >= G.CLASS_IDS.length);
});

test('buying gear and selling it back always loses Gold', () => {
  const rng = new G.Rng(5);
  for (let top = 0; top <= 100; top += 5) {
    const progress = Object.fromEntries(G.FLOORS.filter((f) => f.id <= top).map((f) => [f.id, 1]));
    for (const classId of G.CLASS_IDS) {
      for (const s of G.shopStock({ classId, progress }).filter((x) => x.kind === 'gear')) {
        assert.ok(G.sellValue(G.rollItem(rng, s)) < s.price, `${s.sku} at floor ${top}`);
      }
    }
  }
});
