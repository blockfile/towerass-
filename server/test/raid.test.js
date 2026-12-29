import { expect, it } from 'vitest';
import { GRACE, Rng, SKILLS, TICK, bossOf, skillAt } from '@ascension/shared';
import { PLAYERS, Player } from '../scripts/player.mjs';
import { Fight } from '../src/game/fight.js';
import { cast, hero, of, press, run, until } from './support/arena.js';

// Start through the real stair retry. Hold the ordinary attack rotation so
// every observed hit or summoned foe belongs to the tested mechanic.
function raid(floorId, party = ['warrior']) {
  const heroes = party.map((kind, i) => hero(i, kind, { level: 100, stats: { hp: 1e5 },
    ...(kind === 'mage' && { skills: { fireball: 10 }, slots: ['fireball'] }) }));
  const f = new Fight({ heroes, floorId, difficultyId: 'normal', from: 'stair', seed: 3 });
  run(f, 4);
  expect(f.stage).toBe('boss');
  Object.assign(f.boss, { restUntil: Infinity, speed: 0 });
  until(f, f.boss.inertUntil + 4.1);
  return f;
}

it('holds the raid clock during rage and never regrows the last ledge after healing', () => {
  const f = raid(100);
  const b = f.boss;
  const hit = hp => f.wound(b, f.heroes[0], b.hp - Math.floor(b.maxHp * hp), {final:true});
  hit(.16);
  run(f,.1);
  expect(f.raidState.radius).toBe(7);
  const pulse = f.raidState.pulse;
  hit(.14);
  expect(f.raidState.pulse).toBeCloseTo(pulse+3);
  run(f,3.2);
  expect(b.hp/b.maxHp).toBeCloseTo(.45);
  expect(f.raidView.phase).toBe(3);
  expect(f.raidState.radius).toBe(7);
  expect(f.raidView.markers[0].until).toBeCloseTo(pulse+3);
});

function stand(h, x, z) {
  Object.assign(h, { x, z, trail: [] });
}

it('81 lets the party split the fires, shelter in one or risk the dark', () => {
  const f = raid(81, ['warrior', 'bard']);
  const [one, two] = f.heroes;
  const [fire] = f.raidView.markers;
  stand(one, fire.x, fire.z);
  run(f, .2);
  expect(f.view(one.characterId).encounters).toContainEqual(expect.objectContaining({ darkness: true, progress: '1 / 2 lit' }));
  until(f, fire.until + GRACE + TICK);
  expect(one.hp).toBe(one.stats.hp);
  expect(two.hp).toBeLessThan(two.stats.hp);
  expect(f.raidView).toBeNull();
  run(f, 23.1);
  f.raidView.markers.forEach((m, i) => stand(f.heroes[i], m.x, m.z));
  run(f, .2);
  expect(f.raidView).toBeNull();
});

it('85 only copies released attacks, warns and returns the learned Fire Bolt barrage', () => {
  const f = raid(85, ['mage']);
  const h = f.heroes[0];
  cast(f, h, 'fireball', f.boss);
  expect(h.casting).toBeTruthy();
  f.cancelCast(h);
  run(f, .1);
  expect(f.raidState.echo).toBeFalsy();
  cast(f, h, 'fireball', f.boss);
  until(f, h.casting.hit + TICK);
  f.boss.restUntil = f.now;
  const events = run(f, .2);
  expect(f.raidView.hint).toContain('Fire Bolt');
  expect(of(events, 'warn', { by: f.boss.id })).toHaveLength(1);
  expect(f.blows[0].step.shots.waves).toBe(5);
  const shots = of(until(f, f.blows[0].hit + TICK), 'shots', { side: 'foe' });
  expect(shots).toHaveLength(5);
});

it('85 translates every damaging hero skill into a finite warning and an interruptible plan', () => {
  const f = raid(85);
  const h = f.heroes[0];
  for (const id of Object.keys(SKILLS)) {
    const skill = skillAt(id, 1);
    if (!skill.power || id === h.basic) continue;
    f.rememberRaidSkill(h, skill);
    f.boss.restUntil = f.now;
    f.raidState.next = f.now;
    f.raidView = null;
    f.tickRaid();
    expect(f.blows.length, id).toBeGreaterThan(0);
    for (const b of f.blows) {
      expect(Number.isFinite(b.hit) && b.hit > f.now, id).toBe(true);
      const spec = b.shape ?? b.step.shots;
      expect(Object.values(spec).filter(v => typeof v === 'number').every(Number.isFinite), id).toBe(true);
    }
    f.interrupt(f.boss);
    expect(f.blows).toHaveLength(0);
  }
});

