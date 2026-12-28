import test from 'node:test';
import assert from 'node:assert/strict';
import { DIFFICULTY_IDS, FLOORS, PARTY_LIMIT, bossPressure, difficultyHealth, dungeonScale, exposure, floorOf, foeStats, offenseOf, powerOf, pressureBonus, referenceHero } from '../src/index.js';

test('all 100 floors add HP and damage with difficulty without stacking the old health multiplier', () => {
  for (const floor of FLOORS) {
    for (const enemy of [floor.boss, floor.minions[0]]) {
      for (const size of [1, 5, PARTY_LIMIT]) {
        const normal = foeStats(enemy, floor.id, 'normal', size);
        let previous;
        for (const tier of DIFFICULTY_IDS) {
          const stats = foeStats(enemy, floor.id, tier, size);
          const label = [floor.id, enemy, size, tier].join(' ');
          assert.ok(Math.abs(stats.hp - normal.hp * difficultyHealth(floor.id, tier)) <= 1.5, label);
          if (previous) {
            assert.ok(stats.hp > previous.hp, label);
            assert.ok(stats.atk > previous.atk, label);
          }
          assert.equal(stats.lead, normal.lead, label);
          if (size === PARTY_LIMIT) assert.ok(stats.hp > foeStats(enemy, floor.id, tier, size - 1).hp, label);
          previous = stats;
        }
      }
    }
    assert.equal(difficultyHealth(floor.id, 'normal'), 1);
    assert.ok(difficultyHealth(floor.id, 'legendary') <= (floor.id >= 81 ? 1.28 : 1.84));
  }
});

test('enemy damage taken builds gradually after 7:30 and stays bounded', () => {
  assert.equal(exposure(0), 1);
  assert.equal(exposure(450), 1);
  assert.equal(exposure(480), 1.75);
  assert.ok(exposure(540) < exposure(560));
  assert.equal(exposure(600), exposure(3600));
});

test('short parties face escalating boss hits, without changing warnings, waves or full groups', () => {
  for (const floor of FLOORS) {
    const full = foeStats(floor.boss, floor.id, 'normal', 5);
    const solo = foeStats(floor.boss, floor.id, 'normal');
    assert.equal(solo.lead, full.lead);
    assert.equal(full.pressure, 0);
    assert.equal(foeStats(floor.minions[0], floor.id, 'normal').pressure, 0);
    assert.equal(solo.pressure > 0, floor.id > 60);
    assert.equal(pressureBonus(solo.pressure, 60), 0);
    assert.equal(pressureBonus(solo.pressure, 360), solo.pressure);
    assert.equal(pressureBonus(solo.pressure, 900), solo.pressure);
  }
  const solo = bossPressure(93, 1);
  assert.ok(pressureBonus(solo, 180) < pressureBonus(solo, 300));
  for (let size = 1; size < 5; size++) {
    assert.ok(bossPressure(93, size) > bossPressure(93, size + 1));
  }
});

test('the party preview and server agree on upper boss HP without charging for defense or buffing waves', () => {
  const floor = floorOf(100);
  const ref = referenceHero(100);
  const gear = { ...ref, atk: ref.atk * 4, matk: ref.matk * 2 };
  const scale = stats => dungeonScale(100, Array(5).fill({ level: 100, stats }));
  const strong = scale(gear);
  const preview = dungeonScale(100, Array(5).fill({ level: 100, power: powerOf(gear), offense: offenseOf(gear) }));
  assert.deepEqual(preview, strong);
  assert.equal(scale(ref).bossHealth, 1);
  assert.equal(scale({ ...gear, hp: gear.hp * 4, def: gear.def * 5 }).bossHealth, strong.bossHealth);
  const stats = (enemy, team) => foeStats(enemy, 100, 'normal', 5, team);
  const base = stats(floor.boss, scale(ref));
  const enhanced = stats(floor.boss, strong);
  assert.ok(enhanced.hp > base.hp);
  assert.equal(enhanced.atk, base.atk);
  assert.deepEqual(stats(floor.minions[0], strong), stats(floor.minions[0], scale(ref)));
});
