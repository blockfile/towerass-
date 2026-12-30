import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../src/index.js';

const near = (a, b, d = 0.05) => Math.hypot(a[0] - b[0], a[1] - b[1]) <= d;

test('each seat has a reachable approach, clear of doors and still solid to walkers', () => {
  assert.equal(G.TOWN_SEATS.filter((s) => s.kind === 'fountain rim').length, 12);
  assert.equal(G.seatNear(G.TOWN_SPAWN.x, G.TOWN_SPAWN.z), null);
  for (const seat of G.TOWN_SEATS) {
    const start = G.townPlace(seat.x + Math.sin(seat.yaw), seat.z + Math.cos(seat.yaw));
    assert.ok(G.townFree(...start));
    assert.ok(!G.placeAt(...start));
    assert.equal(G.seatNear(...start), seat);
    assert.notEqual(G.seatNear(...start, (id) => id === seat.id), seat);
    assert.ok(!G.townFree(seat.x, seat.z));
    assert.ok(G.townPath(G.TOWN_SPAWN.x, G.TOWN_SPAWN.z, ...start).length);
  }
});

test('every place, townsperson and arrival spot can be stood at or reached', () => {
  const start = [G.TOWN_SPAWN.x, G.TOWN_SPAWN.z];
  assert.ok(G.townFree(...start), 'spawn');
  for (const p of G.PLACES) {
    assert.ok(G.townFree(...p.out), `${p.id} out`);
    assert.ok(G.townFree(...p.door), `${p.id} door`);
    assert.notEqual(G.placeAt(...p.out)?.id === 'gate' && p.id === 'gate', true, 'coming out of the gate does not lead straight back in');
    const way = G.townPath(...start, ...p.door);
    assert.ok(way.length, `a way to ${p.id}`);
    assert.ok(near(way.at(-1), p.door), `${p.id} is reached`);
  }
  for (const n of G.TOWNSFOLK) assert.ok(G.townPath(...start, n.x, n.z + 1).length, n.id);
});

test('the coast and gaps between the new cottages open onto the square', () => {
  for (const p of [[-52,81],[-52,86],[-52,102],[52,84],[52,96]]) {
    assert.ok(G.townFree(...p));
    const path = G.townPath(G.TOWN_SPAWN.x,G.TOWN_SPAWN.z,...p);
    assert.ok(near(path.at(-1),p));
  }
  for (const tree of G.TREES) assert.ok(!G.townFree(tree.x, tree.z));
  for (const home of G.HOUSES) assert.ok(!G.townFree(home.x, home.z));
});

test('ways never lead through anything solid', () => {
  const rng = new G.Rng(5);
  let checked = 0;
  for (let i = 0; i < 120; i++) {
    const b = G.TOWN_BOUNDS;
    const from = G.townPlace(rng.range(b.x0, b.x1), rng.range(b.z0, b.z1));
    const to = G.townPlace(rng.range(b.x0, b.x1), rng.range(b.z0, b.z1));
    if (!G.townFree(...from) || !G.townFree(...to)) continue;
    const way = G.townPath(...from, ...to);
    assert.ok(way.length, `a way from ${from} to ${to}`);
    let at = from;
    for (const p of way) {
      assert.ok(G.townClear(...at, ...p), `${at} to ${p}`);
      at = p;
    }
    checked++;
  }
  assert.ok(checked > 100, `${checked} ways checked`);
});

test('nobody walks through walls, out of town or into the Tower', () => {
  const rng = new G.Rng(9);
  let [x, z] = [G.TOWN_SPAWN.x, G.TOWN_SPAWN.z];
  let yaw = 0;
  for (let i = 0; i < 6000; i++) {
    if (i % 40 === 0) yaw = rng.range(0, Math.PI * 2);
    [x, z] = G.townStep(x, z, Math.sin(yaw) * 0.9, Math.cos(yaw) * 0.9);
    assert.ok(G.townFree(x, z, G.TOWN_BODY, 0.05), `stuck in something at ${x.toFixed(2)}, ${z.toFixed(2)}`);
  }
  // A leap across the whole map ends at the first wall.
  const [ex, ez] = G.townStep(G.TOWN_SPAWN.x, 100, 0, -200);
  assert.ok(ez > G.FOUNTAIN.z, `${ex}, ${ez}`);
});

test('the gate stands at the top of its stair', () => {
  const gate = G.placeOf('gate');
  assert.equal(G.townHeight(0, 60), 0);
  assert.equal(G.townHeight(0, 25), 1.6);
  assert.ok(G.townHeight(...gate.door) > 1);
  assert.equal(G.placeAt(0, 28)?.id, 'gate');
});