it('86 shelters everyone inside the real corner and punishes the false ones', () => {
  const f = raid(86, ['mage','bard']);
  const [safe, fake] = f.raidView.markers;
  const [one, two] = f.heroes;
  stand(one, safe.x, safe.z);
  stand(two, fake.x, fake.z);
  until(f, safe.until + GRACE + .1);
  expect(one.hp).toBe(one.stats.hp);
  expect(two.hp).toBeLessThan(two.stats.hp);
  expect(f.raidView).toBeNull();
  run(f, 17.1);
  expect(f.raidView.markers[0].x).not.toBe(safe.x);
});

it('94 lets one player dismantle both locks in sequence, and the ward also expires on its own', () => {
  const f = raid(94);
  const h = f.heroes[0], [one, two] = f.raidView.markers;
  const hit = () => f.wound(f.boss, h, 1000, { ignore: 1 });
  const guarded = hit();
  stand(h, one.x, one.z);
  run(f, 1.6);
  expect(f.raidView.markers).toHaveLength(1);
  expect(hit()).toBeGreaterThan(guarded);
  stand(h, two.x, two.z);
  run(f, 1.6);
  expect(f.raidView).toBeNull();
  expect(hit()).toBeCloseTo(guarded * 2.5, -1);
  stand(h, 0, 0);
  run(f, 20.1);
  expect(f.boss.ward).toBe(.6);
  run(f, 12.1);
  expect(f.boss.ward).toBe(0);
});

it('90 accepts a cleanse before the verdict locks and a defender’s parry after it locks', () => {
  const f = raid(90, ['mage', 'warrior']);
  const [mage, warrior] = f.heroes;
  expect(f.raidView.markers[0].target).toBe(mage.id);
  expect(f.cleanse(mage)).toBe(1);
  run(f, .1);
  expect(f.raidView).toBeNull();
  run(f, 15.1);
  const m = f.raidView.markers[0];
  expect(m.target).toBe(warrior.id);
  until(f, m.until - 1.4);
  const b = f.blows[0];
  expect(b.parry).toBe(true);
  stand(mage, m.x, m.z);
  until(f, b.flash + TICK);
  press(f, mage, 'parry');
  expect(b.parried).toBe(true);
  until(f, m.until + GRACE + TICK);
  expect(warrior.hp).toBe(warrior.stats.hp);
  expect(f.raidView).toBeNull();
});

it('90 strikes the locked location rather than following a hero out of it', () => {
  const f = raid(90, ['bard', 'warrior']);
  const [one, two] = f.heroes;
  const m = f.raidView.markers[0];
  stand(one, 1.5, 5);
  const following = run(f, .5);
  expect(of(following, 'encounters')).toHaveLength(0);
  until(f, m.until - 1);
  expect(m.x).toBe(1.5);
  expect(m.target).toBeUndefined();
  stand(one, 0, -6);
  until(f, m.until + GRACE + TICK);
  expect(one.hp).toBe(one.stats.hp);
  expect(two.hp).toBeLessThan(two.stats.hp);
});

it('93 restores attack for each singer stopped, including by CC and by contact', () => {
  const f = raid(93, ['bard', 'mage', 'warrior']);
  const [a, b] = f.foes.filter(o => o.singer);
  expect(f.boss.atk).toBeCloseTo(f.raidState.attack * 1.3);
  f.give(a, 'silenced', { until: f.now + 3, h: f.heroes[0] });
  run(f, TICK);
  expect(a.dead).toBe(true);
  expect(f.boss.atk).toBeCloseTo(f.raidState.attack * 1.15);
  stand(f.heroes[1], b.x, b.z);
  run(f, TICK);
  expect(b.dead).toBe(true);
  expect(f.boss.atk).toBe(f.raidState.attack);
  expect(f.raidView).toBeNull();
  expect(f.defeated).toEqual([]);
});

