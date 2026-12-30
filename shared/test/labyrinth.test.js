import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ARENA_RADIUS, BODY, TICK, clampToArena } from '../src/combat.js';
import { Rng } from '../src/rng.js';
import { ARENA, GUARDIANS, TANGLE_COUNT, WAY, choices, compass, dayOf, fightsOn, flaws, ground, labyrinth, openCells, rowOf } from '../src/labyrinth.js';

const DAY = 20813;
const DAYS = +(process.env.DAYS ?? 5);
const each = (job) => { for (let f = 1; f <= 100; f++) for (let d = 0; d < DAYS; d++) job(labyrinth(f, DAY + d), f, DAY + d); };
const on = (g, x, z, pad = BODY - 1e-6) => { const [a, b] = g.place(x, z, pad); return Math.hypot(a - x, b - z) < 1e-6; };

test('every floor of every day is sound', () => each((lab, f) => assert.deepEqual(flaws(lab), [], `floor ${f}`)));

test('optional sites are reachable from either preceding gate and lead back to the main route', () => {
  const names = new Set();
  each((lab, floor) => {
    names.add(lab.crossing);
    assert.equal(lab.sites.length, floor === 100 ? 8 : 2);
    const { leg } = lab.sites[0];
    for (const picks of choices(lab)) {
      const cells = openCells(lab, picks.slice(0, leg));
      const entry = leg ? lab.stops[leg - 1][picks[leg - 1]].cell : lab.start;
      const ahead = compass(cells, [lab.stops[leg]?.[picks[leg]].cell ?? lab.stair]);
      for (const p of lab.sites) {
        assert.equal(p.leg, leg);
        const toSite = compass(cells, [{ ax: p.x, az: p.z }]);
        assert.ok(Number.isFinite(toSite(entry.bx, entry.bz)?.left), `floor ${floor}`);
        assert.ok(Number.isFinite(ahead(p.x, p.z)?.left), `floor ${floor}`);
      }
    }
  });
  assert.equal(names.size, 10);
});

test('the same floor and day give the same labyrinth, another day another one', () => {
  for (const f of [1, 5, 17, 60, 100]) {
    assert.deepEqual(labyrinth(f, DAY), labyrinth(f, DAY));
    assert.notDeepEqual(labyrinth(f, DAY).legs, labyrinth(f, DAY + 1).legs);
  }
  assert.equal(dayOf(Date.UTC(2026, 11, 26, 23, 59)), DAY);
  assert.equal(dayOf(Date.UTC(2026, 11, 27)), DAY + 1);
});

test('a floor keeps its row for ever, its neighbours have another one', () => {
  for (let f = 1; f < 99; f++) if (!GUARDIANS.includes(f) && !GUARDIANS.includes(f + 1)) assert.notEqual(rowOf(f), rowOf(f + 1), `floors ${f} and ${f + 1}`);
  assert.deepEqual([1, 5, 9, 10, 11, 50, 51, 99, 100].map(fightsOn), [2, 1, 2, 1, 3, 1, 3, 3, 0]);
  assert.ok(TANGLE_COUNT > 300);
});

test('every choice has the same number of fights and nearly the same length', () => each((lab, f) => {
  assert.equal(lab.stops.length, fightsOn(f));
  const long = choices(lab).map((p) => compass(openCells(lab, p), [lab.stair])(lab.start.ax, lab.start.az).left);
  assert.ok(Math.max(...long) - Math.min(...long) < 6, `floor ${f}: ${long}`);
  assert.ok(Math.max(...long) < 260);
}));

test('nothing behind a gate can be reached before it opens', () => each((lab, f) => {
  lab.stops.forEach((rooms, n) => {
    const picks = lab.stops.slice(0, n).map((r) => r.length - 1);
    const open = ground(openCells(lab, picks));
    for (const c of [...lab.legs.slice(n + 1).flat()].filter((c) => c.k !== 'lane')) assert.ok(!on(open, c.bx, c.bz, 0), `floor ${f}, stop ${n}`);
    // Once a room is taken at a fork, the other one is gone.
    if (rooms.length > 1) for (const i of [0, 1]) assert.ok(!on(ground(openCells(lab, [...picks, i])), rooms[1 - i].cell.ax, rooms[1 - i].cell.az, 0));
  });
}));

test('from every point of a room every other one is reached in a straight line', () => {
  const rng = new Rng(3);
  each((lab) => lab.stops.flat().forEach(({ cell }) => {
    const g = ground([cell]);
    const any = () => g.place(rng.range(g.x - 20, g.x + 20), rng.range(g.z - 20, g.z + 20));
    const [a, b] = [any(), any()];
    for (let t = 0; t <= 1; t += 0.1) assert.ok(on(g, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t));
  }));
});

test('a room has its gates in its wall and its people on this side of them', () => each((lab) => lab.stops.flat().forEach(({ cell, gates, sign }) => {
  assert.equal(gates.length, 2);
  for (const g of gates) { const [x, z] = ground([cell]).place(g.x, g.z, 0); assert.ok(Math.hypot(x - g.x, z - g.z) < 1e-3); }
  assert.ok(on(ground([cell]), gates[0].x + Math.sin(gates[0].yaw) * 2.4, gates[0].z + Math.cos(gates[0].yaw) * 2.4));
  if (lab.stops.find((r) => r.length > 1 && r.some((q) => q.cell === cell))) assert.ok(sign);
})));

