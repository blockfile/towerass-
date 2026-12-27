/** What hangs beside the two passages of a fork: always one that pays and one that helps. `share` is 1 with one fork on the floor, 1/2 with two. */
export const SIGNS = {
  purse: { pays: true, gold: 0.5, ember: 1 },
  crown: { pays: true, hp: 2.5, jobExp: 0.4, loot: 0.4 },
  heart: { hp: 0.2 },
  sword: { atk: 0.12 },
};
export const PAYS = ['purse', 'crown'];
export const HELPS = ['heart', 'sword'];
export const JAR = { gold: 0.1 };
export function withBoon(stats, id, share) {
  const sign = SIGNS[id];
  const attack = 1 + (sign.atk ?? 0) * share;
  return {
    ...stats,
    hp: Math.round(stats.hp * (1 + (sign.pays ? 0 : (sign.hp ?? 0) * share))),
    atk: Math.round(stats.atk * attack),
    ...(stats.matk != null && { matk: Math.round(stats.matk * attack) }),
  };
}