it('95 mirrors each living hero, with class attacks and no additional card rolls', () => {
  const f = raid(95, ['warrior', 'archer', 'mage', 'bard', 'cleric', 'assassin', 'necromancer', 'mage']);
  const copies = f.foes.filter(o => o.mirrorOf);
  expect(copies.map(o => o.mirrorOf)).toEqual(f.heroes.map(h => h.id));
  expect(new Set(copies.map(o => o.def.patterns.join(','))).size).toBe(7);
  expect(f.view('h0').units.filter(o => o.mirrorOf)).toHaveLength(8);
  expect(run(f, 6).some(e => e.k === 'warn' && copies.some(c => c.id === e.by))).toBe(true);
  for (const c of copies) f.kill(c);
  run(f, TICK);
  expect(f.raidView).toBeNull();
  expect(f.defeated).toEqual([]);
  expect(f.result).toBeFalsy();
});

it('99 warns before damaging the outer ring, shrinks with HP and respects dodges', () => {
  const f = raid(99, ['warrior', 'archer']);
  const [one, two] = f.heroes;
  const [rim] = f.raidView.markers;
  expect(rim.outer).toBe(true);
  stand(one, 11, 0);
  stand(two, -11, 0);
  one.safe.push([rim.until - .1, rim.until + .1]);
  until(f, rim.until - .2);
  expect(two.hp).toBe(two.stats.hp);
  until(f, rim.until + GRACE + TICK);
  expect(one.hp).toBe(one.stats.hp);
  expect(two.hp).toBeLessThan(two.stats.hp);
  f.boss.hp = f.boss.maxHp * .2;
  run(f, TICK);
  expect(f.raidView.markers[0].r).toBeLessThan(rim.r);
  expect(f.raidView.markers[0].until).toBeGreaterThan(f.now + 2);
});

it('100 changes attack pools and mechanics at both thresholds without changing the catalogue', () => {
  const original = structuredClone(bossOf(100));
  const f = raid(100);
  expect(f.raidView.phase).toBe(1);
  expect(f.raidView.markers[0].kind).toBe('star');
  const opening = f.boss.def.patterns;
  f.boss.hp = f.boss.maxHp * .6;
  run(f, 2.2);
  expect(f.raidView.phase).toBe(2);
  expect(f.raidView.markers[0].kind).toBe('nova');
  expect(f.boss.def.patterns).not.toEqual(opening);
  const second = f.boss.def.patterns;
  f.boss.hp = f.boss.maxHp * .32;
  run(f, .2);
  expect(f.raidView.phase).toBe(3);
  expect(f.raidView.markers[0].kind).toBe('collapse');
  expect(f.boss.def.patterns).not.toEqual(second);
  expect(bossOf(100)).toEqual(original);
  f.kill(f.boss);
  expect(f.view('h0').encounters).toEqual([]);
  expect(f.result.won).toBe(true);
});

it('100 allows a lone hero to align the stars and escape a warning before impact', () => {
  const f = raid(100);
  const h = f.heroes[0];
  expect(f.raidView.markers).toHaveLength(2);
  for (const m of f.raidView.markers) {
    stand(h, m.x, m.z);
    run(f, .2);
  }
  expect(f.raidView.markers).toEqual([]);
  run(f, 8);
  expect(h.hp).toBe(h.stats.hp);
  f.boss.hp = .5 * f.boss.maxHp;
  run(f, 2.3);
  expect(f.raidView.markers[0]).toMatchObject({ x: h.x, z: h.z });
  stand(h, 0, 0);
  run(f, 2.5);
  expect(h.hp).toBe(h.stats.hp);
  run(f, 12);
  expect(h.hp).toBeLessThan(h.stats.hp);
});

it('simulated parties need time to see signals and can divide the work', () => {
  const f = raid(81, ['mage', 'warrior']);
  const players = f.heroes.map(h => {
    const p = new Player(f, h.characterId, { ...PLAYERS.skilled, spread: 0, lapse: 0 }, new Rng(7));
    p.x = h.x;
    p.z = h.z;
    return p;
  });
  expect(players.map(p => p.raidDirection())).toEqual([null, null]);
  run(f, .3);
  const dirs = players.map(p => p.raidDirection());
  expect(dirs[0][0]).toBeLessThan(0);
  expect(dirs[1][0]).toBeGreaterThan(0);
});
