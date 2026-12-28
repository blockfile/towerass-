import assert from 'node:assert/strict';
import test from 'node:test';
import { CARD_DEFS } from '@ascension/shared';
import { collection, compatibleItems, filterCards, insertBlock, looseCards, socketPriority } from '../src/lib/album.js';

const sword = { templateId: 'f3.sword', slot: 'weapon', equipped: true, cards: ['gatekeeper', 'gatekeeper'] };
const character = { items: [sword], cards: { cellarRat: 2 }, cardAlbum: ['gatekeeper', 'cellarRat', 'coldCandle'] };

test('the smith offers loose matching cards and prioritizes weapons with room to expand', () => {
  const staff = { slot: 'weapon', templateId: 'f1.staff', cards: [] };
  const helmet = { slot: 'helmet', templateId: 'f100.helmet' };
  const artifact = { slot: 'artifact', templateId: 'f98.artifact' };
  const c = { cards: { gatekeeper: 2, lostLookout: 1, lastLantern: 0, missing: 1 } };
  assert.deepEqual(looseCards(c, staff).map(x => [x.id, x.loose]), [['gatekeeper', 2]]);
  assert.match(insertBlock({ ...CARD_DEFS.gatekeeper, loose: 2 }, { ...staff, cards: ['lastLantern'] }), /Add a socket/);
  assert.deepEqual(looseCards(c, helmet).map(x => x.id), ['lostLookout']);
  assert.deepEqual(looseCards(c, { ...staff, tradeStatus: 'listed' }), []);
  assert.deepEqual(looseCards(c, artifact), []);
  const full = { ...staff, extraSockets: 2 };
  const pieces = [helmet, full, artifact, staff].sort((a, b) => socketPriority(a) - socketPriority(b));
  assert.deepEqual(pieces, [staff, full, helmet, artifact]);
});

test('album counts loose copies, installed copies and discoveries independently', () => {
  const cards = collection(character);
  assert.equal(cards.length, 301);
  assert.equal(filterCards(cards, { status: 'missing' }).length, cards.length - 3);
  assert.equal(filterCards(cards, { status: 'found' }).length, 3);
  assert.equal(filterCards(cards, { status: 'loose' })[0].loose, 2);
  assert.equal(filterCards(cards, { status: 'socketed' })[0].socketed, 2);
  assert.equal(filterCards(collection({ items: [] }), { status: 'found' }).length, 0);
});

test('the catalogue combines rank, gear slot, exact floor, name and effect search', () => {
  const cards = collection(character);
  const result = filterCards(cards, { search: 'Floor 1', slot: 'weapon', rank: 'Boss' });
  assert.deepEqual(result.map(c => c.id), ['gatekeeper']);
  assert.equal(filterCards(cards, { search: 'PASSIVE MANA', slot: 'helmet' })[0].id, 'coldCandle');
  assert.ok(filterCards(cards, { search: '100' }).every(c => c.floor === 100));
});

test('the third socket accepts another type of card but rejects a third identical one', () => {
  const card = { ...CARD_DEFS.gatekeeper, loose: 1 };
  assert.deepEqual(compatibleItems([sword, { ...sword, tradeStatus: 'listed' }, { ...sword, slot: 'ring' }], card), [sword]);
  assert.match(insertBlock(card, sword), /limit/i);
  assert.equal(insertBlock({ ...CARD_DEFS.cellarRat, loose: 1 }, sword), '');
  assert.match(insertBlock(card, { ...sword, cards: ['cellarRat', 'cellarRat', 'gatekeeper'] }), /filled/i);
});
