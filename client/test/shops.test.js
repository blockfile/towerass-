import assert from 'node:assert/strict';
import test from 'node:test';
import { placeOf } from '@ascension/shared';
import { SHOPS, destination, goodsForGold, nearby } from '../src/shop/shops.js';

test('each shop has a matching town door, shopkeeper and service', () => {
  assert.deepEqual(Object.keys(SHOPS).sort(), ['forge', 'market', 'still']);
  const npcs = new Set();
  for (const [id, shop] of Object.entries(SHOPS)) {
    assert.ok(placeOf(id));
    assert.ok(shop.merchant.name);
    assert.ok(shop.choices.length);
    npcs.add(shop.merchant.id);
  }
  assert.deepEqual([...npcs].sort(), ['brewer', 'smith', 'trader']);
});

test('walking to a shop marker puts the hero in reach of exactly that interaction', () => {
  for (const action of ['talk', 'exit']) {
    const target = destination(action);
    assert.equal(target.action, action);
    assert.equal(nearby(target), action);
    assert.equal(nearby({ ...target, x: 3.5 }), null);
  }
  assert.equal(nearby({ x: 0, z: 2.4 }), null);
});

test('only spare gear can be offered for an immediate gold sale', () => {
  const spare = { id: 'spare', equipped: false };
  assert.deepEqual(goodsForGold([{ equipped: true }, { cards: ['gatekeeper'] }, spare, { tradeStatus: 'listed' }]), [spare]);
  assert.ok(SHOPS.forge.choices.some(([label, search]) => /socket/i.test(label) && search === '?tab=sockets'));
  assert.ok(SHOPS.forge.choices.some(([label, search]) => /enchant/i.test(label) && search === '?tab=enchant'));
  assert.equal(SHOPS.forge.buysGear, true);
  assert.equal(SHOPS.market.buysGear, true);
  assert.ok(!SHOPS.still.buysGear);
});
