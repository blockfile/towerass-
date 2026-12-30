import { expect, it } from 'vitest';
import { OBJECTIVES, bossOf, objectiveAt, rowOf, skillAt } from '@ascension/shared';
import { Fight } from '../src/game/fight.js';
import { hero, run } from './support/arena.js';

function room(floorId, lane = 0, count = 1) {
  const heroes = Array.from({ length: count }, (_, i) => hero(i, 'mage', { level: 100, stats: { hp: 50000 } }));
  const f = new Fight({ heroes, floorId, day: 20602, seed: 124, difficultyId: 'normal' });
  run(f, 1.7);
  const target = f.ahead()[lane];
  for (const h of f.heroes) f.jump(h, target.ax, target.az);
  run(f, .63);
  expect(f.stage).toBe('wave');
  for (const o of f.foes) o.restUntil = Infinity;
  return f;
}
function move(f, m, h = f.heroes[0]) {
  f.jump(h, m.x, m.z);
}
function clear(f) {
  for (const enemy of f.foes) f.kill(enemy);
  run(f, .1);
}

it('offers every objective, vaults are optional, and each route has different tasks after the tutorial', () => {
  const played = new Set();
  for (let floor = 1; floor <= 100; floor++) {
    const local = new Set();
    const stops = [...rowOf(floor)].filter(c => c === 'F' || c === 'R');
    stops.forEach((type, i) => {
      const fork = type === 'F';
      for (const side of fork ? [0,1] : [0]) {
        const kind = objectiveAt(floor, i, side, fork);
        if (floor !== 1) expect(local.has(kind), 'floor ' + floor).toBe(false);
        if (kind === 'vault') expect(fork).toBe(true);
        played.add(kind);
        local.add(kind);
      }
    });
  }
  expect(played).toEqual(new Set(Object.keys(OBJECTIVES)));
});

it('extermination waits for the last foe and the two-step cache grants its bonus once', () => {
  const f = room(1);
  expect(f.trial.id).toBe('clear');
  move(f, f.terrain.cache);
  run(f, .1);
  expect(f.terrain.cache.kind).toBe('chest');
  move(f, f.terrain.cache);
  run(f, .3);
  expect(f.finds).toEqual(['cache']);
  f.kill(f.foes[0]);
  expect(f.stage).toBe('wave');
  clear(f);
  expect(f.stage).toBe('way');
  expect(f.view('h0').encounters).toEqual(f.encounters());
});

it('survival escalates at six second intervals and surviving does not credit escaped kills', () => {
  const f = room(3);
  expect(f.trial.id).toBe('survive');
  run(f, 6.3);
  expect(f.trial.batch).toBe(2);
  run(f, 6.3);
  expect(f.trial.batch).toBe(3);
  const events = run(f, 6);
  expect(f.stage).toBe('way');
  expect(f.defeated).toHaveLength(0);
  expect(f.fallen).toHaveLength(0);
  expect(events.some(e => e.k === 'left')).toBe(true);
  expect(f.foes).toHaveLength(0);
});

it('a marked hunt ends on the quarry, leaving its escorts out of all reward rolls', () => {
  const f = room(13);
  const target = f.trial.mark;
  expect(f.trial.id).toBe('hunt');
  expect(f.foes.length).toBeGreaterThan(1);
  f.kill(target);
  expect(f.stage).toBe('way');
  expect(f.defeated).toEqual([target.enemyId]);
});

it('the rush spawns sequential champions with additional moves and one credit per kill', () => {
  const f = room(97);
  expect(f.trial.id).toBe('rush');
  let speed = 0;
  for (let i = 0; i < 3; i++) {
    const live = f.foes.filter(e => !e.dead);
    expect(live).toHaveLength(1);
    const champ = live[0];
    expect(champ.speed).toBeGreaterThan(speed);
    speed = champ.speed;
    expect(champ.def.patterns).toContain(bossOf(97).patterns[i]);
    f.kill(champ);
  }
  expect(f.stage).toBe('way');
  expect(f.defeated).toHaveLength(3);
});

it('rescuers can split up before the deadline or lose the rescue bonus after it', () => {
  const f = room(4, 0, 2);
  f.trial.points.forEach((p, i) => move(f, p, f.heroes[i]));
  run(f, 1.6);
  expect(f.finds).toContain('rescue');
  expect(f.stage).toBe('way');
  expect(f.defeated).toHaveLength(0);
  const late = room(4);
  run(late, 24.2);
  expect(late.trialView.markers).toHaveLength(0);
  clear(late);
  expect(late.finds).not.toContain('rescue');
});

it('a defender intercepts a siege and repairs the damaged crystal', () => {
  const f = room(7);
  const m = f.trial.points[0];
  const siege = f.foes.find(o => o.sieger);
  for (const o of f.foes) o.speed = 0;
  Object.assign(siege, { x: m.x, z: m.z });
  f.jump(f.heroes[0], m.x + 4, m.z);
  run(f, 1);
  const damaged = f.trial.integrity;
  expect(damaged).toBeLessThan(100);
  move(f, m);
  run(f, .4);
  expect(f.trial.integrity).toBeGreaterThan(damaged);
  clear(f);
  expect(f.finds).toContain('defense');
});

it('a lost crystal enrages the attackers and forfeits the bonus without locking the door', () => {
  const f = room(7);
  f.trial.integrity = .05;
  const siege = f.foes.find(o => o.sieger);
  const damage = siege.atk;
  Object.assign(siege, { x: f.ground.x, z: f.ground.z });
  f.jump(f.heroes[0], f.ground.x + 4, f.ground.z);
  run(f, .15);
  expect(siege.atk).toBeCloseTo(damage * 1.2);
  clear(f);
  expect(f.stage).toBe('way');
  expect(f.finds).not.toContain('defense');
});

