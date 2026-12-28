import { expect, it } from 'vitest';
import { BODY, BREAK, PARTY_LIMIT, dungeonScale, foeStats, floorOf, powerOf, recommendedParty, referenceHero } from '@ascension/shared';
import { Fight } from '../src/game/fight.js';
import { cast, duel, evenDice, hero, run } from './support/arena.js';

it('adds pressure above five without increasing the recommended minimum or shortening warnings', () => {
  const { boss, minions } = floorOf(100);
  expect(recommendedParty(100)).toBe(5);
  for (const enemy of [boss, minions[0]]) {
    const stats = n => foeStats(enemy, 100, 'normal', n);
    expect(stats(1).atk).toBe(stats(5).atk);
    for (let n = 6; n <= PARTY_LIMIT; n++) {
      expect(stats(n).hp).toBeGreaterThan(stats(n - 1).hp);
      expect(stats(n).atk / stats(5).atk).toBeCloseTo(1 + (n - 5) * .03, 6);
      expect(stats(n).lead).toBe(stats(5).lead);
    }
  }
});

it.each([80, 81, 100])('changes the final quarter of boss recovery starting on floor 81 (floor %i)', floorId => {
  const fight = new Fight({ floorId, difficultyId: 'normal', heroes: [hero(0, 'warrior', { level: floorId })], seed: 4 });
  fight.rng = evenDice;
  const boss = fight.spawn(fight.floor.boss, 0, 0);
  const lead = boss.lead;
  boss.wounded = true;
  const recovery = fraction => {
    boss.hp = boss.maxHp * fraction;
    fight.rest(boss);
    return boss.restUntil - fight.now;
  };
  const middle = recovery(0.4);
  expect(recovery(0.25)).toBeCloseTo(floorId >= 81 ? middle * 2 / 3 : middle);
  expect(boss.lead).toBe(lead);
});

it('fits the whole party in the entrance and scales newly spawned enemies to the remaining group', () => {
  const heroes = Array.from({ length: PARTY_LIMIT }, (_, i) => hero(i));
  const fight = new Fight({ floorId: 1, difficultyId: 'normal', heroes, day: 20431, seed: 12 });
  for (const [i, h] of fight.heroes.entries()) {
    expect(fight.ground.place(h.x, h.z)).toEqual([h.x, h.z]);
    if (i) expect(h.x - fight.heroes[i - 1].x).toBeGreaterThan(BODY * 2);
  }
  const boss = fight.spawn(fight.floor.boss, 0, 0);
  const scale = dungeonScale(1, heroes);
  expect(boss.level).toBe(12);
  expect(boss.maxHp).toBe(foeStats(fight.floor.boss, 1, 'normal', PARTY_LIMIT, scale).hp);
  expect(boss.poiseMax).toBeGreaterThan(BREAK.max);
  fight.forfeit('h7');
  const next = fight.spawn(fight.floor.minions[0], 0, 0);
  expect(next.atk).toBe(foeStats(next.enemyId, 1, 'normal', PARTY_LIMIT - 1, scale).atk);
});

it.each([['cleric', 'callBack', 10], ['cleric', 'highWater', 5], ['bard', 'anthem', 10]])(
  '%s can use %s to revive one chosen hero among seven fallen allies', (classId, id, rank) => {
    const party = [[classId, { level: 80, skills: { [id]: rank } }], ...Array(PARTY_LIMIT - 1).fill('warrior')];
    const { fight, h } = duel({ party });
    for (const member of fight.heroes.slice(1)) fight.fall(member);
    const chosen = fight.heroes[PARTY_LIMIT - 1];
    cast(fight, h, id, chosen);
    run(fight, 1);
    expect(fight.standing().map((o) => o.id)).toEqual([h.id, chosen.id]);
    if (id === 'anthem') expect(chosen.statuses.has('might')).toBe(true);
  },
);

it.each([
  [1, [100], 100],
  [1, [100, 1], 51],
  [1, [100, 1, 1, 1, 1, 1, 1, 1], 13],
  [20, [21, 21, 22], 21],
  [80, [70, 72], 80],
])('uses the average base level on floor %i with %j', (floorId, levels, level) => {
  const heroes = levels.map((n, i) => hero(i, 'archer', { level: n }));
  const fight = new Fight({ floorId, heroes, difficultyId: 'normal', seed: 43, day: 20600 });
  const preview = dungeonScale(floorId, heroes);
  const minion = fight.spawn(fight.floor.minions[0], 0, 0);
  const boss = fight.spawn(fight.floor.boss, 0, 0);
  const view = fight.view('h0');
  expect(view.monsterLevel).toBe(level);
  for (const foe of [boss, minion]) {
    expect(foe.level).toBe(level);
    expect(view.units.find(u => u.id === foe.id).level).toBe(level);
    expect(foe.maxHp).toBe(foeStats(foe.enemyId, floorId, 'normal', levels.length, preview).hp);
    if (level > floorId) expect(foe.maxHp).toBeGreaterThan(foeStats(foe.enemyId, floorId, 'normal', levels.length).hp);
  }
});

