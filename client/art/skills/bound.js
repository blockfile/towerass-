/** Bound actions. Use the same grounds and lighting as the combat skills. */
import { at, bit } from '../../src/three/forge/bits.js';
import { box, ico, slab } from '../../src/three/forge/shapes.js';
import { S, glow } from '../../src/three/forge/stuff.js';
import { build } from '../forged.js';
import { put } from '../kit.js';
import { burst, flame, ring, slash, star } from '../light.js';
import { BOOT, SOLE, SPUR } from '../parts/boots.js';
import { CHARM } from '../parts/charms.js';
import { GLOVE } from '../parts/gloves.js';
import { KEEPSAKE } from '../parts/keepsakes.js';

export const INK = {
  elsewhere: ['shadow', '#c68cff'], behindYou: ['assassin', '#ef9bff'], thinIce: ['rime', '#8feaff'],
  burntGround: ['ruin', '#ff963d'], standIn: ['mage', '#c38cff'], longGlide: ['dodge', '#65ffe7'],
  bothFeet: ['warpath', '#ffbe65'], returnToSender: ['parry', '#ffda75'], coldHandshake: ['rime', '#73eaff'],
  comeCloser: ['dirges', '#ff68b4'], armsLength: ['bulwark', '#76cfff'], notAnotherWord: ['shadow', '#ae8cff'],
  thirdStroke: ['warpath', '#ff734e'], rightDistance: ['dodge', '#83ffd6'], onTheRun: ['parry', '#ffce75'],
  itComesBack: ['mage', '#baa4ff'], finishingTouch: ['ruin', '#ff8648'], spilledCup: ['rime', '#4cdfff'],
  putItDown: ['mercy', '#73ffa0'], drinkFirst: ['bulwark', '#9cdcff'], smallSips: ['hymns', '#ffe192'],
  longArm: ['mercy', '#9bffdc'],
};

const place = (bits, x, y, s = 1, z = 0, turn = 0, yaw = -9) => at(bits, { p: [x, y, z], s, r: [7, yaw, turn] });
const path = (points, color, wide = 0.16) => slash(points.map(([x, y, z = -0.28]) => [x, y, z]), { color, wide, power: 2.1 });
const orbit = (x, y, radius, color, tilt = 0) => put(ring(radius, 0.053, { color, power: 2, gaps: 3 }), { p: [x, y, -0.36], r: [tilt, 0, 12] });
const glint = (x, y, color, r = 0.26) => put(star(r, { color }), { p: [x, y, 0.47], r: [0, 0, 18] });
const emblem = (draw, angle = -36) => (s) => {
  const { color } = s;
  s.look({ keyPower: 2.6, drift: [0, 0, angle / 57.3, 0] });
  s.ground({ at: [0, 0.08], spread: 0.76, glow: 0.84, streak: 0.66, angle, planes: 0.6 });
  s.lamp([0.36, 0.32, 0.94], color, 0.85, 1.7);
  s.add(build(draw(s, color), s));
};
const blade = (of = S.bright, fit = S.gold) => [
  bit(slab([[-0.11, -0.35], [-0.13, 0.43], [0, 0.81], [0.13, 0.43], [0.11, -0.35]], 0.1, 0.05), of),
  bit(box(0.08, 0.4, 0.1), S.redhide, { p: [0, -0.52, 0] }),
  bit(box(0.66, 0.09, 0.16), fit, { p: [0, -0.32, 0] }), bit(ico(0.1), fit, { p: [0, -0.74, 0] }),
];
const shoe = (of, wings = false) => [
  BOOT.greave({ of, trim: S.gold, under: S.bluehide }), SOLE.flat({ of: S.iron }),
  wings && SPUR.wings({ of: S.ivory, n: 4 }),
];
const shield = (of, edge) => {
  const face = [[0, 0.62], [0.55, 0.41], [0.45, -0.22], [0, -0.64], [-0.45, -0.22], [-0.55, 0.41]];
  return [bit(slab(face, 0.13, 0.03), edge), bit(slab(face, 0.1, 0.04), of, { p: [0, 0, 0.09], s: 0.82 })];
};
const trail = (color) => [-1, 0, 1].map((i) => path([[-1.12, i * 0.27 - 0.35], [-0.52, i * 0.24 - 0.08], [0.5, i * 0.22 + 0.11]], color, i ? 0.09 : 0.16));