it('the vault warns, deals avoidable damage and can be opened without killing its guards first', () => {
  const f = room(12);
  const p = f.trial.points[0], h = f.heroes[0];
  f.jump(h, p.x + 3, p.z);
  run(f, 4.1);
  expect(h.hp).toBeLessThan(h.stats.hp);
  move(f, p);
  run(f, 2.8);
  expect(f.finds).toContain('vault');
  expect(f.stage).toBe('wave');
  clear(f);
  expect(f.finds.filter(k => k === 'vault')).toHaveLength(1);
});

it('both standing and ranged attacks destroy seals, and only this climb gets the weaker boss', () => {
  const f = room(2);
  const h = f.heroes[0];
  const [seal, other] = f.trial.points;
  const shot = skillAt('arcaneBolt', 1);
  const aim = { tx: seal.x, tz: seal.z, yaw: -Math.PI / 2 };
  f.strikeMarker(h, shot, aim);
  expect(f.trial.points[0].fill).toBe(.5);
  f.strikeMarker(h, shot, aim);
  move(f, other);
  run(f, 1.6);
  expect(f.sealsBroken).toBe(2);
  clear(f);
  f.enter({ room: 0, list: [] });
  clear(f);
  f.enter({ room: 0, list: [] });
  run(f, 2);
  const retry = new Fight({ heroes: [hero(0,'mage',{ level: 100, stats: { hp: 50000 } })], floorId: 2, from:'stair', seed:124, difficultyId:'normal' });
  run(retry, 4);
  expect(f.boss.maxHp).toBe(Math.round(retry.boss.maxHp * .96));
});

it('forest roots halt poison and frost crystals stop sliding after destruction', () => {
  for (const floor of [6,31]) {
    const f = room(floor);
    run(f, 1.1);
    const obstacle = f.terrain.breakable;
    move(f, obstacle);
    run(f, 1.7);
    expect(f.terrain.breakable).toBeNull();
    expect(f.terrain.hazards.some(m => ['frost','poison'].includes(m.kind))).toBe(false);
  }
});

it('the falling bridge displacement and paired portals remain inside the room', () => {
  const desert = room(11), h = desert.heroes[0];
  run(desert, 7.2);
  const bridge = desert.terrain.hazards.find(m => m.kind === 'bridge');
  move(desert, bridge);
  run(desert, 2.7);
  expect(Math.abs(h.x - bridge.x)).toBeGreaterThan(2);
  expect(desert.ground.place(h.x,h.z)).toEqual([h.x,h.z]);
  const sky = room(41);
  const [gate, exit] = sky.terrain.portals;
  move(sky, gate);
  run(sky, 2.4);
  expect(sky.heroes[0].x).toBeCloseTo(exit.x);
  move(sky, sky.ground);
  run(sky, .1);
  move(sky, exit);
  run(sky, .1);
  expect(sky.heroes[0].x).toBeCloseTo(gate.x);
});

it('hides submerged traps until impact without hiding the flood', () => {
  const f = room(21);
  run(f, 1.2);
  const plate = f.terrain.hazards.find(m => m.kind === 'trap');
  expect(plate).toBeDefined();
  expect(f.terrainView.markers.map(m => m.kind)).toEqual(['water']);
  expect(f.terrainView.hint).not.toMatch(/trap/i);
  run(f, 2.2);
  const impact = f.terrainView.markers.find(m => m.kind === 'atlasTrap');
  expect(impact).toMatchObject({type:'tide', x:plate.x, z:plate.z});
  expect(impact.firedAt).toBeGreaterThanOrEqual(plate.until);
  run(f, 1.4);
  expect(f.terrainView.markers.map(m => m.kind)).toEqual(['water']);
});

it('submerged traps can be dodged and the true refuge keeps a hero safe', () => {
  for (const floor of [21, 81]) {
    const f = room(floor);
    run(f, 1.2);
    const m = f.terrain.hazards.find(p => p.outer || p.kind === 'safe');
    const h = f.heroes[0];
    h.safe.push([f.now, f.now + 2.4]);
    move(f, m);
    run(f, 4.1);
    expect(h.hp).toBe(h.stats.hp);
  }
});

it('fractures alternate with islands and refuges on upper floors', () => {
  const f = room(81);
  run(f, 1.1);
  expect(f.terrain.hazards.map(m => m.kind)).toEqual(['safe','rift']);
  run(f, 6);
  expect(f.terrain.hazards.map(m => m.kind)).toEqual(['safe','crack']);
  run(f, 6);
  expect(f.terrain.hazards.filter(m => m.kind === 'crack')).toHaveLength(6);
});

it('the royal banner can be secured before its attackers, once per run', () => {
  const f = room(51);
  for (const foe of f.foes) foe.speed = 0;
  move(f, f.terrain.banner);
  run(f, 3.2);
  expect(f.finds).toContain('banner');
  expect(f.terrain.banner).toBeNull();
});

it('active markers on a reconnect match the live snapshot and clear on defeat', () => {
  const f = room(51);
  const event = run(f, 1.2).filter(e => e.k === 'encounters').at(-1);
  expect(event.encounters).toEqual(f.view('h0').encounters);
  f.finish(false);
  expect(f.view('h0').encounters).toEqual([]);
});
