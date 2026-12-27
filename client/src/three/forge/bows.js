/** Two recurved limbs, wrapped riser, paired nocks and an inlaid spine.
 * One recipe serves the portrait painter and the model held by the archer. */
import { ITEM_TEMPLATES } from '@ascension/shared';
import { bit } from './bits.js';
import { look } from './frame.js';
import { cyl, octa, slab, tube, isPicture } from './shapes.js';
import { S } from './stuff.js';

export function bow({ n, rank, base, metal, trim, stone, light }) {
  const sweep = .36 + (n * 3 + rank) % 7 * .045;
  const tips = -.43 - (n * 7 + rank) % 6 * .054;
  const flare = .18 + (n + rank * 3) % 5 * .048;
  const crown = .045 + rank * .009;
  const limb = side => {
    const y = t => t * side;
    const curve = [[0, y(.15), 0], [.1, y(.37), 0], [.08, y(.58), 0],
      [-sweep * .55, y(.96), 0], [-sweep, y(1.23), 0], [tips - .12, y(1.41), 0], [tips, y(1.66), 0]];
    const feather = (offset, size) => bit(slab([[0,0], [flare * size, y(.33 * size)], [.11, y(.26 * size)], [-.1, y(.43 * size)], [-.05, y(.12 * size)]], .105, .009),
      offset ? trim : metal, { p: [.045, y(.35 + offset), 0] });
    return [
      bit(tube(curve, t => .086 - t * .052, { steps: 20 }), base),
      bit(tube(curve.map(([x, h, z]) => [x + .044, h, z]), .023, { steps: 18 }), trim),
      bit(cyl(.085,.085,.061), trim, { p: [0, y(.17),0], tag: 'trim' }),
      bit(octa(.082), metal, { p: [tips, y(1.66),0], s: [1,1.65,1] }),
      bit(octa(.14), metal, { p: [.072, y(.42),0], s: [.96,1.85,.93] }),
      bit(octa(crown), stone, { p: [.085, y(.42), .13], s: [1,1.7,.65] }),
      feather(0,1), rank > 0 && feather(.15,.85), rank >= 2 && feather(.28,.69),
      rank >= 3 && bit(octa(.1), stone, { p: [tips, y(1.55),0], s: [1,1.85,1] }),
    ];
  };
  return [
    bit(cyl(.062,.062,.43), S.hide), limb(-1), limb(1),
    bit(cyl(.014,.014,3.32,5), S.ivory, { p: [tips,0,0], tag: 'bowstring' }),
    isPicture() && [
      bit(cyl(.032,.032,1.78), metal, { p: [.12,0,.09], r: [0,0,90] }),
      bit(slab([[.77,-.14],[1.26,0],[.77,.14],[.86,0]], .085, .01), trim, { p: [0,0,.09] }),
      bit(slab([[-.91,-.105],[-.65,-.1],[-.5,0],[-.65,.1],[-.91,.105],[-.8,0]], .035, .009), stone, { p: [0,0,.09] }),
    ],
    look({ lean: -35 - (n * 5 + rank) % 15, roll: 11, tilt: 5, rim: light }),
  ];
}

const woods = [S.oak, S.bark, S.dark, S.hide];
const metals = [S.iron, S.bronze, S.steel, S.verdigris];
const gems = [S.amber, S.emerald, S.aqua, S.ruby, S.amethyst];
export default Object.fromEntries(Object.values(ITEM_TEMPLATES).filter(t => t.weapon === 'bow').map(t => {
  const n = (t.floor - 1) / 2;
  return [t.id, () => bow({ n, rank: -1, base: woods[n % 4], metal: metals[Math.floor(n / 2) % 4], trim: n % 2 ? S.silver : S.brass, stone: gems[n % 5], light: gems[n % 5].tip })];
}));