export default {
  elsewhere: emblem((s, c) => {
    s.add(orbit(-0.24, -0.03, 0.6, c, 20), orbit(0.32, 0.2, 0.46, '#8fffe8', 34), glint(0.37, 0.26, '#ffffff'));
    return place(CHARM.spiral({ of: S.violet }), -0.19, -0.02, 1.13, 0, 34);
  }),
  behindYou: emblem((s, c) => {
    s.add(path([[-0.83, 0.52], [-0.58, -0.51], [0.48, -0.43], [0.82, 0.24]], c, 0.26));
    return [place(CHARM.mask({ of: S.blued }), -0.22, 0.02, 1.14), place(blade(), 0.2, 0.11, 1.02, 0.16, -38)];
  }),
  thinIce: emblem((s, c) => {
    s.add(...trail(c), glint(0.33, 0.45, '#ffffff'));
    return place(CHARM.shards({ of: S.ice, n: 4 }), 0.05, 0.13, 1.52, 0, -27);
  }),
  burntGround: emblem((s, c) => {
    s.add(put(flame(1.15, 1.38, { seed: 18 }), { p: [0, -0.47, 0.07] }), orbit(0, -0.45, 0.74, c, 62));
    return [-2, -1, 0, 1, 2].map((i) => bit(ico(0.2), S.basalt, { p: [i * 0.33, -0.48 + i * i * 0.033, 0], s: [1, 0.72, 0.8] }));
  }),
  standIn: emblem((s, c) => {
    s.add(orbit(0, 0.05, 0.72, c));
    return [place(CHARM.mask({ of: S.violet, eyes: glow(c) }), -0.3, 0.19, 1.27, -0.12, 15), place(CHARM.mask({ of: S.pearl }), 0.24, -0.01, 1.24, 0.14, -14)];
  }),
  longGlide: emblem((s, c) => {
    s.add(...trail(c));
    return place(shoe(S.verdigris, true), -0.02, -0.47, 0.91, 0, -22, 76);
  }),
  bothFeet: emblem((s, c) => {
    s.add(put(burst({ n: 13, color: c, outer: 0.99 }), { p: [0, -0.32, -0.26] }), orbit(0, -0.39, 0.71, c, 62));
    return [-1, 1].map((i) => place(shoe(S.steel), i * 0.26, -0.4, 0.82, 0, -10 * i, 28 * i));
  }),
  returnToSender: emblem((s, c) => {
    s.add(path([[-0.9, -0.37], [0.52, -0.1], [0.47, 0.37], [-0.65, 0.44]], c, 0.28), glint(0.45, 0.12, '#ffffff'));
    return [place(shield(S.redhide, S.gold), 0.24, 0, 1.17, -0.37, 8, -46), place(blade(S.gold, S.copper), -0.14, 0.21, 0.82, 0.22, 67)];
  }),
  coldHandshake: emblem((s, c) => {
    s.add(orbit(0, 0.06, 0.73, c), glint(-0.24, 0.4, '#ffffff'));
    return [place(GLOVE.gauntlet({ of: S.ice, pose: 'grip' }), 0, -0.25, 1.55, 0, -18, 176), place(CHARM.snowflake({ of: S.ivory }), 0, -0.02, 0.74, 0.35)];
  }),
  comeCloser: emblem((s, c) => {
    s.add(path([[-0.84, 0.77], [-0.46, 0.46], [-0.15, 0.03], [0.68, -0.58]], c, 0.2));
    return [place(KEEPSAKE.chainLink(), -0.26, 0.21, 1.1), place(CHARM.anchor({ of: S.rosy, bar: S.gold }), 0.22, -0.1, 1.2, 0.07, 45)];
  }),
  armsLength: emblem((s, c) => {
    s.add(orbit(0, 0, 0.76, c), burst({ color: c, outer: 1.12, n: 12, inner: 0.47 }));
    return place(CHARM.hand({ of: S.bright }), 0, 0.06, 1.48, 0.14, -12);
  }),
  notAnotherWord: emblem((s, c) => {
    s.add(orbit(0, 0.03, 0.73, c));
    return [place(CHARM.mask({ of: S.violet, eyes: glow('#fc9aff') }), 0, 0.12, 1.59), place(CHARM.lock({ of: S.gold }), 0, -0.24, 0.85, 0.31)];
  }),
  thirdStroke: emblem((s, c) => {
    s.add(...[-1, 0, 1].map((i) => path([[-0.83 + i * 0.4, -0.91], [i * 0.36, 0.15], [0.44 + i * 0.37, 0.85]], i ? c : '#ffefa6', i ? 0.22 : 0.33)));
    return place(CHARM.shards({ of: S.ruby, n: 3 }), -0.31, -0.18, 0.81, -0.51, -45);
  }),
  rightDistance: emblem((s, c) => {
    s.add(...trail(c), glint(0.54, 0.18, '#ffffff'));
    return [place(KEEPSAKE.target(), 0.25, 0.13, 1.04, -0.09), place(blade(), -0.12, 0.02, 1.04, 0.22, -65)];
  }),
  onTheRun: emblem((s, c) => {
    s.add(...trail(c));
    return [place(blade(), 0.13, 0.06, 1.11, 0.1, -48), place(CHARM.feather({ of: S.ivory }), -0.32, 0.11, 1.17, 0, 30)];
  }),
  itComesBack: emblem((s, c) => {
    s.add(orbit(0, 0, 0.75, c, 33), glint(0.49, 0.33, '#ffdea5'));
    return [-1, 1].map((i) => place(blade(i > 0 ? S.gold : S.violet), i * 0.19, -i * 0.15, 0.84, 0, i > 0 ? 134 : -46));
  }),
  finishingTouch: emblem((s, c) => {
    s.add(burst({ n: 8, inner: 0.23, outer: 0.95, color: c }), glint(0.07, 0.15, '#fff9a8', 0.53));
    return place(CHARM.star({ of: S.ruby, n: 6 }), 0, 0.08, 1.38, 0.09);
  }),
  spilledCup: emblem((s, c) => {
    s.add(path([[-0.64, -0.17], [-0.22, 0.61], [0.27, 0.27], [0.78, -0.44]], c, 0.31));
    return [place(KEEPSAKE.cup(), -0.27, 0.03, 1.15, 0.04, -56), place(CHARM.drop({ of: S.aqua, cap: S.ice }), 0.47, -0.17, 0.81, 0.21, 24)];
  }),
  putItDown: emblem((s, c) => {
    s.add(orbit(0, -0.39, 0.78, c, 60), glint(0.28, 0.42, '#ccffbc'));
    return [place(KEEPSAKE.cup({ of: S.verdigris }), 0, 0.01, 1.35), place(CHARM.heart({ of: S.emerald }), 0, 0.18, 0.6, 0.46)];
  }),
  drinkFirst: emblem((s, c) => {
    s.add(orbit(0, 0.06, 0.77, c), glint(-0.36, 0.51, '#ffffff'));
    return [place(shield(S.blued, S.silver), 0, 0.06, 1.3), place(CHARM.vial({ of: S.ruby }), 0, 0.08, 0.95, 0.27, -21)];
  }),
  smallSips: emblem((s, c) => {
    s.add(orbit(0, 0, 0.72, c, 38));
    return [-1, 0, 1].map((i) => place(CHARM.drop({ of: i ? S.amber : S.ruby, cap: S.gold }), i * 0.49, i ? 0.18 : -0.11, i ? 0.81 : 1.12, i ? -0.06 : 0.18, -i * 18));
  }),
  longArm: emblem((s, c) => {
    s.add(path([[-0.9, -0.75], [0, 0.04], [0.92, 0.73]], c, 0.12), glint(0, 0.07, '#ffe587', 0.22));
    return [place(CHARM.hand({ of: S.gold }), -0.33, -0.2, 0.97, 0.04, -21), place(CHARM.hand({ of: S.ivory }), 0.33, 0.31, 0.97, 0, 160)];
  }),
};
