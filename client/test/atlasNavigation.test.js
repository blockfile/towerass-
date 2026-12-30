import assert from 'node:assert/strict';
import test from 'node:test';
import { atlasLab, ground, openCells } from '@ascension/shared';
import { atlasNavigation, atlasWalk, followAtlas } from '../src/fight/atlasNavigation.js';

function run(floor) {
  const lab = atlasLab(floor, 18);
  const cells = openCells(lab, []);
  const { nodes, main, mini, fields, paths } = lab.atlas;
  const cache = paths.slice(1).flat().find(i => !main.includes(i) && i !== mini);
  const markers = [
    ...fields.map((node, i) => ({ node, kind: 'atlasCamp', id: 'camp' + i })),
    { node: mini, kind: 'atlasMini', id: 'mini' },
    ...(cache == null ? [] : [{ node: cache, kind: 'atlasCache', id: 'cache' }]),
    { kind: 'atlasExit', id: 'exit' },
  ];
  return {
    stage: 'way', me: { ...nodes[main[0]] }, path: { lab, navigation: atlasNavigation(lab, cells) },
    encounters: [{ atlas: true, markers }], ground: ground(cells),
  };
}

test('the map trail and auto-walk reach the same camps, miniboss, cache and stair across all Atlas floors', () => {
  for (let floor = 1; floor <= 99; floor++) {
    const game = run(floor);
    const { me, path: { lab, navigation } } = game;
    me.x += 2; // A player standing off the entrance center.
    for (const marker of game.encounters[0].markers) {
      const end = lab.atlas.nodes[marker.node ?? lab.atlas.main.at(-1)];
      const last = navigation.trail(marker, me).at(-1);
      assert.equal(last.x, end.x);
      assert.equal(last.z, end.z);
      followAtlas(game, marker);
      for (let n = 0; game.path.auto && n < 1500; n++) {
        const [x, z] = atlasWalk(game, 0, 0);
        [me.x, me.z] = game.ground.step(me.x, me.z, x * .56, z * .56);
      }
      assert.equal(game.path.auto, null);
      assert.ok(Math.hypot(end.x - me.x, end.z - me.z) <= .81, 'Floor ' + floor + ' missed ' + marker.id);
    }
  }
});

test('packs can be followed, and only a nearby fight interrupts another route', () => {
  const game = run(6);
  const { lab } = game.path;
  const pack = { ...lab.atlas.lanes[0], lane:0, id:'pack0', kind:'atlasPack' };
  const markers = game.encounters[0].markers;
  markers.push(pack);
  followAtlas(game, pack);
  assert.equal(game.path.auto, pack.id);
  followAtlas(game, markers[0]);
  pack.active = true;
  assert.ok(Math.hypot(...atlasWalk(game, 0, 0)) > .99);
  game.me = { x:pack.x - 1, z:pack.z };
  assert.deepEqual(atlasWalk(game, 0, 0), [0, 0]);
  assert.equal(game.path.auto, null);
  followAtlas(game, pack);
  assert.deepEqual(atlasWalk(game, 0, 0), [0, 0]);
  assert.equal(game.path.auto, null);
});

test('a hero can join a distant fight, take control back or stop when allies finish the objective', () => {
  const game = run(81);
  const marker = game.encounters[0].markers[0];
  marker.active = true;
  game.stage = 'wave';
  followAtlas(game, marker);
  assert.ok(Math.hypot(...atlasWalk(game, 0, 0)) > .99);
  assert.deepEqual(atlasWalk(game, -1, 0), [-1, 0]);
  assert.equal(game.path.auto, null);
  followAtlas(game, marker);
  marker.done = true;
  assert.deepEqual(atlasWalk(game, 0, 0), [0, 0]);
  assert.equal(game.path.auto, null);
  marker.done = false;
  followAtlas(game, marker);
  game.path.puzzle = {};
  assert.deepEqual(atlasWalk(game, 0, 0), [0, 0]);
  assert.equal(game.path.auto, null);
});

test('the walker stops if a cache disappears or the party starts climbing', () => {
  const game = run(99);
  const markers = game.encounters[0].markers;
  const cache = markers.find(m => m.kind === 'atlasCache');
  followAtlas(game, cache);
  assert.equal(game.path.auto, 'cache');
  markers.splice(markers.indexOf(cache), 1);
  assert.deepEqual(atlasWalk(game, 0, 0), [0, 0]);
  assert.equal(game.path.auto, null);
  followAtlas(game, markers.at(-1));
  game.path.gate = { at: 1 };
  assert.deepEqual(atlasWalk(game, 0, 0), [0, 0]);
  assert.equal(game.path.auto, null);
});
