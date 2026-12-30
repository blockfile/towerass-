import assert from 'node:assert/strict';
import test from 'node:test';
import { atlasLab, packPoint, packRoute } from '../src/atlas.js';
import { ATLAS } from '../src/atlasData.js';
import { compass, ground, openCells } from '../src/labyrinth.js';

const DAY = 20817;
const maps = Array.from({ length: 99 }, (_, i) => atlasLab(i + 1, DAY));
const distance = (p, q) => Math.hypot(q.x - p.x, q.z - p.z);
const goal = ({ x, z }) => ({ ax: x, az: z });

test('shots cross overlapping cells, stop at the first gap and respect the 32m limit', () => {
  const origin = { ax: 0, az: 0, bx: 0, bz: 0, r: 4 };
  const walk = { ax: 0, az: 0, bx: 12, bz: 0, r: 2 };
  const end = { ax: 12, az: 0, bx: 12, bz: 0, r: 5 };
  const behind = { ax: 18, az: 0, bx: 24, bz: 0, r: .9 };
  const world = ground([behind, end, walk, origin]);
  assert.equal(world.edge(0, 0, 1, 0), 17);
  assert.equal(world.edge(13, 0, -1, 0), 17);
  assert.equal(world.edge(7, 0, 0, 1, .4), 2.4);
  assert.equal(world.edge(7, 3, 0, -1), 0);
  assert.equal(ground([origin, { ...walk, bx: 55 }]).edge(0, 0, 1, 0), 32);
  const bend = ground([origin, { ...walk, bx: 3, bz: -4 }, { ...end, ax: 3, az: -4, bx: 3, bz: -4 }]);
  assert.equal(bend.edge(0, 0, .6, -.8), 10);
});

test('every walkway has its own roaming pack outside rooms, with a route from both ends', () => {
  for (const lab of maps) {
    const world = ground(openCells(lab, []));
    const { nodes, lanes, edges, main, mini, fields } = lab.atlas;
    const rooms = [main[0], main.at(-1), mini, ...fields];
    assert.equal(lanes.length, edges.length);
    for (const [i,lane] of lanes.entries()) {
      const route = packRoute(lab.atlas, world.cells, i);
      for (const end of edges[i]) {
        const { x,z } = nodes[end];
        assert.ok(Math.abs(route(x,z).left - distance(nodes[end],lane)) < .001);
      }
      for (let t = 0; t < 18; t += .75) for (let j = 0; j < 5; j++) {
        const p = packPoint(lab.atlas, i, j, t);
        const [x, z] = world.place(p.x, p.z, .5);
        assert.ok(Math.hypot(p.x - x, p.z - z) < .001);
        assert.ok(rooms.every(k => distance(p, nodes[k]) > nodes[k].r));
      }
    }
  }
});

test('99 distinct connected maps have ordered camps and a separate miniboss clearing', () => {
  assert.throws(() => atlasLab(100, DAY), RangeError);
  const shapes = new Set();
  for (const lab of maps) {
    const { floorId, atlas: { edges, nodes, main, mini, fields, paths, foe } } = lab;
    const cells = openCells(lab, []);
    assert.equal(foe, ATLAS[floorId - 1].foe);
    assert.equal(paths.length, ATLAS[floorId - 1].roads.split(' ').length);
    assert.equal(main, paths[0]);
    assert.ok(!main.includes(mini) && paths.slice(1).some(p => p.includes(mini)));
    assert.equal(fields.length, floorId <= 5 ? 1 : floorId <= 30 ? 2 : floorId <= 75 ? 3 : 4);
    assert.deepEqual(main.slice(1, -1).filter(i => fields.includes(i)), fields);
    assert.equal(cells[main[0]], lab.start);
    assert.equal(cells[main.at(-1)], lab.stair);
    assert.equal(cells.length, nodes.length + edges.length);
    const stairs = compass(cells, [lab.stair]);
    for (const [i, p] of nodes.entries()) {
      assert.ok(Number.isFinite(stairs(p.x, p.z)?.left), 'Unreachable node ' + i + ' on floor ' + floorId);
      if (i === mini || fields.includes(i)) assert.ok(p.r >= 10 && p.r <= 12);
    }
    const shape = paths.map(path => path.map(i => [nodes[i].x, nodes[i].z]));
    shapes.add(JSON.stringify(shape));
    assert.deepEqual(atlasLab(floorId, DAY), lab);
    const tomorrow = atlasLab(floorId, DAY + 1);
    assert.deepEqual(tomorrow.legs, lab.legs);
    assert.notDeepEqual(tomorrow.atlas.traps, lab.atlas.traps);
  }
  assert.equal(shapes.size, 99);
});