it('keeps each hero at their own strength and awards participation only for actual work', () => {
  const heroes = [hero(0, 'mage', { level: 100 }), hero(1, 'warrior', { level: 1 })];
  const before = structuredClone(heroes);
  const fight = new Fight({ floorId: 1, difficultyId: 'normal', heroes, seed: 12 });
  const [veteran, novice] = fight.heroes;
  expect(veteran.stats).toEqual(before[0].stats);
  expect(novice.stats).toEqual(before[1].stats);
  expect(novice.hp).toBe(before[1].stats.hp);
  expect(heroes).toEqual(before);
  const boss = fight.spawn(fight.floor.boss, 0, 0);
  const solo = foeStats(fight.floor.boss, 1, 'normal', 1, dungeonScale(1, [heroes[0]]));
  expect(boss.maxHp).toBeGreaterThanOrEqual(solo.hp);
  expect(boss.atk).toBeGreaterThanOrEqual(solo.atk);
  fight.rng = evenDice;
  fight.hurt(novice, 1, boss, fight.now);
  expect(novice.down).toBe(true);
  expect(veteran.down).toBe(false);
  veteran.tally.damage = 500;
  expect(fight.part(novice)).toBe(0);
  novice.tally.damage = 10;
  expect(fight.part(novice)).toBeCloseTo(10 / 510 * 8, 3);
  novice.tally.damage = 100;
  expect(fight.part(novice)).toBe(1);
  fight.forfeit('h1');
  const later = fight.spawn(fight.floor.boss, 0, 0);
  expect(later.level).toBe(51);
  expect(later.maxHp).toBe(boss.maxHp);
});

it('each additional hero above five increases enemy HP throughout the tower', () => {
  for (const floorId of [1, 10, 35, 60, 80, 100]) {
    const { boss, minions } = floorOf(floorId);
    for (const enemy of [boss, minions[0]]) {
      const hp = n => foeStats(enemy, floorId, 'normal', n).hp;
      for (let i = 6; i <= PARTY_LIMIT; i++) expect(hp(i)).toBeGreaterThan(hp(i - 1));
      if (floorId === 1 && enemy === boss) expect(hp(PARTY_LIMIT)).toBeGreaterThan(hp(1) * PARTY_LIMIT * 2);
    }
  }
});

it('uses the same HP in the party preview and on the server, even with seven low-level guests', () => {
  const heroes = Array.from({ length: PARTY_LIMIT }, (_, i) => {
    const level = i ? 1 : 100;
    return hero(i, 'mage', { level, stats: referenceHero(level) });
  });
  const party = heroes.map(h => ({ level: h.level, power: powerOf(h.stats) }));
  const fight = new Fight({ floorId: 1, difficultyId: 'normal', heroes, seed: 95 });
  const boss = fight.spawn(fight.floor.boss, 0, 0);
  const preview = dungeonScale(1, party);
  expect(preview.level).toBe(13);
  expect(boss.maxHp).toBe(foeStats(fight.floor.boss, 1, 'normal', PARTY_LIMIT, preview).hp);
  const peers = heroes.map(() => ({ level: 13, power: powerOf(referenceHero(13)) }));
  expect(boss.maxHp).toBeGreaterThan(foeStats(fight.floor.boss, 1, 'normal', PARTY_LIMIT, dungeonScale(1, peers)).hp);
  const solo = dungeonScale(1, [heroes[0]]);
  for (const enemy of [fight.floor.boss, fight.floor.minions[0]]) {
    const alone = foeStats(enemy, 1, 'normal', 1, solo);
    const group = foeStats(enemy, 1, 'normal', PARTY_LIMIT, preview);
    expect(group.atk).toBeGreaterThanOrEqual(alone.atk);
    expect(group.hp).toBeGreaterThanOrEqual(alone.hp);
  }
  expect(fight.heroes.map(h => h.stats)).toEqual(heroes.map(h => h.stats));
  const [veteran, novice, idle] = fight.heroes;
  veteran.tally.damage = 10000;
  novice.tally.healing = 150;
  expect(fight.part(novice)).toBeGreaterThanOrEqual(0.2);
  expect(fight.part(idle)).toBe(0);
});

it('uses the boss wake time for pressure and never increases it after a teammate falls', () => {
  const damage = (size, seconds) => {
    const heroes = Array.from({ length: size }, (_, i) => hero(i, 'mage', { level: 100, stats: { hp: 100000, def: 0 } }));
    const fight = new Fight({ floorId: 93, difficultyId: 'normal', heroes, seed: 4 });
    fight.rng = evenDice;
    fight.now = 190;
    const boss = fight.spawn(fight.floor.boss, 0, 0, 5);
    boss.atk = 100;
    const h = fight.heroes[0];
    if (size > 1) fight.fall(fight.heroes[1]);
    fight.now = boss.inertUntil + seconds;
    if (size === 1) expect(fight.foeView(boss)).toMatchObject({ pressure: 8, wake: boss.inertUntil });
    fight.hurt(h, 1, boss, fight.now);
    return h.stats.hp - h.hp;
  };
  expect(damage(1, 60)).toBe(100);
  expect(damage(1, 360)).toBe(900);
  expect(damage(5, 360)).toBe(100);
});
