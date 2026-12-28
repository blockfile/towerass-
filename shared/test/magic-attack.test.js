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
    assert.equal(traits.length, G.SUPERIOR[job].classId === 'archer' ? 8 : 7, job);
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
  for (const id of ['iceHammer', 'mirrorCut', 'lent_fireball', 'arcaneBolt', 'lowVespers', 'hallowedRain', 'wick', 'chord']) {
    assert.equal(G.attackStat(G.skillAt(id)), 'matk', id);
  }
  for (const id of ['strike', 'palmSeal', 'fanOfKnives', 'moonless', 'lent_fanOfKnives', 'venomBlade', 'hammerfall']) {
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
