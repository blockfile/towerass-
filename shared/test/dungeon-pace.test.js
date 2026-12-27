import test from 'node:test';
import assert from 'node:assert/strict';
import { DIFFICULTY_IDS, FLOORS, PARTY_LIMIT, difficultyHealth, exposure, foeStats } from '../src/index.js';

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
