import assert from 'node:assert/strict';
import test from 'node:test';
import * as G from '../src/index.js';

const sample = (classId, items = [], skills = {}) => G.heroStats({ classId, level: 65, items, skills });

test('old enhanced attack and attack substats keep their full spell value, without rewriting gear', () => {
  const item = { templateId: 'en.staff', stats: { atk: 50 }, enhance: 10, subs: [] };
  const old = { templateId: 'en.armor', stats: { def: 20 }, enhance: 10, subs: [{ stat: 'atk', value: 10 }] };
  const before = structuredClone([item, old]);
  const base = sample('mage');
  const equipped = sample('mage', [item, old]);
  assert.equal(equipped.matk, base.atk + 102);
  assert.equal(equipped.atk, equipped.matk);
  assert.deepEqual([item, old], before);
});

test('new gear has distinct enhanced attack types and M.ATK influences caster and hybrid power', () => {
  const rng = new G.Rng(85);
  const staff = G.rollItem(rng, { templateId: 'en.staff', rarity: 'rare', level: 65 });
  assert.ok(staff.stats.matk > 0);
  assert.equal(G.itemStats(staff).atk, undefined);
  assert.ok(G.itemStats({ ...staff, enhance: 1 }).matk > staff.stats.matk);
  const rings = ['f59.ring', 'fo2.ring'].map(templateId => G.makeItem({ templateId, rarity: 'rare', level: 65 }));
  for (const [stat, other] of [['atk', 'matk'], ['matk', 'atk']]) {
    const chosen = rings.find(item => G.itemStats(item)[stat] && !G.itemStats(item)[other]);
    assert.ok(chosen, stat);
    const base = sample('mage');
    const boosted = sample('mage', [chosen]);
    assert.ok(boosted[stat] > base[stat]);
    assert.equal(boosted[other], base[other]);
  }
  const ring = { templateId: 'en.ring', slot: 'ring', stats: { matk: 40 } };
  const change = (classId, skills) => G.gearChange({ classId, level: 65, skills, items: [] }, ring);
  assert.ok(change('mage') > 0);
  assert.equal(change('warrior'), 0);
  assert.ok(change('warrior', { lent_fireball: 5 }) > 0);
});

test('each superior job has conditional passive options and spell training only raises magic attack', () => {
  for (const job of Object.keys(G.SUPERIOR)) {
    const traits = G.jobSkills(job).filter(id => G.SKILLS[id].advanced && G.SKILLS[id].kind === 'passive');
    assert.equal(traits.length, G.SUPERIOR[job].classId === 'archer' ? 9 : 8, job);
    for (const id of traits) assert.ok(Object.keys(G.modsOf({ [id]: 5 })).length);
  }
  const base = sample('mage');
  const trained = sample('mage', [], { stormFocus: 5 });
  const both = sample('mage', [], { stormFocus: 5, kindling: 5 });
  assert.equal(trained.atk, base.atk);
  assert.ok(Math.abs(trained.matk - base.matk * 1.07) < 1);
  assert.ok(Math.abs(both.matk - base.matk * 1.17) < 1);
  assert.ok(Math.abs(both.atk - base.atk * 1.10) < 1);
});

test('the source of conjured weapons, loans and altered attacks decides the damage base', () => {
  for (const id of ['iceHammer', 'mirrorCut', 'lent_fireball', 'arcaneBolt', 'paleFire', 'hallowedRain', 'wick', 'chord']) {
    assert.equal(G.attackStat(G.skillAt(id)), 'matk', id);
  }
  for (const id of ['strike', 'asuraStrike', 'fanOfKnives', 'moonless', 'lent_fanOfKnives', 'venomBlade', 'hammerfall']) {
    assert.equal(G.attackStat(G.skillAt(id)), 'atk', id);
  }
  const answer = G.skillOf({}, 'chord', 1, G.SUPERIOR.warsinger.answer.change, 'answer');
  assert.equal(G.attackStat(answer), 'atk');
  assert.equal(G.attackOf({ atk: 99 }, G.skillAt('fireball')), 99);
});

test('the attack boon boosts both stats and still accepts partial snapshots', () => {
  assert.deepEqual(G.withBoon({ hp: 100, atk: 100, matk: 200 }, 'sword', .5), { hp: 100, atk: 106, matk: 212 });
  assert.deepEqual(G.withBoon({ hp: 100, atk: 100 }, 'sword', 1), { hp: 100, atk: 112 });
});

test('diminishing returns start at 350%, cap at 500% and apply once across buffs', () => {
  const build = (critDmg, crit = 0) => G.heroStats({
    classId: 'warrior', level: 1, jobLevel: 1, attrs: G.startingAttrs(),
    items: [{ templateId: 'en.sword', stats: { critDmg, crit } }],
  });
  assert.equal(build(195).critDmg, 345.2);
  assert.equal(build(199.8).critDmg, 350);
  const geared = build(600, 75);
  assert.equal(geared.crit, 75);
  // 150 base, 600 from gear, 0.2 from LUK and 5.15 overflow.
  assert.equal(geared.critDmg, 451.3);
  const buffed = (base, key) => G.combatStats(base, new Map([[key, { value: 12 }]]));
  assert.equal(buffed(geared, 'warCry').critDmg, geared.critDmg);
  assert.equal(buffed(geared, 'blackClover').critDmg, 452.4);
  assert.equal(build(1000).critDmg, 500);
  assert.equal(buffed(build(1000), 'blackClover').critDmg, 500);
  assert.equal(G.combatStats(geared, new Map()), geared);
});

test('spell damage and critical bonuses add together and only affect the correct attacks', () => {
  const stats = { atk: 400, matk: 1200, critDmg: 300 };
  const spell = G.skillAt('fireball');
  const physical = G.skillAt('moonless');
  assert.equal(G.attackOf({ ...stats, matk: 800 }, spell), 800);
  assert.equal(G.attackOf(stats, spell), 2400);
  assert.equal(G.attackOf(stats, spell, true), 4800);
  assert.equal(G.spellBonus(9999), 3.2);
  assert.equal(G.attackOf(stats, physical, true), 1200);
  assert.equal(G.attackOf(stats, physical), 400);
  const caster = { ...stats, speed: 100, crit: 50, magicShare: 1 };
  assert.equal(G.offenseOf(caster), 3600);
  assert.equal(G.offenseOf({ ...caster, magicShare: 0 }), 800);
  assert.equal(G.offenseOf({ ...caster, magicShare: .5 }), 2200);
});
