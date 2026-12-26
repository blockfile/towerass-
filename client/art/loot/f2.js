/** The Drowned Cistern: what the garrison took along when the water came. */
import { at, beads, bit, both, fine, lampAt, rough, warp } from '../../src/three/forge/bits.js';
import { look } from '../../src/three/forge/frame.js';
import { circle, cone, cyl, ico, lathe, path, sheet, slab, taper, torusOf, tube } from '../../src/three/forge/shapes.js';
import { S, dyed, stuff } from '../../src/three/forge/stuff.js';
import { SKIRT, TORSO } from '../parts/armor.js';
import { hoop } from '../parts/rings.js';

export default {
  // It fed forty men. Upside down it fits one: three feet in the air, the handle under the chin, the last of the soup on the brow.
  'en2.helmet': () => {
    const POT = dyed(S.iron, '#2c2c44', '#a4aecb');
    const SOUP = stuff('jewel', '#b04a14', '#ffb04a', { o: { innerPower: 0.4, rough: 0.3 } });
    return [
      bit(lathe([[0.7, -0.2], [0.8, -0.24], [0.82, -0.16], [0.7, -0.1], [0.78, 0.16], [0.78, 0.38], [0.64, 0.62], [0.36, 0.76], [0, 0.8]], 30), POT, { vary: 0.12 }),
      ...[30, 150, 270].map((r) => at(bit(tube([[0.42, 0.62, 0], [0.56, 0.86, 0], [0.5, 1.12, 0]], (t) => 0.1 - 0.03 * t, { steps: 7, sides: 8 }), POT), { r: [0, r, 0] })),
      both(() => [bit(torusOf(0.13, 0.05, 12), S.steel, { p: [0.84, 0.02, 0] })]),
      bit(tube(path(15, (t) => { const a = Math.PI * t; return [Math.cos(a) * 0.84, -0.04 - Math.sin(a) * 0.86, 0.1 * Math.sin(a)]; }), 0.04, { steps: 30, sides: 7 }), S.steel),
      bit(cyl(0.075, 0.075, 0.34, 9).rotateZ(Math.PI / 2), S.oak, { p: [0, -0.9, 0.1] }),
      bit(ico(0.58, 2), S.ink, { p: [0, -0.16, 0], s: [1, 0.9, 1] }),
      // Soup runs over the rim.
      bit(sheet((u, v) => {
        const a = -0.85 + u * 1.6;
        const drop = [0.16, 0.5, 0.2, 0.7, 0.28, 0.44, 0.1][Math.min(6, Math.floor(u * 7))] * Math.sin(Math.PI * ((u * 7) % 1 || 0.02)) ** 0.7;
        const y = 0.68 - v * (0.5 + drop * v);
        const r = (y > 0.62 ? 0.64 + (0.68 - y) : y > 0.38 ? 0.8 - (y - 0.38) * 0.6 : y > -0.06 ? 0.81 : 0.86) + 0.035 * v;
        return [Math.sin(a) * r, y, Math.cos(a) * r];
      }, 49, 16), SOUP, { vary: 0.05 }),
      ...[[-0.5, -0.05], [-0.05, -0.28]].map(([a, y]) => bit(ico(0.07, 1), SOUP, { p: [Math.sin(a) * 0.88, y, Math.cos(a) * 0.88], s: [1, 1.3, 1] })),
      look({ turn: [12, 24, -5] }),
    ];
  },

  // A straw mattress, folded over the head and buckled at the side. The blanket is still rolled on top.
  'en2.armor': () => {
    const TICK = dyed(S.linen, '#a48c78', '#f4e4c8');
    const pad = (y0, y1, out) => Array.from({ length: 7 }, (_, i) => { const x = (i - 3) * 0.17; return bit(tube([[x * 1.02, y0, 0.24 - Math.abs(x) * 0.22], [x * 1.12, (y0 + y1) / 2, 0.36 + out - Math.abs(x) * 0.3], [x * 1.06, y1, 0.26 - Math.abs(x) * 0.22]], 0.112, { steps: 8, sides: 8 }), i % 2 ? dyed(S.blue, '#28305c', '#7486c0') : TICK, { vary: 0.12 }); });
    const spiral = path(30, (t) => { const a = t * Math.PI * 5; return [Math.sin(a) * 0.24 * (1 - t * 0.86), Math.cos(a) * 0.24 * (1 - t * 0.86), 0]; });
    return [
      TORSO.jerkin({ of: S.hide }),
      pad(0.42, -0.24, 0.1), pad(-0.2, -0.86, 0.12),
      // The roll across the shoulders, its ends show how it was wound.
      bit(cyl(0.27, 0.27, 1.5, 14).rotateZ(Math.PI / 2), dyed(S.wool, '#5a2430', '#c0584c'), { p: [0, 0.62, 0.06], vary: 0.12 }),
      both(() => [bit(cyl(0.255, 0.255, 0.03, 14).rotateZ(Math.PI / 2), S.hide, { p: [0.75, 0.62, 0.06] }), at(bit(tube(spiral, 0.032, { steps: 48, sides: 6 }), dyed(S.wool, '#9a4a48', '#f0a088')), { p: [0.78, 0.62, 0.06], r: [0, 90, 0] })]),
      both(() => [bit(torusOf(0.285, 0.05, 18).rotateY(Math.PI / 2), S.leather, { p: [0.4, 0.62, 0.06] }), bit(slab([[-0.06, 0.3], [0.06, 0.3], [0.06, -0.62], [-0.06, -0.62]], 0.05, 0.015), S.leather, { p: [0.4, 0.2, 0.42], r: [-4, 8, 0] })]),
      both(() => bit(slab(circleOf(0.1), 0.06, 0.02, [circleOf(0.055).reverse()]), S.brass, { p: [0.4, 0.06, 0.46] })),
      SKIRT.belt({ of: S.leather, buckle: S.brass, y: -0.22 }).map((b) => warp(b, (v) => { v.z *= 1.26; v.x *= 1.1; })),
      // Straw gets out where the seam gave way.
      fine(() => Array.from({ length: 12 }, (_, i) => bit(cone(0.02, 0.3, 4), S.honey, { p: [-0.34 + (i % 6) * 0.05, -0.9 - (i % 3) * 0.05, 0.3], r: [170, 0, (i - 6) * 7] }))),
      look({ turn: [6, -20, 3] }),
    ];
  },

  // Whoever wears it could have emptied the whole cistern at any time.
  'f2.necklace': () => {
    const RUBBER = stuff('leather', '#6a1c1c', '#d86048');
    const balls = [[0, 0.02, 0.05], [0.42, 0.28, 0], [0.66, 0.66, -0.05], [0.4, 0.98, 0], [-0.06, 0.9, 0.05], [-0.42, 0.72, 0.06], [-0.6, 1.02, 0]];
    return [
      beads(balls, 25, () => bit(ico(0.062, 1), S.silver)),
      bit(torusOf(0.13, 0.045, 14), S.steel, { p: [0, -0.12, 0.05], r: [0, 24, 0] }),
      at([
        bit(lathe([[0, 0.12], [0.16, 0.12], [0.2, 0.05], [0.56, 0.02], [0.62, -0.04], [0.6, -0.14], [0.48, -0.17], [0.38, -0.56], [0.3, -0.6], [0, -0.6]], 26), RUBBER),
        bit(lathe([[0.13, 0.02], [0.17, 0.08], [0.12, 0.17], [0, 0.18]], 12), S.brass, { p: [0, 0.05, 0] }),
        ...[-0.26, -0.38].map((y, i) => bit(torusOf(0.455 - i * 0.035, 0.025, 24).rotateX(Math.PI / 2), RUBBER, { p: [0, y, 0] })),
      ], { p: [0, -0.32, 0], r: [16, 0, -10] }),
      // What it kept in still drips.
      bit(lathe([[0, -0.13], [0.09, -0.06], [0.06, 0.05], [0, 0.16]], 9), S.aqua, { p: [-0.1, -1.14, 0.1] }),
      look({ turn: [10, -12, 0] }),
    ];
  },

  // Filled in, stamped, folded and carried for years. Only the line for the name of the officer is empty.
  'en2.artifact': () => {
    const page = (u, v) => [(u - 0.5) * 1.14 + 0.05 * Math.sin(v * 5), 0.76 - v * 1.5, 0.12 * Math.sin(v * Math.PI * 3) * (0.4 + v * 0.6) + 0.5 * Math.max(0, v - 0.86) ** 1.2 * 3 + 0.35 * Math.max(0, 0.1 - v)];
    const on = (x, y, out = 0.02) => { const v = (0.76 - y) / 1.5; const p = page(x / 1.14 + 0.5, v); return [p[0], p[1], p[2] + out]; };
    const line = (y, a, b, of, r = 0.02) => bit(tube([on(a, y), on((a + b) / 2, y + 0.012), on(b, y)], r, { steps: 6, sides: 5 }), of);
    return [
      bit(sheet(page, 14, 30), S.paper, { vary: 0.05 }),
      line(0.52, -0.34, 0.34, S.ink, 0.045),
      [[0.32, 0.4], [0.2, 0.3], [0.08, 0.42]].map(([y, b]) => line(y, -0.42, b, dyed(S.ink, '#4a3a5c', '#6a5a78'))),
      // The empty line, and the pen that is waiting for it.
      line(-0.36, -0.42, 0.1, S.red, 0.026),
      at([bit(tube([[0, 0, 0], [0, 0.5, 0], [0.05, 1.05, 0]], (t) => 0.03 + 0.012 * t, { steps: 7 }), S.ivory), bit(cone(0.036, 0.2, 6), S.brass, { p: [0, -0.08, 0], r: [180, 0, 0] }), both(() => bit(slab([[0.01, 0.3], [0.15, 0.46], [0.2, 0.9], [0.1, 1.24], [0.03, 1.1]], 0.035, 0.012), dyed(S.fur, '#3a4a8c', '#a8bcf4'), { vary: 0.16 }))], { p: [0.12, -0.2, 0.26], r: [20, 0, -44] }),
      // Seal and ribbon.
      at([
        bit(slab([[-0.06, 0], [0.12, 0], [0.24, -0.44], [0.12, -0.36], [0.03, -0.48]], 0.03, 0.01), S.red), bit(slab([[-0.12, 0], [0.06, 0], [-0.03, -0.46], [-0.12, -0.34], [-0.24, -0.42]], 0.03, 0.01), S.red, { p: [0, 0, 0.02] }),
        rough(bit(slab(circle(0.22, 14), 0.1, 0.04), dyed(S.wax, '#7a0c20', '#e8404a', { o: {} })), 0.012), bit(torusOf(0.13, 0.025, 14), dyed(S.wax, '#7a0c20', '#f06a68', { o: {} }), { p: [0, 0, 0.06] }),
      ], { p: on(-0.3, -0.5, 0.1), r: [0, 0, 8] }),
      look({ turn: [4, -16, -7] }),
    ];
  },

  // It drank the garrison and kept them all, except for one who wore this. The ring came up again, and brought some of it along.
  'b.cisternHeart': () => {
    const SLIME = stuff('jewel', '#0c6a68', '#6ff0cc', { o: { inner: '#8affd8', innerPower: 0.45, rough: 0.2 } });
    const EATEN = dyed(S.gold, '#8a5a1c', '#ffdc80');
    const drip = (a, h, r, z = 0.1) => bit(lathe([[0, -h], [r * 0.8, -h + r * 0.5], [r, -h + r * 1.3], [r * 0.42, -h * 0.4], [r * 0.9, 0.04], [0, 0.1]], 9), SLIME, { p: [Math.sin(a) * 0.62, Math.cos(a) * 0.62, z] });
    return [
      rough(hoop((t) => 0.12 - 0.045 * Math.max(0, Math.sin(t * 31) * Math.sin(t * 12)), EATEN, { squash: 1.7, steps: 80 }), 0.012, 4),
      // What it sent along: slime over the top of the ring, and the head of a sentry that looks out of it, his iron hat still on
      rough(bit(ico(0.5, 2), SLIME, { p: [0, 0.6, 0.04], s: [1.24, 0.6, 0.86], ao: 0 }), 0.025, 2),
      at([
        bit(ico(0.38, 2), S.ivory, { p: [0, 0.04, 0.02] }), bit(taper(0.44, 0.36, 0.3, 0.42, 0.32), S.ivory, { p: [0, -0.26, 0.07] }),
        both(() => bit(ico(0.12, 1), S.ink, { p: [0.15, -0.07, 0.31] })), bit(cone(0.055, 0.1, 3), S.ink, { p: [0, -0.22, 0.36] }), lampAt([-0.2, -0.1, 0.9], '#fff0d0', 1.6, 1.2),
        at(bit(lathe([[0.58, 0.14], [0.57, 0.21], [0.41, 0.27], [0.38, 0.42], [0.2, 0.58], [0, 0.62]], 18), S.iron, { low: '#4c4a6c', tip: '#dce4f8' }), { p: [0, 0.03, -0.04], r: [-16, 0, 0] }),
      ], { p: [0, 1.06, 0.18], r: [-4, 16, 9], s: 1.06 }),
      // It runs down over the band, and lets go at the bottom.
      hoop((t) => 0.03 + 0.15 * Math.sin((Math.PI * (t - 0.7)) / 0.62) ** 0.6, SLIME, { from: 0.72, to: 1.3, squash: 1.4, z: () => 0.03 }),
      drip(1.25, 0.62, 0.13), drip(-1.2, 0.86, 0.14), drip(-0.5, 0.5, 0.12, 0.3), drip(0.45, 0.36, 0.1, 0.34),
      look({ turn: [6, -24, 5] }),
    ];
  },
};
const circleOf = (r) => circle(r, 14);
