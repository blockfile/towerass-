import assert from 'node:assert/strict';
import test from 'node:test';
import { INVENTORY_LIMIT, Rng, rollItem } from '@ascension/shared';
import { nextSteps } from '../src/town/next.js';

const hero = { classId: 'mage', level: 9, progress: { 8: 1 }, items: [], points: 1, potions: { health: 0 } };

test('plaza routes lead to the next available floor, skills and the Still', () => {
  const [climb, points, draughts] = nextSteps({ character: hero });
  assert.equal(climb.place, 'gate');
  assert.match(climb.words, /floor 9/);
  assert.equal(climb.floorId, 9);
  assert.equal(climb.tier, null);
  assert.equal(points.search, '?tab=skills');
  assert.equal(draughts.place, 'still');
  assert.deepEqual(nextSteps({ character: hero, fight: { id: 'active' } }), []);
});

test('the next ascent names the remaining Summit difficulty and retires after Legendary', () => {
  const atSummit = (clears) => nextSteps({ character: { ...hero, level: 100, progress: { 99: 1, 100: clears } } });
  const [next] = atSummit(4);
  assert.equal(next.floorId, 100);
  assert.equal(next.tier, 'Legendary');
  assert.equal(atSummit(5).some(step => step.place === 'gate'), false);
});

test('a full bag sends the hero to make room even if a piece is listed', () => {
  const items = Array.from({ length: INVENTORY_LIMIT }, () => ({ equipped: false }));
  items[0].tradeStatus = 'listed';
  const [first] = nextSteps({ character: { ...hero, items } });
  assert.equal(first.place, 'inn');
  assert.equal(first.state.makeRoom, true);
});

test('the plaza only recommends gear the hero can put on now', () => {
  const item = rollItem(new Rng(1), { templateId: 'en.ring', rarity: 'rare', level: 2 });
  const recommends = (fields) => nextSteps({ character: { ...hero, items: [{ ...item, ...fields }] } }).some((s) => s.id === 'gear');
  assert.equal(recommends({}), true);
  assert.equal(recommends({ needs: 10 }), false);
  assert.equal(recommends({ tradeStatus: 'listed' }), false);
});
