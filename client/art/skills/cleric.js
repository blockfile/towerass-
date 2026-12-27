/** Cleric: Mercy heals in green, Dawn blesses in gold. */
import * as THREE from 'three';
import { bark, blade, bone, cloth, cyl, glass, glint, gold, group, hand, ico, jewel, lathe, leather, loft, mirrored, moss, part, paving, put, rough, sheet, skin, slab, solid, steel, stone, strap, taper, torus, tube, wood, wrap } from '../kit.js';
import { band, burst, flame, halo, lit, ring, star } from '../light.js';
import { trail } from './assassin.js';

const GOLD = { tip: '#ffe08c' };
/** Feather from its quill at the origin to its tip. */
const feather = (l, w) => slab([[-w * 0.2, 0], [w * 0.2, 0], [w * 0.5, l * 0.3], [w * 0.5, l * 0.64], [w * 0.3, l * 0.86], [0, l], [-w * 0.3, l * 0.84], [-w * 0.48, l * 0.6], [-w * 0.42, l * 0.25]], 0.05, 0.02);

export default {
  // Wellspring. A healing cross of light suspended over concentric ripples.
  coldSpring: (s) => {
    s.look({ keyPower: 2 });
    s.ground({ at: [0, .08], glow: .75, spread: .86, streak: .25 });
    s.add(put(group(
      solid(part(lathe([[0, -.18], [.62, -.16], [.8, -.04], [.78, 0], [0, .01]], 24), '#0c6e8a', { tip: '#13a2a1' }), jewel({ inner: '#008687', innerPower: .23 })),
      solid(part(torus(.8, .055, 24).rotateX(Math.PI / 2), '#99592a', GOLD), gold()),
      ...[.32, .57, .95].map((r, i) => put(ring(r, .036, { color: '#63ffeb', power: 1.6, gaps: .18, seed: i }), { p: [0, .08, 0], r: [-90, 0, 0] })),
    ), { p: [0, -.32, 0], r: [24, 0, 0] }));
    const cross = [[-.13, -.52], [.13, -.52], [.13, -.12], [.42, -.12], [.42, .12], [.13, .12], [.13, .47], [-.13, .47], [-.13, .12], [-.42, .12], [-.42, -.12], [-.13, -.12]];
    s.add(put(solid(part(slab(cross, .16, .04), '#1ec5aa', { tip: '#d5fff4' }), jewel({ inner: '#51ffcf', innerPower: .7 })), { p: [0, .29, .22], r: [0, -14, 0] }));
    s.add(put(star(.26, { color: '#fff9ce', power: 2, thin: .22 }), { p: [-.1, .41, .5] }));
    s.lamp([0, .2, .65], '#83ffdf', 1.2, 1.8);
  },
  // Silver fountain. Arcing jets lift a bright bead above the bowl.
  fountain: (s) => {
    s.look({ keyPower: 2.1 });
    s.ground({ at: [0, .25], glow: .85, spread: .72, streak: .35 });
    s.add(put(group(
      solid(part(lathe([[.23, -.38], [.25, -.33], [.12, -.28], [.15, -.13], [.45, -.08], [.61, .12], [.63, .2], [.53, .2], [.34, .04], [0, -.01]], 14), '#335382', { tip: '#e6fff4' }), steel()),
      solid(part(torus(.62, .044, 20).rotateX(Math.PI / 2), '#cb9038', { p: [0, .18, 0], ...GOLD }), gold()),
    ), { p: [0, -.55, 0], r: [12, 0, 0] }));
    const jet = (side, h, d) => tube([[0, -.42, 0], [side * .14, h * .65, .05], [side * d * .65, h, .1], [side * d, h * .32, .18]], t => .08 - .06 * t, { steps: 16 });
    for (const side of [-1, 1]) for (const [h, d] of [[.57, .48], [.2, .78]]) {
      s.add(lit(jet(side, h, d), h > .3 ? '#9cfaff' : '#2ccada', 1.25));
      s.add(put(lit(ico(.056, 1), '#b3fff4', 1.35), { p: [d * side, h * .32 - .115, .18], s: [1, 1.35, 1] }));
    }
    s.add(put(star(.33, { color: '#fff5b2', power: 2, thin: .32 }), { p: [0, .57, .3] }));
    s.lamp([0, 0, .46], '#85fffe', 1.4, 1.2);
  },
  mend: (s) => {
    s.look({ drift: [0, 0.26, 0, 2], keyPower: 1.7 });
    s.ground({ at: [0, 0.26], glow: 1.15, spread: 0.62, planes: 0.3 });
    // Two hands held together like a bowl, as one sees one's own.
    const right = [
      [hand('#b8644c', { curl: [0.36, 0.32, 0.28, 0.2], thumb: 0.9, spread: 0.16, cuff: 0.12, fat: 1.16 }), skin()],
      [[part(strap(0.17, 0.15, 0.6, { flare: 0.82, lip: 0.05 }), '#5f6f58', { p: [0, -0.7, 0], tip: '#b7bf98' })], cloth()],
      [[part(strap(0.155, 0.135, 0.13, { lip: 0.035 }), '#a06a1c', { p: [0, -0.16, 0], tip: '#f2c45c' })], gold()],
    ];
    const pose = (side) => put(group(right.map(([parts, m]) => solid(side > 0 ? parts : mirrored(parts), m))), { p: [side * 0.38, -0.9, 0.1], r: [-26, side * -30, side * 13], s: 1.12 });
    s.add(pose(1), pose(-1));
    s.lamp([0, 0.02, 0.5], '#8dffb4', 5.5, 1.7);
    s.add(put(halo(0.78, { color: '#4fe08a', power: 0.8 }), { p: [0, 0.35, 0.2] }), put(star(0.58, { color: '#a8ffbc', power: 2.1, thin: 0.27 }), { p: [0, 0.37, 0.5] }));
  },
  smite: (s) => {
    s.look({ drift: [-0.8, 0.8, 0, 2], keyPower: 3.8 });
    s.ground({ at: [0.62, 0.5], glow: 1.1, spread: 0.62, streak: 0.4, angle: -60, planes: 0.6 });
    // It has come down from the upper right, and the light it drew is still in the air.
    const hold = [-0.6, 0.62];
    s.add(trail(hold, 1.46, 44, -34, (t) => 0.03 + 0.42 * t ** 0.8, { color: '#ffd078', dark: '#a8541c', power: 1.7, tear: 0.45, seed: 9 }));
    const vane = [[0.07, -0.42], [0.22, -0.38], [0.36, -0.2], [0.64, 0.0], [0.4, 0.2], [0.26, 0.38], [0.07, 0.42]];
    const flanges = Array.from({ length: 6 }, (_, i) => {
      const a = (i * Math.PI) / 3 + 0.62;
      return { gilt: part(slab(vane, 0.1, 0.03), '#a8701c', { r: [0, a, 0], ...GOLD }), pale: part(slab(vane.map(([x, y]) => [x * 0.9, y * 0.88]), 0.17, 0.045), '#7f7aa8', { r: [0, a, 0], tip: '#ffffff', vary: 0.06 }) };
    });
    s.add(put(group(
      put(group(
        solid([...flanges.map((f) => f.pale), part(lathe([[0.1, -0.5], [0.17, -0.42], [0.17, 0.4], [0.12, 0.5], [0, 0.66]], 8), '#5a5480', { tip: '#d4d0ec' })], steel({ metal: 0.5 })),
        solid([...flanges.map((f) => f.gilt), part(lathe([[0.09, -0.62], [0.16, -0.6], [0.17, -0.5], [0.09, -0.46]], 8), '#b87a1e', GOLD)], gold()),
      ), { p: [0, 1.32, 0] }),
      solid(part(cyl(0.075, 0.075, 1.0, 8), '#4a1c24', { p: [0, 0.3, 0], tip: '#8c3a34' }), leather()),
      solid([part(lathe([[0.05, -0.36], [0.13, -0.3], [0.14, -0.2], [0.07, -0.13]], 8), '#b87a1e', GOLD), part(cyl(0.1, 0.1, 0.09, 8), '#c98f2c', { p: [0, 0.3, 0], ...GOLD })], gold()),
    ), { p: [...hold, 0.15], r: [0, 0, -135], s: 0.84 }));
    s.add(put(burst({ n: 11, inner: 0.12, outer: 0.5, color: '#ffe0a0', power: 2.3, seed: 12 }), { p: [0.58, -0.6, 0.6] }));
    s.lamp([0.5, -0.5, 0.8], '#ffdc9a', 2, 1);
  },
  renewal: (s) => {
    s.look({ drift: [0, 0.1, 0, 1], keyPower: 3 });
    s.ground({ at: [0, 0.26], glow: 1.2, spread: 0.68, planes: 0.35 });
    const trunk = (r, y) => Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; const k = r * (1 + 0.07 * Math.sin(a * 5 + 1) + 0.05 * Math.sin(a * 3)); return [Math.cos(a) * k, y, Math.sin(a) * k]; });
    const root = (deg, l) => { const a = deg / 57.3; const at = (r, y) => [Math.sin(a) * r, y, Math.cos(a) * r]; return part(tube([at(0.3, -0.2), at(0.46, -0.44), at(0.46 + l, -0.56)], (t) => 0.13 * (1 - t * 0.7), { steps: 6 }), '#3a221e', { tip: '#8a5f3e', ao: 0 }); };
    const leaf = (side, l, w, bend) => part(sheet((u, v) => { const k = (u - 0.5) * 2; const wide = w * Math.sin(Math.PI * Math.min(1, v * 0.94 + 0.03)) ** 0.8 * (1 - v * 0.25); return [side * (Math.sin(v * bend) / bend) * l + side * k * wide * 0.5 * Math.sin(v * bend), (1 - Math.cos(v * bend)) / bend * l * -0.4 + v * l * 0.62 - k * wide * 0.72 * Math.cos(v * bend * 0.6), 0.1 - Math.abs(k) * -0.12 * (1 - v) - v * 0.12]; }, 4, 9), '#1f7a2c', { tip: '#c4f070', vary: 0.12, ao: 0 });
    s.add(put(group(
      solid([part(loft([trunk(0.56, -0.62), trunk(0.45, -0.4), trunk(0.4, -0.1), trunk(0.41, 0)]), '#3a221e', { tip: '#8f6440', vary: 0.14 }), root(50, 0.34), root(-48, 0.36), root(4, 0.24)], bark()),
      solid([part(loft([trunk(0.37, -0.02), trunk(0.35, 0.025)]), '#b88a54', { tip: '#ecca8c' }), part(torus(0.24, 0.018, 14).rotateX(Math.PI / 2), '#7a5030', { p: [0, 0.028, 0] }), part(torus(0.13, 0.016, 12).rotateX(Math.PI / 2), '#7a5030', { p: [0.01, 0.028, 0] })], wood()),
    ), { p: [0, -0.36, 0], r: [24, 14, 0], s: 1.02 }));
    s.add(put(group(
      solid(part(tube([[0, -0.04, 0], [0.03, 0.2, 0.03], [-0.02, 0.42, 0.02], [0.02, 0.62, 0]], (t) => 0.055 * (1 - t * 0.45), { steps: 8 }), '#3f8a2c', { tip: '#b8ec6a', ao: 0 }), moss({ grain: [5, 5, 5], bump: 0.4 })),
      put(solid(leaf(1, 0.86, 0.42, 1.1), moss({ grain: [6, 6, 6], bump: 0.4, innerPower: 0.3 })), { p: [0.01, 0.34, 0] }),
      put(solid(leaf(-1, 0.8, 0.4, 1.0), moss({ grain: [6, 6, 6], bump: 0.4, innerPower: 0.3 })), { p: [0, 0.38, 0] }),
      put(solid(leaf(1, 0.36, 0.2, 0.5), moss({ grain: [6, 6, 6], bump: 0.4, innerPower: 0.4 })), { p: [0.0, 0.58, 0.02], r: [0, 0, 34] }),
    ), { p: [0, -0.32, 0.12], s: 1 }));
    s.add(put(halo(0.7, { color: '#b4f07a', power: 0.5 }), { p: [0, 0.2, -0.3] }));
    s.lamp([0, 0.15, 0.6], '#c8ff8a', 2.2, 1.3);
  },
  gentleHands: (s) => {
    s.look({ drift: [0, 0, 0.1, 0], keyPower: 3 });
    s.ground({ at: [0.05, 0.15], glow: 1.2, spread: 0.66, planes: 0.3 });
    // The palm lies open, seen a little from above.
    s.add(put(group(
      solid(hand('#a8664a', { curl: [0.12, 0.16, 0.22, 0.3], thumb: 0.75, spread: 0.3, cuff: 0.14, fat: 1.12 }), skin()),
      solid(part(strap(0.17, 0.15, 0.66, { flare: 0.82, lip: 0.05 }), '#4f6a58', { p: [0, -0.78, 0], tip: '#c4d0a4' }), cloth()),
      solid(part(strap(0.155, 0.135, 0.13, { lip: 0.035 }), '#a06a1c', { p: [0, -0.18, 0], tip: '#f2c45c' }), gold()),
    ), { p: [-0.5, -0.32, 0], r: [-52, 0, -82], s: 1.24 }));
    // A long feather, bent like a sail; its down is loose near the quill and one barb has parted.
    const bend = (y) => 0.16 * y * y - 0.04;
    const vane = (side) => part(sheet((u, v) => {
      const wide = (side > 0 ? 0.17 : 0.13) * Math.sin(Math.PI * (0.06 + 0.9 * v)) ** 0.55 * (1 - 0.45 * Math.exp(-(((v - 0.62) / 0.025) ** 2)) * (side > 0 ? 1 : 0));
      const y = v * 1.16 + u * 0.07;
      return [bend(y) + side * u * wide, y, 0.07 * u * u];
    }, 3, 26), side > 0 ? '#6fb494' : '#c4ecc8', { tip: side > 0 ? '#d8f4d8' : '#ffffff', vary: 0.05, ao: 0 });
    s.add(put(group(
      solid([vane(1), vane(-1)], cloth({ inner: '#d8ffd8', innerPower: 0.25, grain: [3, 14, 3] })),
      solid(part(tube([-0.26, 0, 0.4, 0.8, 1.14].map((y) => [bend(y), y, 0.02]), (t) => 0.024 * (1 - t * 0.7), { steps: 10 }), '#fff0c8', { ao: 0 }), bone()),
    ), { p: [-0.24, -0.1, 0.42], r: [-20, 14, -52], s: 1 }));
    s.add(put(halo(0.6, { color: '#a8f0b0', power: 0.5 }), { p: [0.12, 0.3, 0.1] }));
    s.lamp([0.1, 0.4, 0.6], '#d0ffd0', 1.6, 1.2);
  },
  purify: (s) => {
    s.look({ drift: [0, -0.4, 0, 1], keyPower: 3 });
    s.ground({ at: [0, 0.16], glow: 1.2, spread: 0.68, planes: 0.35 });
    const water = (o) => jewel({ inner: '#6ff4e0', innerPower: 0.5, innerEdge: 1.3, bump: 0.2, sky: 0.7, puff: 0.7, ...o });
    const drop = (k) => lathe([[0, -0.42], [0.16, -0.4], [0.29, -0.32], [0.37, -0.18], [0.39, -0.02], [0.35, 0.16], [0.26, 0.34], [0.16, 0.52], [0.07, 0.7], [0, 0.9]].map(([r, y]) => [r * k, y * k]), 16);
    // Where it falls the water stands up in a crown, and each of its points throws off a drop.
    const n = 7;
    const lip = (a) => (0.5 + 0.5 * Math.cos(a * n)) ** 1.5;
    const crown = sheet((u, v) => { const a = u * Math.PI * 2; const h = 0.13 + 0.4 * lip(a); const k = 0.5 + v ** 2 * (0.1 + 0.14 * lip(a)); return [Math.sin(a) * k, v * h, Math.cos(a) * k]; }, n * 12, 5);
    const beads = Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return part(ico(0.055 + (i % 3) * 0.015, 1), '#1f9ca8', { p: [Math.sin(a) * 0.82, 0.62 + (i % 2) * 0.1, Math.cos(a) * 0.82], s: [1, 1.3, 1], tip: '#b4fff0', ao: 0 }); });
    s.add(put(group(
      solid(part(lathe([[0, 0.0], [0.3, 0.015], [0.52, 0.0]], 20), '#0a6a80', { ao: 0 }), water()),
      solid([part(crown, '#086078', { tip: '#7ff0e0', vary: 0.05, ao: 0 }), ...beads], water()),
      put(ring(0.74, 0.045, { color: '#6fe4d8', power: 1, gaps: 0.35, seed: 3 }), { r: [-90, 0, 0] }),
    ), { p: [0, -0.62, 0], r: [22, 0, 0], s: 0.86 }));
    s.add(put(group(
      solid(part(drop(0.94), '#045068', { tip: '#2fd8c8', vary: 0.06, ao: 0 }), water({ innerPower: 0.3 })),
      solid(part(drop(1), '#c8fff4', { vary: 0.03, ao: 0 }), glass({ inner: '#b8fff0', innerPower: 0.22 })),
      put(glint(0.09, 0.24, '#eafffb', 1.3), { p: [-0.16, 0.16, 0.36], r: [0, -20, -20] }),
    ), { p: [0, 0.13, 0.1], r: [6, 0, 0], s: 0.96 }));
    s.add(put(halo(0.42, { color: '#a8fff0', power: 0.55 }), { p: [0.05, -0.04, 0.55] }));
    s.lamp([0, -0.2, 0.7], '#9ffff0', 1.6, 1.2);
  },
  sanctuary: (s) => {
    s.look({ drift: [0, -0.4, 0, 2], keyPower: 3 });
    s.ground({ at: [0, -0.05], glow: 1.15, spread: 0.7, planes: 0.35 });
    // The bell of clear light is what one sees; the tree under it is what it is for.
    const bell = [[0.86, 0], [0.85, 0.32], [0.76, 0.72], [0.56, 1.08], [0.28, 1.3], [0, 1.36]];
    s.add(put(group(
      put(lit(lathe([[0, 0], [0.84, 0.001]], 24), '#1f9a78', 0.9, 0.05), { p: [0, 0, 0] }),
      put(ring(0.88, 0.075, { color: '#9affdc', power: 1.8 }), { p: [0, 0.01, 0], r: [-90, 0, 0] }),
      solid(part(rough(lathe([[0.56, 0], [0.46, 0.08], [0.24, 0.14], [0, 0.16]], 12), 0.015, 3), '#1f6a3c', { tip: '#8fd06a', ao: 0 }), moss()),
      solid([part(tube([[0, 0.1, 0], [0.03, 0.34, 0], [0, 0.62, 0]], (t) => 0.075 * (1 - t * 0.4), { steps: 5 }), '#4a2a20', { tip: '#b88a5c' }), part(tube([[0.02, 0.36, 0.02], [0.13, 0.48, 0.06], [0.17, 0.6, 0.06]], 0.034, { steps: 4 }), '#4a2a20', { tip: '#b88a5c' })], bark()),
      solid([[0, 0.92, 0, 0.23], [0.19, 0.74, 0.06, 0.19], [-0.2, 0.76, 0.04, 0.2], [-0.02, 0.72, 0.18, 0.17]].map(([x, y, z, r], i) => part(rough(ico(r, 1), 0.03, i + 2), '#2f8a3c', { p: [x, y, z], tip: '#b4ec5a', vary: 0.2, ao: 0.1 })), moss({ grain: [8, 8, 8], bump: 0.7 })),
      solid(part(lathe(bell, 10), '#a8ffe0', { vary: 0.3, ao: 0 }), glass({ inner: '#8fffd8', innerPower: 0.45, clear: 0.07 })),
    ), { p: [-0.14, -0.7, 0], r: [16, 14, 0], s: 0.94 }));
    s.add(put(glint(0.09, 0.34, '#eafff6', 1.3), { p: [-0.52, 0.12, 0.7], r: [0, -30, -22] }));
    s.lamp([0, 0.0, 0.7], '#a8ffd8', 2, 1.2);
    // What was meant for those inside gets no further than this.
    const arrow = (o) => put(group(
      solid(part(cyl(0.045, 0.045, 0.62, 7), '#3a1c30', { p: [0, 0.42, 0], tip: '#9a5a6a' }), wood()),
      solid(part(lathe([[0, -0.02], [0.1, 0.16], [0.045, 0.14]], 4), '#4a3a68', { tip: '#c4b4e0' }), steel()),
      solid([0, 1, 2].map((i) => part(slab([[0.03, 0.44], [0.17, 0.58], [0.17, 0.86], [0.03, 0.74]], 0.05, 0.012), '#5a1438', { r: [0, (i * Math.PI * 2) / 3 + 0.5, 0], tip: '#e05a8a', ao: 0 })), cloth()),
    ), o);
    s.add(arrow({ p: [0.36, 0.4, 0.45], r: [0, 0, -42], s: 0.92 }), arrow({ p: [0.62, 0.02, 0.45], r: [0, 0, -66], s: 0.74 }));
    s.add(put(burst({ n: 9, inner: 0.05, outer: 0.2, color: '#c8ffec', power: 2, seed: 4 }), { p: [0.33, 0.36, 0.55] }), put(burst({ n: 7, inner: 0.04, outer: 0.15, color: '#c8ffec', power: 2, seed: 7 }), { p: [0.58, 0.0, 0.55] }));
  },
  overflowing: (s) => {
    s.look({ drift: [0, 0.2, 1.55, 0], keyPower: 3.6 });
    s.ground({ at: [0, 0.1], glow: 1.2, spread: 0.66, planes: 0.3 });
    // The cup is full of light. What is too much runs over on both sides, and its way down is the outline of a shield.
    const edge = [[0.14, 0.5], [0.34, 0.58], [0.56, 0.6], [0.67, 0.55], [0.7, 0.4], [0.68, 0.08], [0.56, -0.3], [0.32, -0.64], [0, -0.92]];
    const plate = [...edge.map(([x, y]) => [x * 0.96, y]), ...edge.slice(0, -1).map(([x, y]) => [-x * 0.96, y]).reverse()];
    s.add(put(solid(part(slab(plate, 0.1, 0.04), '#2f9a7c', { tip: '#b4ffe0', vary: 0.1, ao: 0 }), glass({ inner: '#7fffd0', innerPower: 0.5, clear: 0.34 })), { p: [0, 0.03, -0.35] }));
    for (const k of [-1, 1]) s.add(band(edge.map(([x, y], i) => [k * x, y + 0.03, i < 3 ? 0.3 - i * 0.1 : 0]), { wide: (t) => 0.115 - 0.05 * Math.min(1, t * 1.8), color: '#7ff0c0', power: 2, soft: 0.5, fade: [0.03, 0.03], seed: k + 3 }));
    s.add(put(group(
      solid([
        part(lathe([[0, -0.92], [0.36, -0.9], [0.34, -0.82], [0.14, -0.72], [0.075, -0.58], [0.15, -0.46], [0.075, -0.34], [0.1, -0.2]], 12), '#a8742c', { tip: '#fff0c0' }),
        part(lathe([[0.1, -0.22], [0.32, -0.14], [0.44, 0.04], [0.48, 0.26], [0.48, 0.44], [0.43, 0.44], [0.4, 0.2]], 12), '#a8742c', { tip: '#fff0c0', vary: 0.1 }),
        part(torus(0.465, 0.04, 18).rotateX(Math.PI / 2), '#d8b060', { p: [0, 0.43, 0], tip: '#fff4d0' }),
      ], gold({ metal: 0.6 })),
      put(lit(lathe([[0, 0.1], [0.2, 0.08], [0.43, 0.0]], 18), '#c8ffec', 2, 0.5), { p: [0, 0.44, 0] }),
    ), { p: [0, 0.06, 0.05], r: [16, 0, 0], s: 0.86 }));
    s.add(put(halo(0.5, { color: '#c8ffe8', power: 0.8 }), { p: [0, 0.5, 0.4] }));
    s.lamp([0, 0.8, 0.4], '#d8fff0', 2.2, 1.1);
    s.lamp([-0.5, 0.3, 1.2], '#ffe8b8', 3, 2);
  },
  callBack: (s) => {
    s.look({ drift: [0, -0.5, 0, 1], keyPower: 2.8 });
    s.ground({ at: [0, 0.1], glow: 1.2, spread: 0.72, rays: 7, planes: 0.35 });
    // The arm of the wing rises and reaches out; feathers hang along it, longest at its end and pointing up there.
    const arm = new THREE.CatmullRomCurve3([[0.13, -0.3, 0], [0.16, 0.06, 0], [0.3, 0.36, -0.03], [0.5, 0.46, -0.08]].map((p) => new THREE.Vector3(...p)));
    const row = (n, l, w, z, [low, high]) => Array.from({ length: n }, (_, i) => {
      const t = i / (n - 1);
      const at = arm.getPointAt(t);
      return part(feather(l * (0.56 + 0.44 * Math.sin(Math.PI * (0.1 + 0.62 * t))), w), low, { p: [at.x, at.y, at.z + z - i * 0.014], r: [0.06, 0.1, -(158 - 110 * t) / 57.3], tip: high, vary: 0.05, ao: 0 });
    });
    const wing = [
      ...row(9, 0.68, 0.19, 0, ['#1f6a5c', '#d8f4d4']), ...row(7, 0.34, 0.17, 0.09, ['#3f8c74', '#f4fff0']),
      part(tube(arm.getPoints(6).map((p) => [p.x, p.y, p.z + 0.13]), (t) => 0.08 * (1 - t * 0.4), { steps: 9 }), '#a8d8b8', { tip: '#ffffff', ao: 0 }),
    ];
    const pose = (parts, side) => put(solid(parts, cloth({ inner: '#c4ffd0', innerPower: 0.14 })), { p: [side * 0.02, -0.04, 0], r: [0, side * -14, 0], s: 0.96 });
    s.add(pose(wing, 1), pose(mirrored(wing), -1));
    // Between them a small flame: the one who was gone.
    const tongue = (k, z, color, power, white) => put(lit(tube([[0, -0.4, 0], [0.03, -0.16, 0], [-0.05, 0.14, 0], [0.04, 0.42, 0], [-0.02, 0.62, 0]], (t) => 0.21 * Math.sin(Math.PI * Math.min(1, t * 0.97 + 0.03) ** 0.62), { steps: 16, sides: 8 }), color, power, white), { p: [0, -0.02 - (1 - k) * 0.2, 0.2 + z], s: k });
    s.add(put(halo(0.6, { color: '#6fffa8', power: 0.9 }), { p: [0, 0, 0.3] }), tongue(1, 0, '#2fe08a', 1.3, 0.1), tongue(0.56, 0.24, '#e0ffe4', 2.2, 0.5));
    s.lamp([0, -0.1, 0.7], '#8fffb8', 2.6, 1.2);
  },
  radiance: (s) => {
    s.look({ drift: [0, 0, 0, 1], keyPower: 3.6 });
    s.ground({ at: [0, 0], glow: 1.2, spread: 0.72, rays: 12, planes: 0.4 });
    s.add(put(burst({ n: 16, inner: 0.4, outer: 1.0, color: '#ffb83a', power: 2.2, seed: 6 }), { p: [0, 0, -0.35] }));
    const straight = (i) => part(blade([[0.36, -0.1, 0.1], [0.5, -0.115, 0.115], [0.94, 0, 0]], 0.12), '#a8661a', { r: [0, 0, (i * Math.PI) / 4], tip: '#ffe9a8', vary: 0.06, ao: 0 });
    const curved = (i) => part(blade([[0.34, -0.09, 0.09], [0.44, -0.05, 0.12], [0.54, -0.09, 0.05], [0.62, -0.05, 0.05], [0.72, 0.02, 0.03]], 0.1), '#b8561a', { r: [0, 0, ((i + 0.5) * Math.PI) / 4], tip: '#ffb85a', vary: 0.06, ao: 0 });
    s.add(put(group(
      solid([
        ...Array.from({ length: 8 }, (_, i) => straight(i)), ...Array.from({ length: 8 }, (_, i) => curved(i)),
        part(lathe([[0.4, -0.06], [0.42, 0.02], [0.38, 0.09], [0.32, 0.07], [0.3, 0.05]], 16).rotateX(Math.PI / 2), '#c98f2c', { ...GOLD }),
        part(lathe([[0.31, 0.03], [0.24, 0.12], [0.12, 0.18], [0, 0.2]], 12).rotateX(Math.PI / 2), '#c87a1c', { tip: '#ffcf5a', vary: 0.12, ao: 0 }),
      ], gold({ puff: 0.3, inner: '#ffb040', innerPower: 0.35 })),
    ), { p: [0, 0, 0], r: [-8, 20, 6], s: 1 }));
    s.lamp([0, 0, 0.9], '#ffe0a0', 3, 1.5);
    s.add(put(lit(lathe([[0.27, 0.1], [0.22, 0.17], [0.11, 0.22], [0, 0.235]], 12).rotateX(Math.PI / 2), '#ffc03a', 1.6, 0.36), { r: [-8, 20, 6] }), put(halo(0.62, { color: '#ffc85a', power: 0.8 }), { p: [0.04, 0.02, 0.4] }));
  },
  blessing: (s) => {
    s.look({ drift: [0, 0.1, 0, 2], keyPower: 3.4 });
    s.ground({ at: [0, 0.15], glow: 1.2, spread: 0.7, planes: 0.3 });
    // A wreath for everyone who fights, and the spear it makes sharper.
    const leaf = (l, w) => blade([[0, -w * 0.15, w * 0.15], [l * 0.2, -w * 0.76, w * 0.76], [l * 0.45, -w, w], [l * 0.75, -w * 0.62, w * 0.62], [l, 0, 0]], 0.12);
    const R = 0.69;
    const side = Array.from({ length: 7 }, (_, i) => {
      const a = (-78 + i * 20) / 57.3;
      const out = i % 2 ? 1 : -1;
      return part(leaf(0.5 - i * 0.015, 0.15), i % 2 ? '#9a5a14' : '#b87a1e', { p: [Math.cos(a) * R, Math.sin(a) * R, i % 2 ? 0.07 : -0.05], r: [0, out * 0.3, a - out * 0.44 + (i > 4 ? 0.14 : 0)], tip: i % 2 ? '#ffd060' : '#fff0b0', vary: 0.08, ao: 0.1 });
    });
    const stem = part(tube(Array.from({ length: 9 }, (_, i) => { const a = (-92 + i * 17) / 57.3; return [Math.cos(a) * R, Math.sin(a) * R, 0]; }), (t) => 0.045 * (1 - t * 0.6), { steps: 14 }), '#8a5418', { tip: '#e0a840', ao: 0 });
    s.add(put(solid([side, stem, mirrored([...side, stem])], gold({ puff: 0.6 })), { p: [0, 0.02, 0], s: 1.04 }));
    const [silver, gilt, c] = [new THREE.Color('#a4a0c8'), new THREE.Color('#ffc83a'), new THREE.Color()];
    const spear = [-0.32, -0.22, -0.1, 0.04, 0.16, 0.28, 0.4, 0.52, 0.64, 0.8].map((y) => { const w = y < -0.1 ? 0.07 + ((y + 0.32) / 0.22) * 0.2 : 0.27 * ((0.8 - y) / 0.9) ** 0.8; return [y, -w, w]; });
    s.add(put(group(
      solid(part(blade(spear, 0.26), (x, y) => c.lerpColors(silver, gilt, THREE.MathUtils.smoothstep(y, -0.05, 0.42)), { vary: 0.04, ao: 0 }), steel({ inner: '#ffe0a0', innerPower: 0.2, puff: 0.15 })),
      solid([part(lathe([[0.075, -0.6], [0.11, -0.56], [0.09, -0.3], [0.05, -0.22]], 8), '#8a5418', GOLD)], gold()),
      solid(part(cyl(0.06, 0.06, 0.8, 8), '#4a2420', { p: [0, -0.92, 0], tip: '#b06a48' }), wood()),
      solid(part(strap(0.075, 0.075, 0.15, { lip: 0.03 }), '#8a1f2c', { p: [0, -0.76, 0], tip: '#e8583a' }), cloth()),
    ), { p: [0, 0.05, 0.2], r: [0, 18, 0] }));
    s.add(put(halo(0.75, { color: '#ffb84a', power: 0.9 }), { p: [0, 0.3, -0.3] }), put(halo(0.4, { color: '#ffe4a0', power: 0.8 }), { p: [0, 0.5, 0.5] }));
    s.lamp([0, 0.5, 0.8], '#ffdc90', 1.6, 1);
  },
  devotion: (s) => {
    s.look({ drift: [0, 0, 0, 2], keyPower: 3.4 });
    s.ground({ at: [0, 0.04], glow: 1.3, spread: 0.66, planes: 0.3 });
    const heart = Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * Math.PI * 2; return [16 * Math.sin(a) ** 3 * 0.042, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a) + 2.5) * 0.042]; });
    const layer = (k, z) => heart.map(([x, y]) => [x * k, y * k, z]);
    s.add(put(group(
      solid(part(loft([layer(0.86, -0.2), layer(1, -0.02), layer(0.97, 0.08), layer(0.78, 0.22), layer(0.46, 0.31), layer(0.12, 0.33)]), '#6a0a24', { tip: '#f04a48', vary: 0.16, ao: 0 }), jewel({ inner: '#ff5a4a', innerPower: 0.35, sky: 0.8, rough: 0.2 })),
      solid([
        part(tube(layer(1.04, 0), 0.07, { closed: true, steps: 40, sides: 6 }), '#a8701c', { ...GOLD, ao: 0 }),
        part(slab([[0, -0.3], [0.17, -0.22], [0.23, -0.04], [0.17, 0.12], [0.1, 0.0], [0.07, 0.2], [-0.06, 0.42], [-0.05, 0.22], [-0.17, 0.08], [-0.22, -0.08], [-0.15, -0.24]], 0.17, 0.05), '#b87a1e', { p: [0, 0.02, 0.37], ...GOLD }),
      ], gold()),
      put(lit(slab([[0, -0.2], [0.08, -0.13], [0.07, 0.0], [-0.01, 0.14], [-0.03, 0.02], [-0.09, -0.08], [-0.06, -0.17]], 0.03, 0.008), '#ffe08a', 1.7, 0.4), { p: [0, 0.0, 0.46] }),
    ), { p: [0.04, 0.02, 0], r: [-4, -18, 0], s: 1.04 }));
    s.lamp([-0.1, 0.1, 0.95], '#ffd078', 1.6, 0.9);
    s.add(put(halo(0.3, { color: '#ffc85a', power: 0.6 }), { p: [-0.1, 0.07, 0.7] }));
  },
  aegis: (s) => {
    s.look({ drift: [0.4, 0.4, 0, 1], keyPower: 3.4 });
    s.ground({ at: [0.2, 0.2], glow: 1.15, spread: 0.72, planes: 0.5 });
    const face = [[-0.5, 0.42], [-0.3, 0.6], [0, 0.68], [0.3, 0.6], [0.5, 0.42], [0.5, 0], [0.36, -0.42], [0, -0.82], [-0.36, -0.42], [-0.5, 0]];
    s.add(put(burst({ n: 13, inner: 0.18, outer: 0.82, color: '#ffd078', power: 1.7, seed: 4 }), { p: [0.34, 0.36, 0.3] }));
    const round = (profile, seg) => lathe(profile, seg).rotateX(Math.PI / 2);
    s.add(put(group(
      solid([
        part(slab(face, 0.18, 0.05), '#a8701c', GOLD),
        part(round([[0.25, 0.1], [0.25, 0.17], [0.19, 0.22], [0.16, 0.18]], 16), '#a8701c', GOLD),
        part(round([[0.17, 0.12], [0.15, 0.25], [0.08, 0.31], [0, 0.33]], 10), '#c98f2c', GOLD),
        ...Array.from({ length: 12 }, (_, i) => part(blade([[0.27, -0.045, 0.045], [i % 2 ? 0.37 : 0.42, 0, 0]], 0.07), '#b87a1e', { p: [0, 0, 0.14], r: [0, 0, (i * Math.PI) / 6], ...GOLD, ao: 0 })),
      ], gold()),
      solid(part(slab(face.map(([x, y]) => [x * 0.8, y * 0.8 - 0.005]), 0.24, 0.035), '#a88a78', { tip: '#fff6e0', vary: 0.06, ao: 0.3 }), steel({ metal: 0.15, rough: 0.5 })),
    ), { p: [-0.3, -0.06, 0], r: [-4, 22, 5], s: 1.12 }));
    // The blow comes from the upper right, and the blade gets the worse of it.
    const dark = (rows, o) => put(group(put(solid([part(blade(rows, 0.15, 0.3), '#3a3470', { tip: '#b4bce8', vary: 0.1, ao: 0 })], steel()), { r: [0, 20, 0] })), o);
    s.add(dark([[0.0, -0.2, -0.06], [0.05, -0.2, 0.05], [0.16, -0.2, 0.2], [1.1, -0.21, 0.21]], { p: [0.46, 0.46, 0.5], r: [0, 0, -46] }));
    s.add(dark([[-0.26, 0.06, 0.18], [-0.14, -0.05, 0.18], [-0.06, -0.18, 0.18], [0.2, -0.15, 0.15], [0.46, 0, 0]], { p: [0.72, -0.24, 0.55], r: [0, 0, -152] }));
    s.lamp([0.36, 0.36, 0.75], '#ffd890', 4, 1.3);
    s.add(put(burst({ n: 7, inner: 0.1, outer: 0.38, color: '#fff0c4', power: 2.3, seed: 9 }), { p: [0.34, 0.36, 0.75] }));
  },
  judgement: (s) => {
    s.look({ drift: [0, 0, 1.57, 0], keyPower: 3 });
    s.ground({ at: [0, 0.1], glow: 1.1, spread: 0.74, streak: 0.7, angle: 90, planes: 0.6 });
    s.add(band([[0, 1.15, -0.5], [0, 0.3, -0.5], [0, -0.7, -0.5]], { wide: (t) => 0.3 + 0.12 * t, color: '#ffc870', power: 0.6, fade: [0.02, 0.12], taper: false, soft: 0.8 }));
    s.add(put(group(
      put(lit(lathe([[0, 0], [0.7, 0.001]], 16), '#ffb84a', 1.6, 0.1), { p: [0, -0.05, 0] }),
      solid(paving([[0.2, 5], [0.48, 7], [0.82, 10]], ['#1c1a48', '#262356', '#15143a'], { gap: 0.05, lift: 0.13, rand: s.rand, tip: '#7470b0' }), stone()),
    ), { p: [0, -0.54, 0], r: [30, 0, 0], s: 0.95 }));
    s.add(put(group(
      solid(part(blade([[-0.62, 0, 0], [-0.3, -0.15, 0.15], [0.5, -0.17, 0.17]], 0.13, 0.4), '#c8843a', { tip: '#ffe6b0', vary: 0.05, ao: 0 }), steel({ metal: 0.5, inner: '#ffd890', innerPower: 0.4 })),
      lit(slab([[-0.035, 0.46], [0.035, 0.46], [0.03, -0.24], [0, -0.4], [-0.03, -0.24]], 0.15, 0.02), '#fff0c4', 2, 0.4),
      solid([
        part(slab([[-0.5, 0.72], [-0.46, 0.56], [-0.16, 0.44], [0, 0.34], [0.16, 0.44], [0.46, 0.56], [0.5, 0.72], [0.2, 0.6], [0, 0.62], [-0.2, 0.6]], 0.2, 0.05), '#a8701c', GOLD),
        part(lathe([[0.05, 0.88], [0.11, 0.91], [0.12, 0.98], [0, 1.06]], 8), '#b87a1e', GOLD),
      ], gold()),
      solid([part(cyl(0.06, 0.06, 0.32, 8), '#7a1f28', { p: [0, 0.74, 0] }), ...wrap(0.062, 0.62, 0.88, 4, '#b8483a', 0.026)], leather()),
    ), { p: [0, -0.02, 0.15], r: [0, 18, 0], s: 0.86 }));
    s.add(put(burst({ n: 11, inner: 0.12, outer: 0.5, color: '#ffd078', power: 2, seed: 3 }), { p: [0, -0.5, 0.4] }));
    s.lamp([0, -0.42, 0.35], '#ffd078', 1.8, 0.75);
  },
  lastingLight: (s) => {
    s.look({ drift: [0, 0.02, 0, 2], keyPower: 3.2 });
    s.ground({ at: [0, 0.0], glow: 1.5, spread: 0.7, planes: 0.3 });
    const six = (make) => Array.from({ length: 6 }, (_, i) => { const a = (i * Math.PI) / 3 + 0.3; return make(Math.sin(a), Math.cos(a), a); });
    s.add(put(group(
      solid([
        part(lathe([[0, -0.72], [0.44, -0.7], [0.48, -0.6], [0.4, -0.53], [0.36, -0.46], [0, -0.46]], 6).rotateY(0.3), '#8a5418', GOLD),
        part(lathe([[0.36, 0.26], [0.5, 0.28], [0.48, 0.36], [0.3, 0.5], [0.15, 0.62], [0.12, 0.7], [0, 0.72]], 6).rotateY(0.3), '#8a5418', GOLD),
        ...six((x, z, a) => part(taper(0.07, 0.07, 0.76, 0.07, 0.07), '#8a5418', { p: [x * 0.39, -0.1, z * 0.39], r: [0, a, 0], ...GOLD })),
        part(torus(0.15, 0.036, 12), '#b87a1e', { p: [0, 0.86, 0], r: [0, 0.4, 0], ...GOLD }),
      ], gold()),
      solid(part(lathe([[0.34, -0.46], [0.34, 0.26]], 6).rotateY(0.3), '#ffe0a0', { ao: 0 }), glass({ inner: '#ffc060', innerPower: 0.3 })),
      solid(part(cyl(0.11, 0.14, 0.14, 8), '#c8a878', { p: [0, -0.39, 0], tip: '#fff4d8' }), bone()),
    ), { p: [0, -0.06, 0], r: [10, 0, 0], s: 1.02 }));
    s.add(put(flame(0.4, 0.66, { seed: 4, licks: 1, body: 0.5, sway: 0.25, colors: ['#e8641e', '#ff9a2a', '#ffc85a', '#fff0b8'] }), { p: [0, -0.4, 0.05] }), put(halo(0.62, { color: '#ffb84a', power: 0.9 }), { p: [0, -0.1, 0.6] }));
    s.lamp([0, -0.1, 0.05], '#ffb84a', 4, 1.6);
    s.lamp([0, -0.1, 0.9], '#ffb84a', 1.4, 1.2);
  },
  daybreak: (s) => {
    s.look({ drift: [0, -0.2, 0, 1], keyPower: 1.4 });
    s.ground({ at: [0, -0.1], glow: 1.5, spread: 0.85, planes: 0.5 });
    const sun = [0, -0.16];
    // Beams widen as they leave the sun, every other one shorter.
    for (let i = 0; i < 7; i++) {
      const a = (9 + i * 27) / 57.3;
      const [from, to] = [0.4, i % 2 ? 0.98 : 1.28];
      const at = (r) => [sun[0] + Math.cos(a) * r, sun[1] + Math.sin(a) * r, -0.6];
      s.add(band([at(from), at((from + to) / 2), at(to)], { wide: (t) => 0.05 + t * 0.09, color: i % 2 ? '#ff7a3a' : '#ffae4a', power: 1.2, soft: 0.35, fade: [0.02, 0.45], seed: i }));
    }
    s.add(put(lit(lathe([[0, -0.02], [0.5, 0], [0.4, 0.05], [0, 0.09]], 18).rotateX(Math.PI / 2), '#ff961e', 1.6, 0.12), { p: [...sun, -0.5] }), put(lit(lathe([[0, 0.05], [0.35, 0.06], [0.28, 0.09], [0, 0.12]], 18).rotateX(Math.PI / 2), '#ffd86a', 1.8, 0.4), { p: [...sun, -0.5] }), put(halo(1.0, { color: '#ff8a3a', power: 0.9 }), { p: [...sun, -0.62] }));
    const ridge = (points, z, [low, high], seed) => solid(part(rough(slab([[-1.3, -1.3], [1.3, -1.3], ...points], 0.3, 0.07), 0.02, seed), low, { p: [0, 0, z], tip: high, vary: 0.2, ao: 0 }), stone());
    s.add(
      ridge([[1.3, -0.02], [0.92, 0.12], [0.66, -0.1], [0.42, -0.16], [0.16, -0.26], [-0.1, -0.2], [-0.34, -0.26], [-0.58, -0.04], [-0.8, 0.06], [-1.3, -0.14]], -0.2, ['#2a0c2c', '#8a2c4a'], 3),
      ridge([[1.3, -0.52], [0.72, -0.34], [0.4, -0.52], [0.06, -0.62], [-0.3, -0.48], [-0.7, -0.54], [-1.3, -0.28]], 0.2, ['#120820', '#4a2050'], 7),
    );
    s.lamp([0, 0.12, 0.0], '#ff9a4a', 5, 1.4);
  },
};