test('nobody gets into the rock, whatever they press', () => {
  const rng = new Rng(9);
  for (const f of [1, 8, 33, 66, 100]) {
    const lab = labyrinth(f, DAY);
    const g = ground(openCells(lab, []));
    let [x, z] = [lab.start.ax, lab.start.az];
    for (let i = 0; i < 4000; i++) {
      // Ordinary steps, a dodge every now and then, and a picture that took half a second.
      const far = i % 40 === 0 ? 4.2 : i % 97 === 0 ? 3.7 : 5.3 * WAY.pace * TICK;
      const a = rng.range(0, 6.283);
      [x, z] = g.step(x, z, Math.sin(a) * far, Math.cos(a) * far);
      assert.ok(on(g, x, z));
    }
  }
});

test('no step leads through a wall, however thin', () => {
  const rng = new Rng(4);
  each((lab, f) => {
    if (f % 7) return;
    const cells = openCells(lab, []);
    const g = ground(cells);
    for (let i = 0; i < 60; i++) {
      const c = rng.pick(cells);
      let [x, z] = g.place(c.ax + rng.range(-c.r, c.r), c.az + rng.range(-c.r, c.r));
      const a = rng.range(0, 6.283);
      // A dodge as `step` takes it, piece by piece: each piece is short, and all of it lies on the ground but for the corner it cuts.
      for (let n = 0; n < 11; n++) {
        const [p, q] = g.step(x, z, Math.sin(a) * 0.38, Math.cos(a) * 0.38);
        assert.ok(Math.hypot(p - x, q - z) < 0.8, `floor ${f}: thrown ${Math.hypot(p - x, q - z).toFixed(2)}`);
        assert.ok(on(g, (x + p) / 2, (z + q) / 2, BODY - 0.2), `floor ${f}: through a wall`);
        [x, z] = [p, q];
      }
    }
  });
});

test('the arena is the arena it always was', () => {
  const rng = new Rng(5);
  for (let i = 0; i < 20000; i++) {
    const [x, z] = [rng.range(-20, 20), rng.range(-20, 20)];
    assert.deepEqual(ARENA.place(x, z), clampToArena(x, z));
    const [px, pz] = clampToArena(x, z);
    const a = rng.range(0, 6.283);
    const [fx, fz] = [Math.sin(a), Math.cos(a)];
    const along = px * fx + pz * fz;
    assert.equal(ARENA.edge(px, pz, fx, fz, 0.4), -along + Math.sqrt(Math.max(0, along ** 2 - (px * px + pz * pz) + (ARENA_RADIUS + 0.4) ** 2)));
  }
});

test('a shot flies to the wall of a long room and no further', () => {
  const rng = new Rng(6);
  const g = ground([{ ax: 0, az: 0, bx: 7, bz: 0, r: 7 }]);
  for (let i = 0; i < 5000; i++) {
    const [x, z] = g.place(rng.range(-8, 15), rng.range(-8, 8), 0);
    const a = rng.range(0, 6.283);
    const [fx, fz] = [Math.sin(a), Math.cos(a)];
    const d = g.edge(x, z, fx, fz);
    assert.ok(on(g, x + fx * (d - 0.01), z + fz * (d - 0.01), 0) || d < 0.02);
    assert.ok(!on(g, x + fx * (d + 0.01), z + fz * (d + 0.01), 0));
  }
});

test('the compass waits for space to turn when returning from a side chamber', () => {
  const lab = labyrinth(83, 20816);
  const cells = openCells(lab, []), g = ground(cells);
  for (const { cell } of lab.stops[0]) {
    const to = compass(cells, [cell]);
    const goal = ground([cell]);
    let { x, z } = lab.jars[0];
    for (let i = 0; i < 400 && !on(goal, x, z, 1.2); i++) {
      const p = to(x, z);
      const d = Math.hypot(p.x - x, p.z - z);
      [x, z] = g.step(x, z, .25 * (p.x - x) / d, .25 * (p.z - z) / d);
    }
    assert.ok(on(goal, x, z, 1.2), 'walked from the jar to the chosen gate');
  }
});

test('the compass leads from everywhere to the next room', () => each((lab, f) => {
  if (f % 5) return;
  const cells = openCells(lab, []);
  const goals = lab.stops[0]?.map((r) => r.cell) ?? [lab.stair];
  const to = compass(cells, goals);
  for (const c of cells) {
    let [x, z] = [c.bx, c.bz];
    let n = 0;
    while (!goals.some((g) => on(ground([g]), x, z, 1.2)) && n++ < 900) {
      const p = to(x, z);
      const d = Math.hypot(p.x - x, p.z - z) || 1;
      [x, z] = ground(cells).step(x, z, ((p.x - x) / d) * Math.min(d, 0.25), ((p.z - z) / d) * Math.min(d, 0.25));
    }
    assert.ok(n < 900, `floor ${f}: lost`);
  }
}));
