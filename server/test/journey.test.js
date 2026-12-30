import { expect, it } from 'vitest';
import { ENEMIES, MINIBOSS_SCALE, PATTERNS, SPRINT, packPoint, patrolPoint } from '@ascension/shared';
import { Fight } from '../src/game/fight.js';
import { rollRewards } from '../src/game/loot.js';
import { cast, hero, press, run } from './support/arena.js';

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

it.each([true, false])('lets heroes shoot, buff and defend between fights (Explore %s)', explore => {
  const f = start(6,1,{explore, heroes:[hero(0,'archer',{skills:{windstep:1}})]});
  const h = f.heroes[0];
  const mana = h.mana;
  press(f,h,'cast',f.now,{skill:'windstep'});
  run(f,.4);
  expect(h.statuses.has('swift')).toBe(true);
  expect(h.mana).toBeLessThan(mana);
  const ready = h.ready.windstep;
  press(f,h,'cast',f.now,{skill:'windstep'});
  expect(run(f,.15).some(e => e.k === 'deny' && e.why === 'cooldown')).toBe(true);
  expect(h.ready.windstep).toBe(ready);
  press(f,h,'cast',f.now,{skill:'twinShot',yaw:0});
  const shots = run(f,1).find(e => e.k === 'shots');
  expect(shots.list).toHaveLength(2);
  expect(f.stage).toBe('way');
  expect(f.foes).toHaveLength(0);
  press(f,h,'dodge',f.now,{dx:1});
  expect(h.charges).toBeLessThan(h.maxCharges);
});

it('lands the opening arrow on the visible pack before proximity aggro and keeps the same foes on approach', () => {
  const f = start(6,1,{heroes:[hero(0,'archer',{level:100,attrs:{dex:99}})]});
  const h = f.heroes[0], p = f.atlas.packs[0];
  const aim = packPoint(f.lab.atlas,p.lane,0,f.now+.6);
  expect(Math.hypot(h.x-aim.x,h.z-aim.z)).toBeGreaterThan(12);
  cast(f,h,h.basic,aim);
  run(f,.25);
  expect(f.stage).toBe('way');
  const events = run(f,.7);
  expect(events.filter(e=>e.k==='spawn').map(e=>e.patrol)).toEqual(
    Array.from({length:p.count},(_,i)=>'pack'+p.lane+':'+i));
  expect(f.stage).toBe('wave');
  const hit = f.foes.find(o => o.hp < o.maxHp);
  expect(hit.home).toBe(p);
  const hp = hit.hp;
  arrive(f,p);
  expect(f.foes.filter(o=>o.home===p)).toHaveLength(p.count);
  expect(f.foes.find(o=>o.id===hit.id).hp).toBe(hp);
});

it.each(['skyfallVolley','thornSnare','horizonShot','fireball'])('can open against an unaware patrol with %s', skill => {
  const heroClass = skill === 'fireball' ? 'mage' : 'archer';
  const f = start(6,1,{heroes:[hero(0,heroClass,{level:100,skills:{[skill]:1},attrs:{dex:99}})]});
  const h = f.heroes[0];
  const aim = packPoint(f.lab.atlas,0,0,f.now+.6);
  cast(f,h,skill,aim);
  const events = run(f,4);
  expect(events.some(e=>e.k==='dmg' && e.by===h.id)).toBe(true);
  expect(f.atlas.packs[0].active).toBe(true);
  expect(events.filter(e=>e.k==='spawn')).toHaveLength(f.atlas.packs[0].count);
});

it('lets a long-range group pursue the shooter without targeting an uninvolved scout', () => {
  const archer = hero(0,'archer',{level:100,skills:{horizonShot:1},attrs:{dex:99}});
  const f = start(40,2,{heroes:[archer,hero(1,'mage')]});
  const [h,other] = f.heroes;
  const pack = f.atlas.packs[0];
  const d = Math.hypot(h.x-pack.x,h.z-pack.z);
  f.jump(h,pack.x+(h.x-pack.x)*18/d,pack.z+(h.z-pack.z)*18/d);
  f.jump(other,h.x,h.z);
  cast(f,h,'horizonShot',pack);
  run(f,4);
  const target = f.foes.find(o=>o.home===pack && o.hp < o.maxHp);
  expect(target).toBeTruthy();
  expect(f.marks(target)).toEqual([h]);
});

it('allows area attacks on patrolling escorts but protects the miniboss entrance', () => {
  const f = start(6);
  const c = f.atlas.camps[0];
  const pos = patrolPoint(c,f.now,1);
  expect(c.active).toBe(false);
  const mini = f.atlas.camps.at(-1);
  expect(f.foesIn({k:'circle',x:mini.x,z:mini.z,r:5})).toHaveLength(0);
  expect(mini.active).toBe(false);
  const hits = f.foesIn({k:'circle',...pos,r:1});
  expect(hits.some(o=>o.home===c && o.enemyId===c.members[1])).toBe(true);
  expect(f.foes.filter(o=>o.home===c)).toHaveLength(c.members.length);
});

