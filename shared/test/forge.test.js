import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../src/index.js';

const LEVELS = Array.from({ length: G.MAX_ENHANCE }, (_, enhance) => enhance);
const piece = (enhance, flaw) => ({ rarity: 'rare', level: 20, templateId: 'en.sword', enhance, flaw });

test('every try adds up to 100, up to +4 it always works, and higher is never likelier', () => {
  for (const flaw of [undefined, 'cracked']) {
    let last = 100;
    for (const enhance of LEVELS) {
      const o = G.enhanceOdds(piece(enhance, flaw));
      assert.equal(o.up + o.back + o.break, 100);
      if (enhance < G.SAFE_ENHANCE) assert.deepEqual(o, { up: 100, back: 0, break: 0 });
      else assert.ok(o.up < last && o.back > 0, `+${enhance + 1}`);
      if (enhance >= G.SAFE_ENHANCE) last = o.up;
    }
  }
});

test('a whole piece never breaks, a cracked one can, and both work equally often', () => {
  for (const enhance of LEVELS.filter((n) => n >= G.SAFE_ENHANCE)) {
    const [whole, cracked] = [G.enhanceOdds(piece(enhance)), G.enhanceOdds(piece(enhance, 'cracked'))];
    assert.equal(whole.break, 0);
    assert.ok(cracked.back > 0 && cracked.break >= cracked.back);
    assert.equal(whole.up, cracked.up);
  }
});

test('nothing can be done to a broken piece or one at +15', () => {
  for (const item of [piece(6, 'broken'), piece(2, 'broken'), piece(G.MAX_ENHANCE), piece(G.MAX_ENHANCE, 'cracked')]) {
    assert.equal(G.enhanceOdds(item), null);
    assert.equal(G.enhanceCost(item), null);
  }
});

test('what a roll does to a piece', () => {
  const at = (enhance, flaw, roll) => G.enhanceResult(piece(enhance, flaw), roll);
  assert.deepEqual(at(0, undefined, 99.9), { result: 'up', enhance: 1, flaw: undefined });
  assert.deepEqual(at(3, 'cracked', 99.9), { result: 'up', enhance: 4, flaw: 'cracked' });
  assert.deepEqual(at(4, undefined, 79.9), { result: 'up', enhance: 5, flaw: undefined });
  assert.deepEqual(at(4, undefined, 80), { result: 'back', enhance: 3, flaw: 'cracked' });
  assert.deepEqual(at(5, undefined, 99.9), { result: 'back', enhance: 4, flaw: 'cracked' });
  assert.deepEqual(at(5, 'cracked', 86.9), { result: 'back', enhance: 4, flaw: 'cracked' });
  assert.deepEqual(at(5, 'cracked', 87), { result: 'break', enhance: 5, flaw: 'broken' });
});

test('the +15 cap stays rare over the full path, including retries after downgrades', () => {
  let whole = 1, cracked = 0, recover = 1;
  const reach = {};
  for (let n = G.SAFE_ENHANCE; n < G.MAX_ENHANCE; n++) {
    const odds = G.enhanceOdds(piece(n, 'cracked'));
    const up = odds.up / 100;
    const previous = recover;
    // After dropping a rank, a cracked piece can regain it and try again.
    // Solve P = up + back * previous * P for this step.
    recover = up / (1 - odds.back / 100 * previous);
    cracked = (cracked + whole * (1 - up) * previous) * recover;
    whole *= up;
    reach[n + 1] = whole + cracked;
  }
  assert.ok(reach[7] > .76 && reach[7] < .77);
  assert.ok(reach[10] > .24 && reach[10] < .25);
  assert.ok(reach[12] > .048 && reach[12] < .05);
  assert.ok(reach[15] > 1 / 2600 && reach[15] < 1 / 2500);
});

test('costs rise with every level; embers pay for the safe tries only', () => {
  let last = 0;
  for (const enhance of LEVELS) {
    const { gold, materials } = G.enhanceCost(piece(enhance));
    assert.ok(gold > last);
    assert.equal('ember' in materials, enhance < G.SAFE_ENHANCE);
    assert.equal('core' in materials, enhance >= 10);
    last = gold;
  }
});

test('every row of drops is exactly 100, and Mythical and Legendary start at floor 50', () => {
  for (const difficultyId of G.DIFFICULTY_IDS) for (let floorId = 1; floorId <= G.TOP_FLOOR; floorId++) for (const kind of Object.keys(G.LEAST)) {
    const row = G.dropChances(floorId, difficultyId, kind);
    assert.ok(Math.abs(row.reduce((s, r) => s + r.pct, 0) - 100) < 1e-9);
    assert.equal(row[0].id, G.LEAST[kind]);
    assert.equal(row.at(-1).id, floorId < G.FINE_FLOOR ? 'rare' : 'legendary');
  }
  assert.deepEqual(G.dropChances(50, 'normal').map((r) => r.pct), [62, 25, 10, 2.5, 0.5]);
});

test('a harder difficulty brings fewer Common pieces, more of everything Rare or better, and the relic more often', () => {
  const pct = (floorId, d, id) => G.dropChances(floorId, d).find((r) => r.id === id)?.pct ?? 0;
  for (const floorId of [1, 50]) G.DIFFICULTY_IDS.slice(1).forEach((d, i) => {
    const before = G.DIFFICULTY_IDS[i];
    assert.ok(pct(floorId, d, 'common') < pct(floorId, before, 'common'));
    for (const id of floorId < 50 ? ['rare'] : ['rare', 'epic', 'legendary']) assert.ok(pct(floorId, d, id) > pct(floorId, before, id), `${d} ${id}`);
    assert.ok(G.relicChance(d) > G.relicChance(before));
  });
});
