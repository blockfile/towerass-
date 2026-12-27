import { expect, it } from 'vitest';
import { BODY, BREAK, PARTY_LIMIT, foeStats, floorOf, recommendedParty } from '@ascension/shared';
import { Fight } from '../src/game/fight.js';
import { cast, duel, hero, run } from './support/arena.js';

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

it('fits the whole party in the entrance and scales newly spawned enemies to the remaining group', () => {
  const heroes = Array.from({ length: PARTY_LIMIT }, (_, i) => hero(i));
  const fight = new Fight({ floorId: 1, difficultyId: 'normal', heroes, day: 20431, seed: 12 });
  for (const [i, h] of fight.heroes.entries()) {
    expect(fight.ground.place(h.x, h.z)).toEqual([h.x, h.z]);
    if (i) expect(h.x - fight.heroes[i - 1].x).toBeGreaterThan(BODY * 2);
  }
  const boss = fight.spawn(fight.floor.boss, 0, 0);
  expect(boss.maxHp).toBe(foeStats(fight.floor.boss, 1, 'normal', PARTY_LIMIT).hp);
  expect(boss.poiseMax).toBeGreaterThan(BREAK.max);
  fight.forfeit('h7');
  const next = fight.spawn(fight.floor.minions[0], 0, 0);
  expect(next.atk).toBe(foeStats(next.enemyId, 1, 'normal', PARTY_LIMIT - 1).atk);
});

it.each([['cleric', 'callBack', 10], ['cleric', 'highWater', 5], ['bard', 'anthem', 10]])(
  '%s can use %s to revive all seven fallen allies', (classId, id, rank) => {
    const party = [[classId, { level: 80, skills: { [id]: rank } }], ...Array(PARTY_LIMIT - 1).fill('warrior')];
    const { fight, h } = duel({ party });
    for (const member of fight.heroes.slice(1)) fight.fall(member);
    cast(fight, h, id);
    run(fight, 1);
    expect(fight.standing()).toHaveLength(PARTY_LIMIT);
  },
);
