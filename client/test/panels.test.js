import assert from 'node:assert/strict';
import test from 'node:test';
import { panelLayers, panelOptions } from '../src/lib/panels.js';

const location = (pathname, state, search = '') => ({ pathname, search, state });

test('trade and Hero keep their original room, query and door in the navigation history', () => {
  const room = location('/shop/market', { door: 'market' });
  const market = location('/market', panelOptions(room, '/market?tab=sell').state, '?tab=sell&slot=weapon');
  const hero = location('/hero', panelOptions(market, '/hero', { makeRoom: true }).state);
  const { base, panels } = panelLayers(hero);
  assert.equal(base, room);
  assert.deepEqual(panels, [market, hero]);
  assert.equal(hero.state.makeRoom, true);
  assert.deepEqual(panelLayers(market), { base: room, panels: [market] });
});

test('switching Hero tabs replaces one panel and retains the selected tower floor', () => {
  const tower = location('/tower', { door: 'gate' }, '?floor=9');
  const hero = location('/hero', panelOptions(tower, '/hero?tab=job').state, '?tab=job');
  const change = panelOptions(hero, '/hero?tab=skills');
  assert.equal(change.replace, true);
  const skills = location('/hero', change.state, '?tab=skills');
  assert.deepEqual(panelLayers(skills), { base: tower, panels: [skills] });
});

test('item shortcuts preserve their item, and real travel discards any panels', () => {
  const hero = location('/hero', panelOptions(location('/town'), '/hero').state);
  const forge = location('/forge', panelOptions(hero, '/forge', { itemId: 'sword' }).state);
  assert.equal(forge.state.itemId, 'sword');
  assert.equal(panelLayers(forge).base.pathname, '/town');
  const door = location('/shop/forge', panelOptions(forge, '/shop/forge', { door: 'forge' }).state);
  assert.deepEqual(panelLayers(door), { base: door, panels: [] });
});