test('junctions, combat clearings and paths never intersect unrelated geometry', () => {
  const side = (a, b, p) => (b.x - a.x) * (p.z - a.z) - (b.z - a.z) * (p.x - a.x);
  for (const { atlas: { nodes, edges }, legs: [cells], floorId } of maps) {
    const lanes = cells.filter(c => c.k === 'lane');
    const label = 'Floor ' + floorId;
    for (const [i, p] of nodes.entries()) {
      for (const q of nodes.slice(i + 1)) assert.ok(distance(p, q) >= p.r + q.r + 1, label);
    }
    for (const [n, [i, j]] of edges.entries()) {
      const lane = ground([lanes[n]]);
      const a = nodes[i], b = nodes[j];
      assert.ok(distance(a, b) > 0, label);
      for (const [k, p] of nodes.entries()) {
        if (k === i || k === j) continue;
        const [x, z] = lane.place(p.x, p.z, 0);
        assert.ok(distance(p, { x, z }) >= p.r + 1, label);
      }
      for (const [k, l] of edges.slice(n + 1)) {
        if (i === k || i === l || j === k || j === l) continue;
        const c = nodes[k], d = nodes[l];
        assert.ok(side(a, b, c) * side(a, b, d) >= 0 || side(c, d, a) * side(c, d, b) >= 0, label);
      }
    }
  }
});

test('the north-facing staircase and its 32-unit back wall never cover another road', () => {
  for (const lab of maps) {
    const world = ground(openCells(lab, []));
    const { ax, az, r } = lab.stair;
    for (let across = -16; across <= 16; across++) {
      const wall = { x: ax + across, z: az - r - 7 };
      const [x, z] = world.place(wall.x, wall.z, 0);
      assert.ok(distance(wall, { x, z }) > 3, 'Stair blocked on floor ' + lab.floorId);
    }
  }
});

test('daily traps stay on roads and away from heroes, fights and other traps', () => {
  for (const lab of maps) {
    const { floorId, atlas: { nodes, main } } = lab;
    const lanes = lab.legs[0].filter(c => c.k === 'lane');
    for (let day = DAY; day < DAY + 7; day++) {
      const { traps } = atlasLab(floorId, day).atlas;
      assert.equal(traps.length, lanes.length);
      const roads = new Set();
      for (const [i, t] of traps.entries()) {
        assert.ok(Number.isFinite(t.yaw));
        assert.ok(t.r > 1 && t.r <= 2.65);
        assert.ok(nodes.every(p => distance(t, p) >= p.r + t.r));
        assert.ok(traps.slice(i + 1).every(q => distance(t, q) > t.r + q.r));
        const road = lanes.findIndex(({ ax, az, bx, bz }) =>
          Math.hypot(ax - t.x, az - t.z) + Math.hypot(bx - t.x, bz - t.z) < Math.hypot(bx - ax, bz - az) + 1e-6);
        assert.equal(road, i);
        const lane = lanes[road];
        assert.ok(Math.abs(t.yaw - Math.atan2(lane.bx - lane.ax, lane.bz - lane.az)) < 1e-9);
        roads.add(road < main.length - 1 ? 'main' : 'detour');
      }
      assert.equal(roads.size, 2);
    }
  }
});

test('auto-walk reaches every camp, detour and staircase with real movement and collision', () => {
  for (const lab of maps) {
    const { nodes, main, fields, mini } = lab.atlas;
    const world = ground(openCells(lab, []));
    let previous = main[0];
    for (const i of [...fields, main.at(-1), mini]) {
      const to = compass(world.cells, [goal(nodes[i])]);
      const starts = new Set([main[0], previous]);
      if (i === main.at(-1)) starts.add(mini);
      for (const start of starts) {
        let { x, z } = nodes[start];
        for (let step = 0; step < 2000; step++) {
          const p = to(x, z);
          if (!p || p.left <= .8) break;
          const stride = .38 / Math.hypot(p.x - x, p.z - z);
          [x, z] = world.step(x, z, (p.x - x) * stride, (p.z - z) * stride);
          if (start === previous && i !== mini) {
            assert.ok(distance({ x, z }, nodes[mini]) > nodes[mini].r, 'Detour forced on floor ' + lab.floorId);
          }
        }
        assert.ok(distance({ x, z }, nodes[i]) <= .81, 'Stuck on floor ' + lab.floorId + ' walking ' + start + ' to ' + i);
      }
      previous = i;
    }
  }
});
