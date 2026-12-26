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
export const withBoon = (stats, id, share) => ({ ...stats, hp: Math.round(stats.hp * (1 + (SIGNS[id].pays ? 0 : (SIGNS[id].hp ?? 0) * share))), atk: Math.round(stats.atk * (1 + (SIGNS[id].atk ?? 0) * share)) });
