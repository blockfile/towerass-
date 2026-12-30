import { expect, it } from 'vitest';
import { Fight } from '../src/game/fight.js';
import { hero, run } from './support/arena.js';

function start(floorId, count = 1, opts = {}) {
  const heroes = Array.from({length:count}, (_,i) => ({
    ...hero(i, 'warrior', { level:100, stats:{hp:50000} }), floorCleared:true,
  }));
  const f = new Fight({ floorId, heroes, explore:true, seed:19, day:20812, difficultyId:'normal', ...opts });
  run(f, 1.7);
  return f;
}
function arrive(f, node, h = f.heroes[0]) {
  f.jump(h, node.x, node.z);
  run(f, .1);
}
function clear(f, camp) {
  arrive(f,camp);
  expect(camp.active).toBe(true);
  for (const foe of f.foes) if (!foe.dead) f.kill(foe);
  run(f,.1);
  expect(camp.done).toBe(true);
}

it('connects all 99 maps to the seal, climb and real boss without skipping any required encounters', () => {
  for (let id = 1; id <= 99; id++) {
    const f = start(id);
    const a = f.atlas;
    const stair = {x:f.lab.stair.ax,z:f.lab.stair.az};
    expect(f.view('h0').way.atlas).toBe(true);
    expect(f.view('h0').encounters[0].title).toBe(f.lab.atlas.site);
    arrive(f,stair);
    f.close(0);
    expect(f.puzzle).toBeFalsy();
    expect(f.regroupAt).toBeFalsy();
    for (const c of a.camps.slice(0,-1)) clear(f,c);
    expect(a.unlocked).toBe(id <= 10);
    clear(f,a.camps.at(-1));
    expect(a.traps.every(t => t.disabled)).toBe(true);
    expect(a.view.markers.some(m => m.kind === 'atlasExit')).toBe(true);
    expect(f.finds).toContain('salvage');
    arrive(f,stair);
    expect(f.puzzle.mode).toBe('seal');
    f.input('h0',{t:'puzzle',action:'skip',version:f.puzzle.version});
    run(f,7);
    expect(f.stage).toBe('boss');
    expect(f.boss.boss).toBe(true);
    expect(f.view('h0').encounters.some(e => e.atlas)).toBe(false);
    expect(f.now - f.exposureAt).toBeLessThan(7);
  }
},15000);

it('keeps combat local to each scout and clears split camps independently', () => {
  const f = start(91,2);
  const [a,b] = f.atlas.camps;
  const [one,two] = f.heroes;
  arrive(f,a,one);
  arrive(f,b,two);
  expect(a.active && b.active).toBe(true);
  for (const foe of f.foes) {
    expect(f.marks(foe)).toEqual([foe.home === a ? one : two]);
    if (foe.home === a) f.kill(foe);
  }
  run(f,.2);
  expect(a.done && b.active).toBe(true);
  expect(f.stage).toBe('wave');
  arrive(f,a,two);
  run(f,2);
  expect(f.foes.every(e => !e.target)).toBe(true);
});

it('telegraphs a trap before it fires, respects a jump, and never kills a low HP hero', () => {
  const f = start(55,2);
  const trap = f.atlas.traps[0];
  const [standing, jumping] = f.heroes;
  arrive(f,trap,standing);
  arrive(f,trap,jumping);
  run(f,1.15);
  const cue = f.atlas.view.markers.find(m => m.id === trap.id);
  expect(cue.fill).toBeGreaterThan(.5);
  standing.hp = 12;
  f.input('h1',{t:'jump'});
  run(f,.45);
  expect(standing.hp).toBe(1);
  expect(jumping.hp).toBe(jumping.stats.hp);
  expect(trap.coolAt).toBeGreaterThan(f.now);
});

it('uses one checkpoint per party, keeping kills, living enemies and inventory across the rally', () => {
  const f = start(91);
  const h = f.heroes[0];
  const [a,b] = f.atlas.camps;
  clear(f,a);
  const earned = f.defeated.slice();
  arrive(f,b);
  const n = f.foes.length;
  const supplies = {...h.potions};
  f.fall(h);
  expect(h).toMatchObject({x:a.x,z:a.z,down:false,potions:supplies});
  expect(f.foes).toHaveLength(n);
  expect(f.defeated).toEqual(earned);
  expect(f.atlas.spent).toBe(true);
  f.fall(h);
  expect(f.result.won).toBe(false);
});

it('uses a shortcut only from a defeated miniboss and awards the cache once', () => {
  const f = start(6);
  const a = f.atlas;
  const h = f.heroes[0];
  const first = a.camps[0];
  const chief = a.camps.at(-1);
  clear(f,first);
  clear(f,chief);
  f.input('h0',{t:'atlas.return'});
  expect(h).toMatchObject({x:first.x,z:first.z});
  const cache = a.cache;
  arrive(f,cache);
  expect(a.cache).toBeNull();
  for (const foe of f.foes) f.kill(foe);
  run(f,.1);
  const score = [...f.finds];
  f.input('h0',{t:'atlas.return'});
  expect(h).toMatchObject({x:cache.x,z:cache.z});
  run(f,1);
  expect(f.finds).toEqual(score);
  expect(f.foes).toHaveLength(0);
});

it('stops a charge at the Floor 88 chasm and recovers a displaced miniboss with its remaining HP', () => {
  const f = start(88);
  const c = f.atlas.camps.at(-1);
  arrive(f,c);
  const foe = f.foes.find(e => e.id === c.foeId);
  Object.assign(foe,{x:-56.5, z:-156.5, yaw:Math.atan2(7.9,-23.6), inertUntil:0});
  const b = { id:410, foe, step:{move:'dash'}, shape:{len:25}, flash:f.now, hit:f.now+.5 };
  f.follow(b);
  expect(b.shape.len).toBeLessThan(2);
  expect(foe.motion.z1).toBeGreaterThan(-159);
  const hp = foe.hp = Math.round(foe.hp * .7);
  Object.assign(foe,{motion:null, x:-48.6, z:-180.1});
  f.tickFoe(foe,1/30);
  expect(foe).toMatchObject({x:c.x,z:c.z,hp});
  expect(c.done).toBe(false);
});

it('preserves the traditional farming and quiet Summit approaches', () => {
  expect(start(6,1,{ explore:false }).lab.need).toBeGreaterThan(0);
  const summit = start(100);
  expect(summit.lab.atlas).toBeUndefined();
  expect(summit.lab.need).toBe(0);
});