it('keeps a scout’s spell and projectile across a pack clear and cancels pending attacks at the seal', () => {
  const f = start(6,2,{heroes:[hero(0,'mage'),hero(1,'archer')]});
  const [mage,archer] = f.heroes;
  const p = f.atlas.packs[0];
  arrive(f,p,archer);
  cast(f,mage,'fireball',{x:mage.x,z:mage.z+3});
  cast(f,archer,archer.basic,{x:mage.x,z:mage.z});
  for (const foe of f.foes) f.kill(foe);
  run(f,.1);
  expect(f.stage).toBe('way');
  expect(mage.casting).toBeTruthy();
  expect(f.shots.some(s=>s.h===archer)).toBe(true);
  expect(run(f,.5).some(e=>e.k==='shots' && e.by===mage.id)).toBe(true);
  cast(f,mage,'fireball');
  f.startPuzzle();
  expect(mage.casting).toBeFalsy();
  expect(f.shots).toHaveLength(0);
  press(f,archer,'cast',f.now,{skill:archer.basic});
  expect(f.shots).toHaveLength(0);
});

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
    expect(a.unlocked).toBe(false);
    expect(f.regroupAt).toBeFalsy();
    expect(a.packs).toHaveLength(f.lab.atlas.edges.length);
    expect(a.packs.some(p => p.main && p.rare)).toBe(true);
    expect(a.packs.filter(p => p.rare)).toHaveLength(id < 6 ? 1 : id < 76 ? 2 : 3);
    for (const p of a.packs.filter(p => p.main)) {
      if (a.slain >= a.need) break;
      if (!p.done) clear(f, p);
    }
    expect(a.slain).toBeGreaterThanOrEqual(a.need);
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

it('counts split road kills once, pays rare packs only on victory and never respawns them', () => {
  const f = start(81,2);
  const a = f.atlas;
  const first = a.packs.find(p => p.main && p.rare);
  const second = a.packs.find(p => !p.main && !p.rare);
  expect(f.foes).toHaveLength(0);
  arrive(f, first);
  arrive(f, second, f.heroes[1]);
  expect(f.foes).toHaveLength(first.count + second.count);
  const leader = f.foes.find(e => e.id === first.foeId);
  expect(leader.crowned).toBe(true);
  expect(leader.maxHp).toBeGreaterThan(f.foes.find(e => !e.crowned).maxHp);
  f.kill(leader);
  f.kill(leader);
  run(f, .1);
  expect(f.defeated).toEqual([{ enemyId: leader.enemyId, rareLeader: true }]);
  expect(a.slain).toBe(1);
  expect(a.view.roadKills).toBe(1);
  expect(f.finds).toEqual([]);
  for (const foe of f.foes) f.kill(foe);
  run(f,.2);
  expect(a.slain).toBe(first.count + second.count);
  expect(f.defeated).toHaveLength(a.slain);
  expect(f.defeated.slice(1).every(id => typeof id === 'string')).toBe(true);
  expect(f.finds).toEqual(['rarePack' + first.lane]);
  expect(a.checkpoint).toBeNull();
  arrive(f, first);
  expect(f.foes).toHaveLength(0);
  expect(a.view.markers.some(m => m.id === 'pack' + first.lane)).toBe(false);
  const claim = { floorId:81, difficultyId:'normal', seed:11, won:true, hero:{level:100,classId:'warrior'}, performance:{score:1} };
  const base = rollRewards(claim);
  expect(rollRewards({...claim,finds:f.finds}).materials.ember).toBe(base.materials.ember + 1);
  expect(rollRewards({...claim,finds:f.finds,won:false,progress:.5}).materials).toEqual({});
});

it('presents every chamber chief as a named encounter without awarding a floor victory', () => {
  for (let n = 1; n <= 99; n++) {
    const f = start(n);
    const c = f.atlas.camps.at(-1);
    f.jump(f.heroes[0], c.x, c.z);
    const arrival = run(f,.1).find(e => e.k === 'spawn' && e.unit.id === c.foeId);
    const chief = f.foes.find(e => e.id === c.foeId);
    expect(arrival.unit).toMatchObject({ boss:false, miniboss:{name:c.name, x:c.x, z:c.z, r:c.r} });
    expect(chief.radius).toBeCloseTo(ENEMIES[chief.enemyId].radius * MINIBOSS_SCALE);
    expect(f.sleeping(chief)).toBe(true);
    expect(f.boss).toBeFalsy();
    for (const id of chief.def.patterns) {
      expect(PATTERNS[id].name).toBeTruthy();
      expect(PATTERNS[id].steps.some(s => s.from === 'grid' || s.shape?.k === 'safe' || s.summon)).toBe(false);
    }
    run(f,1.8);
    expect(f.sleeping(chief)).toBeFalsy();
    chief.target = f.heroes[0];
    const move = chief.def.patterns[0];
    f.begin(chief, move);
    const warning = f.view('h0').blows.find(b => b.by === chief.id);
    expect(warning).toMatchObject({move, school:chief.def.property});
    chief.hp = Math.floor(chief.maxHp / 2);
    const events = run(f,.2);
    expect(events.filter(e => e.k === 'miniRage')).toHaveLength(1);
    const snapshot = f.view('h0').units.find(u => u.id === chief.id);
    expect(snapshot.miniRageAt).toBeGreaterThan(0);
    expect(snapshot.rageAt).toBeUndefined();
    expect(f.sleeping(chief)).toBeFalsy();
    expect(chief.tempo).toBe(1.25);
    f.kill(chief);
    run(f,.1);
    expect(f.result).toBeFalsy();
    expect(c.done).toBe(true);
    expect(f.finds).toContain('salvage');
  }
},15000);

