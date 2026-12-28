import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../src/index.js';

test('the fee is 2.5%, rounded up, and never takes everything', () => {
  assert.equal(G.feeOf(1), 1);
  for (let price = 2; price < 5000; price++) {
    const fee = G.feeOf(price);
    assert.ok(Number.isInteger(fee) && fee >= 1 && fee < price, `price ${price}`);
    assert.ok(fee * 40 >= price && (fee - 1) * 40 < price, `price ${price}`);
  }
  assert.equal(G.feeOf(G.MARKET.maxPrice), 2_500_000);
});

test('worn, bound, socketed and listed gear cannot be listed', () => {
  const ring = { equipped: false, tradeStatus: 'tradable' };
  assert.equal(G.sellBlock(ring), null);
  assert.equal(G.sellBlock({ ...ring, cards: [] }), null);
  assert.equal(G.sellBlock({ ...ring, cards: ['drainSnail'] }), 'socketed');
  assert.equal(G.sellBlock({ equipped: false }), null);
  assert.equal(G.sellBlock({ ...ring, equipped: true }), 'equipped');
  assert.equal(G.sellBlock({ ...ring, tradeStatus: 'listed' }), 'listed');
  assert.equal(G.sellBlock({ equipped: true, tradeStatus: 'bound' }), 'bound');
});

test('trading starts with the first floor', () => {
  assert.equal(G.canTrade({}), false);
  assert.equal(G.canTrade({ progress: { 1: 0 } }), false);
  assert.equal(G.canTrade({ progress: { 1: 1 } }), true);
});

test('no two things for sale share an id', () => {
  const ids = [...Object.keys(G.ITEM_TEMPLATES), ...G.MATERIAL_IDS, ...G.POTION_IDS, ...Object.keys(G.CARD_DEFS)];
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(['ember', 'mana', 'gatekeeper'].map(G.kindOfThing), ['material', 'potion', 'card']);
});

test('goods have a name in words', () => {
  assert.equal(G.goodsName({ item: { templateId: 'fo.sword', enhance: 3 } }), 'Heartwood saber +3');
  assert.equal(G.goodsName({ item: { templateId: 'fo.sword', enhance: 0 } }), 'Heartwood saber');
  assert.equal(G.goodsName({ thing: { id: 'ember', count: 1200 } }), 'Ember shard × 1,200');
  assert.equal(G.goodsName({ thing: { id: 'gatekeeper', count: 2 } }), 'The Gatekeeper card × 2');
  assert.equal(G.goodsName({ thing: { id: 'mana', count: 1 } }), 'Mana draught');
});

test('draughts cost more the higher a hero has climbed', () => {
  assert.deepEqual([{}, { 1: 1 }, { 1: 1, 2: 1 }].map((progress) => G.draughtPrice('health', progress)), [22, 22, 26]);
  assert.equal(G.draughtPrice('mana', undefined), 18);
});

test('the smith never pays back what an enhancement costs', () => {
  for (const rarity of G.RARITY_IDS) for (let level = 1; level <= 116; level++) for (let enhance = 0; enhance < G.MAX_ENHANCE; enhance++) {
    const item = { rarity, level, enhance, templateId: 'en.ring' };
    const gain = (G.sellValue({ ...item, enhance: enhance + 1 }) - G.sellValue(item)) * G.enhanceOdds(item).up / 100;
    assert.ok(gain <= G.enhanceCost(item).gold, `${rarity} ${level} +${enhance}`);
  }
});

test('bought gear needs the level it is worth', () => {
  const need = (over) => G.levelToBuy({ level: 22, rarity: 'rare', enhance: 0, ...over });
  assert.ok(need({}) <= G.levelNeeded({ level: 22 }) + 1);
  assert.equal(need({ rarity: 'common' }), G.levelNeeded({ level: 22 }));
  assert.ok(need({ enhance: 15 }) > need({ enhance: 5 }) && need({ enhance: 5 }) > need({}));
  assert.ok(need({ rarity: 'legendary', enhance: 15 }) >= 35);
  for (const rarity of G.RARITY_IDS) for (let level = 1; level <= 116; level++) for (let enhance = 0; enhance <= 15; enhance++) {
    const n = G.levelToBuy({ rarity, level, enhance });
    assert.ok(n >= G.levelNeeded({ level }) && n <= G.MAX_LEVEL, `${rarity} ${level} +${enhance}`);
    // The search of the Market asks the other way round.
    for (const hero of [1, 7, 30, 60, 99, 100]) assert.equal(n <= hero, level <= G.wearableLevel(hero) && G.strengthOf({ rarity, level, enhance }) <= G.wearableStrength(hero), `${hero}: ${rarity} ${level} +${enhance}`);
  }
  // What was bought keeps the level it had then; what was found goes by its own.
  assert.equal(G.levelToWear({ level: 22, needs: 40 }), 40);
  assert.equal(G.levelToWear({ level: 22 }), G.levelNeeded({ level: 22 }));
});
