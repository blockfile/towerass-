import { S, dyed } from './stuff.js';

// Each row runs from dark ground to bright metal, binding, cut stone and light.
const finishes = {
  uncommon: [
    [S.oak, S.verdigris, S.brass, S.emerald, '#7bffc2'],
    [S.dark, S.copper, S.verdigris, S.aqua, '#8befff'],
    [S.hide, S.bronze, S.greenhide, S.amber, '#ffdb7b'],
    [S.bark, S.iron, S.leaf, S.rose, '#ffab9a'],
  ],
  rare: [
    [S.blued, S.silver, S.bluehide, S.sapphire, '#73dfff'],
    [S.ebony, S.ice, S.blued, S.aqua, '#87fff9'],
    [S.bluehide, S.bright, S.copper, S.rose, '#ffa5c6'],
    [S.slate, S.blued, S.silver, S.diamond, '#b2eaff'],
  ],
  epic: [
    [S.ebony, S.violet, S.silver, S.rose, '#ff73ed'],
    [S.plum, S.silver, S.purple, S.amethyst, '#c193ff'],
    [S.blackhide, S.rosy, S.violet, S.ruby, '#ff7088'],
    [S.violet, S.blackgold, S.rosy, S.aqua, '#74faff'],
  ],
  legendary: [
    [S.redhide, S.gold, S.ivory, S.ruby, '#ff8846'],
    [S.ebony, S.gold, S.verdigris, S.emerald, '#6cffcd'],
    [S.blued, S.ivory, S.gold, S.amber, '#ffda6b'],
    [S.plum, S.gold, S.redhide, S.amethyst, '#ffb6fc'],
  ],
};

// The same template always has the same pattern. A boss and a regular drop
// on its floor get separate indices even when they occupy the same slot.
export function finish(piece, rarity) {
  const rank = Object.keys(finishes).indexOf(rarity);
  const n = piece.weapon ? (piece.floor - 1) / 2 : piece.floor - 1 + (piece.boss ? 100 : 0);
  const pick = (names, offset = 0, step = 1) => {
    const list = names.split(' ');
    return list[(n * step + rank + offset) % list.length];
  };
  const [base, metal, trim, stone, light] = finishes[rarity][(Math.floor(n / 3) + n * 2 + rank) % 4];
  const enamel = dyed(S.steel, trim.low, stone.tip);
  return { n, rank, base, metal, trim, stone, light, enamel, pick };
}