it('keeps miniboss attacks local while an ally scouts elsewhere', () => {
  const f = start(6,2);
  const [one,two] = f.heroes;
  const c = f.atlas.camps.at(-1);
  arrive(f,c,one);
  const chief = f.foes.find(e => e.id === c.foeId);
  const hp = two.hp;
  f.hurt(two,10,chief,f.now);
  expect(two.hp).toBe(hp);
  expect(f.foeView(chief).miniboss.name).toBe(c.name);
  expect(f.marks(chief)).toEqual([one]);
});

it('requires entering the miniboss chamber and keeps the chief in it after a push', () => {
  const f = start(6);
  const c = f.atlas.camps.at(-1);
  const edge = { x:c.x + c.r + .1, z:c.z };
  arrive(f,edge);
  expect(c.active).toBe(false);
  arrive(f,c);
  const foe = f.foes.find(e => e.id === c.foeId);
  Object.assign(foe, edge);
  arrive(f,edge);
  expect(Math.hypot(foe.x - c.x, foe.z - c.z)).toBeLessThanOrEqual(c.r);
  expect(f.marks(foe)).toEqual([]);
});

it('keeps road sprint and jump available to a teammate outside an active chamber', () => {
  const f = start(91, 2);
  const [inside, outside] = f.heroes;
  arrive(f, f.atlas.camps[0], inside);
  expect(f.stage).toBe('wave');
  for (const h of f.heroes) {
    press(f, h, 'jump');
    h.movedAt = f.now - .08;
    h.slack = 0;
    const z = h.z;
    press(f, h, 'in', f.now, { z: z - 4, sprint: true });
    const pace = h === inside ? 1 : f.lab.pace * SPRINT;
    expect(z - h.z).toBeCloseTo(h.speed * .08 * 1.08 * pace);
  }
  expect(inside.landAt > f.now).toBe(false);
  expect(outside.landAt).toBeGreaterThan(f.now);
});

it('allows jumping while fighting a roaming pack on the road', () => {
  const f = start(55);
  arrive(f, f.atlas.packs[0]);
  expect(f.stage).toBe('wave');
  const [h] = f.heroes;
  press(f, h, 'jump');
  expect(h.landAt).toBeGreaterThan(f.now);
  expect(h.safe).toHaveLength(0);
});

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

it('keeps arming private, reports the impact, respects a jump and spares a low HP hero', () => {
  const f = start(55,2);
  // Clear the pack before testing a travel jump on its plate.
  clear(f, f.atlas.packs[0]);
  const trap = f.atlas.traps[0];
  trap.strike = null;
  const [standing, jumping] = f.heroes;
  arrive(f,trap,standing);
  arrive(f,trap,jumping);
  run(f,1.15);
  const cue = f.atlas.view.markers.find(m => m.id === trap.id);
  expect(trap.strike).toBeGreaterThan(f.now);
  expect(Object.keys(cue).sort()).toEqual(['id', 'kind', 'r', 'type', 'x', 'yaw', 'z']);
  standing.hp = 12;
  f.input('h1',{t:'jump'});
  run(f,.45);
  expect(standing.hp).toBe(1);
  expect(jumping.hp).toBe(jumping.stats.hp);
  expect(trap.coolAt).toBeGreaterThan(f.now);
  const fired = f.atlas.view.markers.find(m => m.id === trap.id);
  expect(fired.firedAt).toBeCloseTo(trap.coolAt - 6, 2);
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
  // Reproduce the dash from the north lip even when the ravine stretches.
  Object.assign(foe,{x:c.x+3.5, z:c.z-10.5, yaw:Math.atan2(7.9,-23.6), inertUntil:0});
  const b = { id:410, foe, step:{move:'dash'}, shape:{len:25}, flash:f.now, hit:f.now+.5 };
  f.follow(b);
  expect(b.shape.len).toBeLessThan(2);
  expect(foe.motion.z1).toBeGreaterThan(c.z-13);
  const hp = foe.hp = Math.round(foe.hp * .7);
  Object.assign(foe,{motion:null, x:c.x+11.4, z:c.z-34.1});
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
