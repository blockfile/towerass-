/** Warrior: Bulwark is blue steel, Warpath is red. */
import * as THREE from 'three';
import { blade, bone, bowl, cloth, cut, cyl, gold, group, ico, jewel, lathe, leather, loft, moss, octa, oval, part, paving, put, rough, slab, solid, steel, stone, strap, taper, torus, tube, wood, wrap } from '../kit.js';
import { band, burst, flame, halo, lit, ring, sparks } from '../light.js';
import { smoke, trail } from './assassin.js';

const BRASS = { tip: '#f0cf8c' };
/** A line of light round an outline. */
const frame = (outline, thin, color, power) => lit(loft([1, 1 - thin].map((k) => outline.map(([x, y]) => [x * k, y * k, 0])), false), color, power, 0.1);
const HEATER = [[-0.5, 0.52], [-0.24, 0.6], [0, 0.66], [0.24, 0.6], [0.5, 0.52], [0.53, 0.05], [0.36, -0.42], [0, -0.78], [-0.36, -0.42], [-0.53, 0.05]];

/** The warrior's sword, point up, grip at the origin; `long` measures the blade. */
export function sword(long = 1.3, { half = 0.17, steelTip = '#e4ebfa', steelLow = '#8b9cc8', grip = '#4a2420', trim = '#a8703a' } = {}) {
  return group(
    solid([part(blade([[0.1, -half, half], [long * 0.72, -half * 0.88, half * 0.88], [long + 0.1, 0, 0]], 0.13, 0.36), steelLow, { tip: steelTip, ao: 0.06, vary: 0.04 }), part(slab([[-0.035, 0.1], [0.035, 0.1], [0.02, long * 0.6], [0, long * 0.68], [-0.02, long * 0.6]], 0.128, 0.012), '#3d4570')], steel()),
    solid([
      part(slab([[-0.36, 0.13], [-0.42, 0.02], [-0.34, -0.06], [-0.1, -0.02], [0, -0.09], [0.1, -0.02], [0.34, -0.06], [0.42, 0.02], [0.36, 0.13], [0.13, 0.09], [0, 0.18], [-0.13, 0.09]], 0.19, 0.045), trim, BRASS),
      part(lathe([[0.02, -0.6], [0.09, -0.56], [0.125, -0.48], [0.095, -0.4], [0.05, -0.37]], 8), trim, BRASS),
    ], gold()),
    solid([part(cyl(0.065, 0.06, 0.34, 8), grip, { p: [0, -0.21, 0] }), ...wrap(0.066, -0.37, -0.06, 4, '#8f4a30', 0.03)], leather()),
  );
}

/** An axe, grip at the origin, its head at y = `long`, the edge towards -X. `hot`: the colour of a burning edge. */
function axe(long, { low = '#4a4058', tip = '#c4b8d4', hot, haft = '#5a2c20' } = {}) {
  const back = [[0.13, 0.17], [-0.12, 0.19], [-0.34, 0.33], [-0.5, 0.52]];
  const edge = [[-0.5, 0.52], [-0.64, 0.28], [-0.69, 0], [-0.65, -0.28], [-0.5, -0.56]];
  const beard = [[-0.5, -0.56], [-0.36, -0.3], [-0.14, -0.18], [0.13, -0.17]];
  // The ground edge is a band of its own that catches the light.
  const inner = edge.map(([x, y]) => [x + 0.13, y * 0.86]);
  const bit = slab([...edge, ...inner.slice().reverse()], 0.09, 0.03);
  return group(
    solid([part(slab([...back.slice(0, 3), ...inner, ...beard.slice(1)], 0.17, 0.05), low, { p: [0, long, 0], tip }), ...(hot ? [] : [part(bit, tip, { p: [0, long, 0], tip: '#f2eefa', vary: 0.06 })]), part(slab([[0.1, 0.12], [0.3, 0.03], [0.3, -0.03], [0.1, -0.12]], 0.16, 0.04), low, { p: [0, long, 0], tip })], steel()),
    ...(hot ? [put(lit(bit, hot, 2.4, 0.5), { p: [0, long, 0] })] : []),
    solid([part(cyl(0.075, 0.065, long + 0.75, 8), haft, { p: [0, (long - 0.05) / 2, 0], tip: '#a4603c' })], wood()),
    solid([part(cyl(0.12, 0.12, 0.42, 8), '#8f5a26', { p: [0, long, 0], ...BRASS }), part(cyl(0.03, 0.11, 0.14, 8), '#8f5a26', { p: [0, long + 0.28, 0], ...BRASS })], gold()),
  );
}

export default {
  strike: (s) => {
    s.look({ drift: [0, 0, 0.5, 0], keyPower: 3.4 });
    s.ground({ at: [0.2, 0.15], spread: 0.8, streak: 0.6, angle: -40, planes: 0.6 });
    const grip = [-0.46, -0.52];
    s.add(trail(grip, 1.42, 104, 21, (t) => 0.01 + 0.46 * t ** 1.3, { color: '#dfe7ff', dark: '#3f5cc0', power: 1.5, tear: 0.85, seed: 23 }));
    s.add(trail(grip, 0.82, 88, 22, (t) => 0.01 + 0.15 * t, { color: '#a9bcf6', dark: '#3f5cc0', power: 1.2, tear: 0.7, seed: 5 }));
    s.add(put(group(put(sword(1.26, { half: 0.19, steelLow: '#7488bc', steelTip: '#cfdaf4' }), { r: [0, 24, 0] })), { p: [-0.36, -0.48, 0.25], r: [0, 0, -68] }));
  },
  shieldBash: (s) => {
    s.look({ drift: [0, 0, 0.1, 0] });
    s.ground({ at: [0.45, 0.02], spread: 0.7, streak: 0.85, angle: 8, planes: 0.8 });
    const face = [[-0.5, 0.52], [-0.24, 0.6], [0, 0.66], [0.24, 0.6], [0.5, 0.52], [0.53, 0.05], [0.36, -0.42], [0, -0.78], [-0.36, -0.42], [-0.53, 0.05]];
    const field = face.map(([x, y]) => [x * 0.8, y * 0.8]);
    s.add(put(burst({ n: 13, inner: 0.24, outer: 0.98, color: '#ffce8a', power: 1.6, seed: 3 }), { p: [0.5, 0.04, -0.2] }));
    s.add(put(group(
      solid([part(slab(face, 0.16, 0.05), '#7f8db0', { tip: '#b4c2de' }), part(slab([[-0.08, 0.6], [0.08, 0.6], [0.075, -0.5], [0, -0.68], [-0.075, -0.5]], 0.24, 0.03), '#93a2c4', { tip: '#c4d0e8' }), part(octa(0.22), '#c4d0e8', { p: [0, 0.06, 0.1], s: [1, 1.1, 0.8] })], steel()),
      solid(part(slab(field, 0.2, 0.03), '#1f3a86', { tip: '#3f68c0', ao: 0.4 }), steel({ metal: 0.25, rough: 0.5, tint: 0.26 })),
    ), { p: [-0.16, 0.02, 0.1], r: [4, 46, -10], s: 1.15 }));
    s.lamp([0.66, 0.05, 0.55], '#ffcf90', 6, 1.5);
    s.add(put(burst({ n: 7, inner: 0.1, outer: 0.5, color: '#ffe8b8', power: 2.2, seed: 11 }), { p: [0.42, 0.04, 0.6] }));
    s.add(sparks(6, (t, r) => { const a = -62 + t * 150 + r() * 12; const l = 0.72 + r() * 0.2; return [0.42 + Math.cos(a / 57.3) * l * 0.6, 0.04 + Math.sin(a / 57.3) * l, a, 0.02]; }, { rand: s.rand, color: '#ffc27a', power: 2 }));
    // What it left behind on its way: one long streak and two short ones, thickest where they reach the shield.
    for (const [y, from, w] of [[0.06, -1.05, 0.075], [0.44, -0.86, 0.05], [-0.36, -0.8, 0.05]]) s.add(band([[from, y - 0.03, -0.1], [-0.68, y - 0.01, -0.1], [-0.44, y, -0.1]], { wide: (t) => w * t, color: '#8fb8ff', power: 1.1, fade: [0.7, 0.02] }));
  },
  ironResolve: (s) => {
    s.look({ drift: [0, 0.1, 1.57, 0], keyPower: 2.8 });
    s.ground({ at: [0, 0.1], glow: 1.1, spread: 0.7, planes: 0.4 });
    s.add(put(frame(HEATER, 0.12, '#6fa8ff', 1.7), { p: [0, 0.1, -0.35], s: 1.4 }), put(halo(1, { color: '#3f7ae8', power: 0.8 }), { p: [0, 0.05, -0.3] }));
    const X = [-0.3, -0.1, 0.1, 0.29];
    const [low, high] = ['#2c3a6c', '#8fa2d0'];
    s.add(put(group(
      solid([
        // Four fingers closed: a plate over each knuckle, one down its front
        ...X.map((x, i) => part(rough(taper(0.16, 0.19, 0.3, 0.2, 0.26), 0.006, i), low, { p: [x, 0.2 - (i === 3 ? 0.03 : 0), 0.2], tip: high })),
        ...X.map((x, i) => part(taper(0.14, 0.19, 0.2, 0.3, 0.46), '#3d4d84', { p: [x, 0.42 - (i === 3 ? 0.04 : i === 0 ? 0.02 : 0), 0.06], tip: '#b9c8ea' })),
        ...X.map((x, i) => part(taper(0.17, 0.15, 0.14, 0.18, 0.2), '#232e5a', { p: [x, 0.0 - (i === 3 ? 0.02 : 0), 0.18], tip: '#5d6fa6' })),
        // The thumb lies across them
        part(tube([[0.44, -0.14, 0.0], [0.4, -0.05, 0.28], [0.12, 0.03, 0.42], [-0.12, 0.06, 0.38]], (t) => 0.12 - 0.03 * t, { sides: 7, steps: 6 }), '#4a5b94', { tip: '#b9c8ea', ao: 0 }),
        part(taper(0.74, 0.5, 0.42, 0.34, 0.32), low, { p: [0, -0.08, -0.02], tip: high }),
        part(strap(0.34, 0.3, 0.36, { flare: 0.76, lip: 0.03 }), low, { p: [0, -0.64, 0], tip: '#7f93c4' }),
        part(strap(0.45, 0.38, 0.5, { flare: 0.76, lip: 0.03 }), '#232e5a', { p: [0, -1.2, 0], tip: '#6d80b4' }),
      ], steel()),
      solid([part(strap(0.29, 0.25, 0.12, { lip: 0.05 }), '#8f5a26', { p: [0, -0.35, 0], ...BRASS }), part(strap(0.37, 0.32, 0.1, { lip: 0.05 }), '#8f5a26', { p: [0, -0.74, 0], ...BRASS })], gold()),
    ), { p: [0, 0.08, 0.1], r: [8, -20, 4], s: 1.08 }));
    s.lamp([0.75, 0.25, 0.1], '#5f9bff', 4, 1.4);
    s.lamp([-0.75, 0.1, 0.0], '#5f9bff', 2, 1.2);
  },
  thickSkin: (s) => {
    s.look({ drift: [0, 0, 0.3, 0], keyPower: 3 });
    s.ground({ at: [0, 0.05], spread: 0.8, planes: 0.3 });
    const half = [[0, 0.42], [0.14, 0.58], [0.34, 0.63], [0.54, 0.54], [0.65, 0.34], [0.62, 0.08], [0.48, -0.2], [0.25, -0.48], [0, -0.72]];
    const heart = [...half, ...half.slice(1, -1).map(([x, y]) => [-x, y]).reverse()];
    const rock = part(rough(bowl(heart, 0.42).rotateY(Math.PI), 0.02, 3), '#3f4c5e', { tip: '#a9bcc0', vary: 0.2, ao: 0.2 });
    // Broken once, and held together since by the iron.
    const [n, at] = [[0.94, 0.34, 0], 0.1];
    const half2 = (k, p, turn) => put(solid(cut(rock, n.map((x) => x * k), at * k), stone()), { p, r: [0, 0, turn] });
    s.add(put(group(
      half2(1, [0.035, -0.015, 0], -2), half2(-1, [-0.035, 0.015, 0], 2),
      solid(part(slab([[-0.5, 0.45], [0.5, 0.45], [0.42, -0.2], [0, -0.55], [-0.42, -0.2]], 0.02, 0.002), '#1a1030', { p: [0, 0, 0.02] }), stone()),
      solid([part(strap(0.655, 0.47, 0.21, { lip: 0.035, n: 14 }), '#34426c', { p: [0, -0.12, 0], r: [0, 0, 0.1], tip: '#8fa2cc' }), ...[-0.44, -0.16, 0.16, 0.44].map((x) => part(ico(0.06, 1), '#8fa2cc', { p: [x, -0.015 + x * 0.1, 0.5 - x * x * 0.7], tip: '#dbe5f8' }))], steel()),
      solid([[-0.4, 0.55, 0.16, 0.2, 5], [-0.24, 0.52, 0.24, 0.12, 6], [-0.52, 0.4, 0.14, 0.12, 7], [0.42, 0.52, 0.18, 0.15, 8]].map(([x, y, z, r, i]) => part(rough(ico(r, 2), 0.03, i), '#33502a', { p: [x, y, z], s: [1.1, 0.55, 0.8], tip: '#9db868', vary: 0.2 })), moss()),
    ), { p: [0, 0.02, 0], r: [-4, -18, 0], s: 1.12 }));
  },
  oathguard: (s) => {
    s.look({ drift: [0, 0.1, 0.4, 0], keyPower: 3.2 });
    s.ground({ at: [-0.3, 0.45], glow: 1.2, spread: 0.6, planes: 0.4 });
    // A friend who is no fighter looks over the shield that somebody holds for them: a hat, and two eyes in its shadow.
    const ring = (y, w, d, x = 0, z = 0) => oval(w, d, 12, 1).map(([u, , v]) => [u + x, y, v + z]);
    const felt = { tip: '#9a86f4', vary: 0.08, ao: 0.1 };
    s.add(put(group(
      solid([
        part(loft([ring(0.06, 0.33, 0.33), ring(0.22, 0.29, 0.29), ring(0.4, 0.2, 0.2, 0.0, -0.02), ring(0.54, 0.12, 0.12, 0.08, -0.03), ring(0.6, 0.07, 0.07, 0.2, -0.03), ring(0.58, 0.02, 0.02, 0.33, -0.03)]), '#33208a', felt),
        part(loft([ring(-0.02, 0.6, 0.54), ring(0.05, 0.58, 0.52), ring(0.09, 0.32, 0.32)]), '#33208a', felt),
      ], cloth()),
      solid(part(strap(0.335, 0.335, 0.12, { lip: 0.02, n: 12 }), '#a8703a', { p: [0, 0.07, 0], ...BRASS }), gold()),
      solid(part(ico(0.36, 2), '#1c1040', { p: [0, -0.16, -0.06], s: [0.95, 1, 0.9], ao: 0 }), cloth({ innerPower: 0, tint: 0.05 })),
      solid(part(loft([ring(-1.7, 0.7, 0.5), ring(-0.52, 0.52, 0.42), ring(-0.3, 0.44, 0.42), ring(-0.2, 0.47, 0.45), ring(-0.22, 0.36, 0.34)], false), '#1f1460', { tip: '#7f6cdc', vary: 0.08 }), cloth()),
      ...[-0.13, 0.12].map((x) => put(lit(slab(oval(0.058, 0.07, 10, 1).map(([a, , b]) => [a, b]), 0.03, 0.008), '#ffae3a', 1.7, 0.12), { p: [x, -0.09, 0.36] })),
    ), { p: [-0.36, 0.44, -0.25], r: [6, 4, 8], s: 0.98 }));
    s.add(put(halo(0.7, { color: '#8f8cff', power: 0.6 }), { p: [-0.4, 0.5, -0.8] }));
    const disc = (profile, seg) => lathe(profile, seg).rotateX(Math.PI / 2);
    s.add(put(group(
      solid([
        part(disc([[0.66, -0.05], [0.68, 0.06], [0.57, 0.13], [0.525, 0.07]], 18), '#4a5a90', { tip: '#b4c4e8' }),
        part(disc([[0.22, 0.08], [0.2, 0.22], [0.11, 0.33], [0, 0.36]], 8), '#5d6fa8', { tip: '#dbe5f8' }),
        ...[0, 1, 2, 3].map((i) => part(slab([[-0.07, 0.15], [0.07, 0.15], [0.055, 0.6], [-0.055, 0.6]], 0.13, 0.03), '#5d6fa8', { p: [0, 0, 0.09], r: [0, 0, (i * Math.PI) / 2 + 0.785], tip: '#b4c4e8' })),
      ], steel()),
      solid(part(disc([[0.56, -0.02], [0.55, 0.05], [0.22, 0.13], [0, 0.13]], 18), '#1f2c86', { tip: '#5a70e0', ao: 0.2 }), steel({ metal: 0.25, rough: 0.5, tint: 0.26 })),
    ), { p: [0.16, -0.32, 0.3], r: [-8, 25, 0] }));
    // Whoever holds it took this one.
    s.add(put(group(
      solid(part(cyl(0.045, 0.045, 0.7, 7), '#2a1a30', { p: [0, 0.35, 0], tip: '#7a5058' }), wood()),
      solid([0, 1, 2].map((i) => part(slab([[0.03, 0.34], [0.2, 0.48], [0.2, 0.78], [0.03, 0.66]], 0.05, 0.012), '#5a1424', { r: [0, (i * Math.PI * 2) / 3 + 0.5, 0], tip: '#e8504a', ao: 0 })), cloth()),
      solid(part(cyl(0.07, 0.07, 0.08, 7), '#3a3a5c', { p: [0, 0.02, 0], tip: '#8a8ab0' }), steel()),
    ), { p: [0.4, -0.08, 0.44], r: [24, 0, -44] }));
  },
  earthshaker: (s) => {
    s.look({ drift: [0, -0.25, 1.4, 0], keyPower: 2.7 });
    s.ground({ at: [-0.1, 0], glow: 1.05, spread: 0.7, planes: 0.4 });
    s.add(put(group(
      put(lit(lathe([[0, 0], [0.86, 0.001]], 18), '#3f9fe8', 1.5, 0.15), { p: [0, -0.2, 0] }),
      solid(paving([[0.3, 4], [0.6, 6], [0.98, 9]], ['#171a3c', '#20244c', '#131636'], { gap: 0.05, lift: 0.15, deep: 0.22, rand: s.rand, tip: '#525f98' }), stone()),
    ), { p: [0, -0.42, 0], r: [34, 0, 0] }));
    // Splinters of the ground, thrown outwards
    s.add(solid([[-0.8, 0.02, 0.5, 0.15], [-0.66, 0.4, 0.9, 0.09], [0.52, -0.05, -0.5, 0.14], [0.76, 0.16, -0.9, 0.09]].map(([x, y, a, r], i) => part(rough(octa(r), 0.02, i + 2), '#20244c', { p: [x, y, 0.4], r: [0.4, 0.5, a], s: [0.8, 1.5, 0.8], tip: '#7f90c8' })), stone()));
    s.add(put(burst({ n: 13, inner: 0.24, outer: 0.95, color: '#9fdcff', power: 1.5, seed: 5 }), { p: [-0.14, -0.36, 0.1] }));
    s.add(put(group(
      solid([part(taper(0.52, 0.6, 0.24, 0.52, 0.6), '#5a6aa4', { p: [0, -0.34, 0], tip: '#c4d2f0' }), part(taper(0.4, 0.4, 0.5, 0.4, 0.4), '#3d4d84', { tip: '#9fb0dc' }), part(taper(0.58, 0.52, 0.22, 0.58, 0.52), '#5a6aa4', { p: [0, 0.34, 0], tip: '#e4ebfa' })], steel()),
      solid(part(cyl(0.085, 0.075, 1.4, 8), '#4a2420', { p: [0.8, 0, 0], r: [0, 0, Math.PI / 2], tip: '#8f4a30' }), leather()),
      solid(part(taper(0.45, 0.45, 0.17, 0.45, 0.45), '#8f5a26', BRASS), gold()),
    ), { p: [-0.2, 0.24, 0.3], r: [4, -28, 20], s: 1.18 }));
    s.lamp([-0.1, -0.25, 0.9], '#7fd0ff', 2.5, 1.1);
  },
  riposte: (s) => {
    s.look({ drift: [0, 0, 0.78, 0], keyPower: 3.2 });
    s.ground({ at: [0.0, 0.2], glow: 1.15, spread: 0.7, planes: 0.3 });
    // The enemy's sabre gets no further than here: where it met the sword it is notched and cracked.
    const bend = (y) => 0.17 * (y - 0.1) ** 2;
    const width = (y) => (y < 1.1 ? 0.13 + 0.06 * y : (0.196 * (1.7 - y)) / 0.6);
    const rows = [0.08, 0.3, 0.5, 0.7, 0.9, 1.1, 1.24, 1.4, 1.54, 1.68].map((y) => [y, bend(y) - width(y), bend(y) + width(y)]);
    const hot = [...rows.map(([y, l]) => [l - 0.014, y]), ...rows.map(([y, l]) => [l + 0.045, y]).reverse()];
    s.add(put(group(put(group(
      solid([part(blade(rows, 0.13, 0.3), '#3a2c50', { tip: '#8f7f9c', ao: 0, vary: 0.12 })], steel({ rough: 0.5, tint: 0.3, metal: 0.5 })),
      lit(slab(hot, 0.05, 0.004), '#ff3a3a', 1.6, 0.15),
      solid([
        part(slab([[-0.28, 0.12], [-0.32, 0.02], [-0.24, -0.04], [0.2, -0.04], [0.28, 0.02], [0.24, 0.12]], 0.24, 0.05), '#8f5a26', BRASS),
        part(tube([[-0.27, 0.03, 0], [-0.33, -0.16, 0], [-0.24, -0.38, 0], [-0.02, -0.5, 0]], 0.055, { steps: 8 }), '#8f5a26', { ...BRASS, ao: 0 }),
        part(lathe([[0.02, -0.58], [0.1, -0.54], [0.12, -0.46], [0.06, -0.4]], 8), '#8f5a26', BRASS),
      ], gold()),
      solid([part(cyl(0.075, 0.065, 0.4, 8), '#3a1420', { p: [0, -0.22, 0] }), ...wrap(0.076, -0.4, -0.04, 4, '#8a3040', 0.03)], leather()),
    ), { r: [0, -12, 0] })), { p: [0.62, -0.4, -0.05], r: [0, 0, 50], s: 0.86 }));
    s.add(put(group(put(sword(1.42, { half: 0.18, steelLow: '#6f82c4', steelTip: '#e8effd' }), { r: [0, 26, 0] })), { p: [-0.5, -0.46, 0.22], r: [0, 0, -42], s: 0.92 }));
    s.add(put(burst({ n: 9, inner: 0.07, outer: 0.34, color: '#cfe0ff', power: 2.2, seed: 8, turn: 100 }), { p: [0.05, 0.13, 0.5] }));
    s.lamp([0.05, 0.13, 0.5], '#b9c8ff', 2.2, 0.8);
  },
  unbroken: (s) => {
    s.look({ drift: [0, 0, 1.57, 0], keyPower: 2.8 });
    s.ground({ at: [0, 0.3], glow: 1.2, spread: 0.75, planes: 0.4 });
    const face = [[-0.44, 0.58], [-0.2, 0.62], [0, 0.72], [0.2, 0.62], [0.44, 0.58], [0.45, 0.1], [0.32, -0.38], [0, -0.82], [-0.32, -0.38], [-0.45, 0.1]];
    // A bar of light on each shield: side by side they are one line.
    const shield = (tip = '#a3b4de', field = '#4a72e0') => group(
      solid([part(slab(face, 0.14, 0.05), '#3d4d84', { tip }), part(slab([[-0.06, 0.68], [0.06, 0.68], [0.06, -0.55], [0, -0.7], [-0.06, -0.55]], 0.22, 0.03), '#4a5b94', { tip }), part(octa(0.2), '#7488bc', { p: [0, 0.14, 0.1], tip: '#e4ebfa' })], steel()),
      solid(part(slab(face.map(([x, y]) => [x * 0.78, y * 0.82]), 0.18, 0.03), '#16266e', { tip: field, ao: 0.3 }), steel({ metal: 0.25, rough: 0.5, tint: 0.26 })),
      lit(slab([[-0.46, 0.08], [0.46, 0.08], [0.46, 0.2], [-0.46, 0.2]], 0.2, 0.02), '#7fb4ff', 1.8, 0.3),
    );
    s.add(put(shield('#8fa2d0', '#3454bc'), { p: [-0.57, -0.0, -0.2], r: [0, -24, 0], s: 0.98 }), put(shield('#8fa2d0', '#3454bc'), { p: [0.57, -0.0, -0.2], r: [0, 28, 0], s: 0.98 }), put(shield(), { p: [0, -0.02, 0.2], r: [-4, 4, 0], s: 1.14 }));
    s.lamp([-0.36, 0.12, 0.5], '#7fb4ff', 1.6, 0.8);
    s.lamp([0.36, 0.12, 0.5], '#7fb4ff', 1.6, 0.8);
  },
  whirlwind: (s) => {
    s.look({ drift: [0, 0, 0, 2], keyPower: 3 });
    s.ground({ at: [0, 0.1], glow: 1.05, spread: 0.75, planes: 0.3 });
    // A funnel of cuts, the sword flying round in the widest.
    const [AT, LIE] = [-24, -56];
    const turn = (y, r, from, long, w, z = 0) => put(trail([0, 0], r, from + long, from, (t) => 0.03 + w * t, { color: '#ffe0c4', dark: '#a83a2a', power: 1.4, tear: 0.6, seed: r * 9 }), { p: [0, y, z], r: [LIE, 0, 0] });
    s.add(turn(-0.76, 0.3, -120, 290, 0.15), turn(-0.44, 0.54, 60, 300, 0.24), turn(-0.04, 0.8, 200, 310, 0.32));
    s.add(turn(0.4, 1.02, AT + 3, 285, 0.38, 0.1));
    const flying = put(group(put(sword(0.92, { half: 0.2, steelLow: '#8a7088', steelTip: '#fbeee6' }), { r: [0, 58, 0] })), { p: [0.02, 0, 0.1], r: [0, 0, AT - 90], s: 0.98 });
    s.add(put(group(flying), { p: [-0.05, 0.4, 0.25], r: [LIE, 0, 0] }));
  },
  rend: (s) => {
    s.look({ drift: [0, 0, -0.8, 0], keyPower: 3.4 });
    s.ground({ at: [0.05, 0.1], glow: 1.05, spread: 0.7, streak: 0.5, angle: -45, planes: 0.4 });
    // One long cut from corner to corner; the deeper one looks, the brighter it burns.
    const gash = (w, long, torn = 0) => {
      const side = (k) => Array.from({ length: 17 }, (_, i) => { const t = i / 16; const notch = [0, 0, 0.3, 0, 0, 0.2, 0.9, 0, 0, 0, 0.6, 0.1, 0, 0, 0.3, 0, 0][k < 0 ? i : 16 - i]; return [(t - 0.5) * 2 * long, 0.16 * Math.sin(Math.PI * t) + k * w * Math.sin(Math.PI * t) ** 0.75 * (1 + torn * notch)]; });
      return [...side(-1), ...side(1).reverse().slice(1, -1)];
    };
    s.add(put(group(
      solid(part(slab(gash(0.2, 1.3, 0.55), 0.24, 0.08), '#5a0a22', { tip: '#c8304a', vary: 0.14, ao: 0 }), leather({ rough: 0.45 })),
      put(lit(slab(gash(0.125, 1.16, 0.2), 0.1, 0.02), '#e01838', 1.2, 0.05), { p: [0, 0, 0.1] }),
      put(lit(slab(gash(0.06, 1.0, 0.1), 0.1, 0.02), '#ff9a8a', 2.4, 0.6), { p: [0, 0.005, 0.14] }),
    ), { p: [0.1, 0.16, 0], r: [0, 0, -45] }));
    const drop = (x, y, k) => put(solid(part(lathe([[0, -0.3], [0.13, -0.26], [0.2, -0.14], [0.19, -0.02], [0.1, 0.16], [0.02, 0.4]], 8), '#8f0c28', { tip: '#ff5f6a', vary: 0.16, ao: 0 }), jewel({ inner: '#ff3a50', innerPower: 0.5 })), { p: [x, y, 0.3], r: [0, 20, 0], s: k });
    s.add(drop(-0.18, -0.34, 1.15), drop(0.24, -0.62, 0.85), drop(-0.58, -0.02, 0.75));
    s.lamp([0.1, 0.12, 0.7], '#ff4a5a', 2, 1.2);
  },
  weaponMaster: (s) => {
    s.look({ drift: [0, 0, 1.57, 0], keyPower: 3.4 });
    s.ground({ at: [0, 0.15], spread: 0.8, planes: 0.3 });
    const mace = group(
      solid([part(cyl(0.065, 0.06, 1.7, 8), '#5a2c20', { p: [0, 0.4, 0], tip: '#a4603c' })], wood()),
      solid([part(lathe([[0.1, -0.24], [0.17, -0.12], [0.17, 0.12], [0.1, 0.24], [0, 0.34]], 8), '#4a4058', { p: [0, 1.14, 0], tip: '#b4a6c4' }), ...Array.from({ length: 6 }, (_, i) => part(slab([[0.1, -0.22], [0.26, -0.14], [0.35, 0.02], [0.26, 0.16], [0.1, 0.24]], 0.07, 0.02), '#5a4e6a', { p: [0, 1.14, 0], r: [0, (i * Math.PI) / 3 + 0.3, 0], tip: '#dcd0e8' }))], steel()),
    );
    s.add(
      put(group(put(axe(1.08), { r: [0, -14, 0] })), { p: [0.2, -0.66, 0], r: [0, 0, 27], s: 0.88 }),
      put(mace, { p: [-0.16, -0.68, 0.05], r: [0, 0, -33], s: 0.98 }),
      put(sword(1.25, { half: 0.16, steelLow: '#8a7ea8', steelTip: '#efe8f6' }), { p: [0, -0.42, 0.25], r: [0, 18, 0], s: 0.95 }),
    );
  },
  executioner: (s) => {
    s.look({ drift: [0, 0, 2.3, 0], keyPower: 3.2 });
    s.ground({ at: [-0.05, 0.05], glow: 1.05, spread: 0.7, streak: 0.5, angle: -45, planes: 0.6 });
    // It comes down from behind the shoulder; the ground splits before the edge is there.
    const grip = [1.08, -0.74];
    s.add(trail(grip, 2.04, 74, 140, (t) => 0.02 + 0.5 * t ** 1.3, { flip: true, color: '#f4582c', dark: '#a01c20', power: 0.7, tear: 0.62, seed: 7 }));
    s.add(put(group(put(axe(1.12, { hot: '#ffb070', low: '#5a3444', tip: '#c89aa0' }), { r: [0, 16, 0] })), { p: [...grip, 0.2], r: [0, 0, 50], s: 1.2 }));
    const crack = [[-1.02, -0.68], [-0.84, -0.78], [-0.72, -0.74], [-0.5, -0.9], [-0.24, -0.94], [-0.1, -1.08], [-0.34, -1.02], [-0.6, -1], [-0.74, -0.86], [-0.86, -0.88], [-1.02, -0.82]];
    s.add(
      solid(part(rough(slab([[-1.3, -0.46], [-0.95, -0.56], [-0.6, -0.66], [-0.3, -0.8], [0.06, -0.9], [0.3, -1.3], [-1.3, -1.3]], 0.3, 0.08), 0.02, 4), '#2a0c1c', { p: [0, 0, -0.15], tip: '#8a4048', vary: 0.2, ao: 0 }), stone()),
      put(lit(slab(crack, 0.02, 0.004), '#ff7a2a', 2.2, 0.4), { p: [0, 0, 0.05] }),
    );
    s.lamp([-0.6, -0.5, 0.6], '#ff7a3a', 1.6, 1);
  },
  battleTrance: (s) => {
    s.look({ drift: [0, 0.1, 1.57, 0], keyPower: 3.2 });
    s.ground({ at: [0, 0.05], glow: 1.1, spread: 0.7, planes: 0.3 });
    const colors = ['#7a1420', '#d4401a', '#ff8a24', '#ffb84a'];
    for (const [x, w, h, seed, lean] of [[0, 1.5, 2.1, 5, 0], [-0.34, 0.9, 1.75, 9, 6], [0.34, 0.9, 1.8, 14, -6]]) s.add(put(flame(w, h, { seed, licks: 2.2, body: 0.5, sway: 0.5, colors, power: 0.65 }), { p: [x, -0.86, -0.5], r: [0, 0, lean] }));
    const ring = (y, w, d, z = 0) => oval(w, d, 12, 0.9).map(([u, , v]) => [u, y, v + z]);
    const both = (make) => [-1, 1].map(make);
    s.add(put(group(
      solid([
        part(loft([ring(-0.62, 0.2, 0.24, 0.08), ring(-0.5, 0.34, 0.36, 0.03), ring(-0.1, 0.42, 0.42), ring(0.16, 0.45, 0.45), ring(0.38, 0.4, 0.4), ring(0.54, 0.26, 0.28), ring(0.62, 0.06, 0.06)]), '#4a2f3e', { tip: '#c2a0a4', vary: 0.1 }),
        // Cheeks, coming together below the eyes
        ...both((k) => part(slab([[0.05, 0.02], [0.36, 0.1], [0.4, -0.2], [0.28, -0.6], [0.1, -0.72], [0.05, -0.3]].map(([x, y]) => [x * k, y]), 0.14, 0.05), '#6a4450', { p: [0, 0, 0.4], r: [0, k * 0.42, 0], tip: '#dcc0bc' })),
      ], steel()),
      solid([
        ...both((k) => part(slab([[0, 0.02], [0.1, 0.16], [0.46, 0.3], [0.5, 0.17], [0.14, -0.02], [0.05, -0.12]].map(([x, y]) => [x * k, y]), 0.16, 0.05), '#9a5c1c', { p: [0, 0.12, 0.46], r: [0, k * 0.4, 0], tip: '#ffd98a' })),
        part(slab([[-0.07, 0.5], [0.07, 0.5], [0.09, 0.05], [0.055, -0.24], [0, -0.32], [-0.055, -0.24], [-0.09, 0.05]], 0.14, 0.05), '#9a5c1c', { p: [0, 0.08, 0.5], r: [-0.12, 0, 0], tip: '#ffe09a' }),
        ...both((k) => part(torus(0.15, 0.05, 10), '#9a5c1c', { p: [k * 0.45, 0.24, 0.02], r: [0, 1.35, 0], ...BRASS })),
      ], gold()),
      solid(both((k) => part(tube([[k * 0.38, 0.22, 0], [k * 0.62, 0.24, 0.05], [k * 0.86, 0.42, 0.1], [k * 0.9, 0.72, 0.08], [k * 0.76, 1.02, 0]], (t) => 0.145 * (1 - t) ** 0.7 + 0.004, { sides: 8, steps: 12 }), '#8f6a48', { tip: '#ffedc8', ao: 0 })), bone()),
      ...both((k) => put(lit(slab([[0.09, -0.06], [0.33, 0.04], [0.32, -0.06], [0.14, -0.13]].map(([x, y]) => [x * k, y]), 0.06, 0.01), '#ffb040', 3, 0.6), { p: [0, 0.12, 0.43], r: [0, k * 22, 0] })),
    ), { p: [0, -0.1, 0.1], r: [4, -14, 0], s: 0.98 }));
    s.lamp([-0.1, 0.05, 0.75], '#ff9a30', 1.6, 0.8);
  },
  noQuarter: (s) => {
    s.look({ drift: [0, 0, 1.57, 0], keyPower: 3.6 });
    s.ground({ at: [0, 0.05], spread: 0.8, planes: 0.3 });
    const face = [[-0.62, 0.5], [-0.3, 0.58], [0, 0.62], [0.3, 0.58], [0.62, 0.5], [0.64, 0.08], [0.46, -0.36], [0, -0.78], [-0.46, -0.36], [-0.64, 0.08]];
    const rim = [part(slab(face, 0.16, 0.05), '#6a4450', { tip: '#c9a49c' })];
    const field = [part(slab(face.map(([x, y]) => [x * 0.82, y * 0.82]), 0.22, 0.03), '#7a1420', { tip: '#d84a3a', ao: 0.3 })];
    // Broken along two cracks. The pieces still lie as they fell; the sword stands where the shield gave way.
    const [a, b] = [[1, 0.16, 0], [-0.42, 1, 0]];
    const piece = (cuts, p, turn) => {
      const keep = (parts) => cuts.reduce((g, [n, at]) => cut(g, n, at), parts);
      return put(group(solid(keep(rim), steel()), solid(keep(field), wood({ grain: [2, 9, 9] }))), { p, r: [0, 0, turn] });
    };
    const not = (n) => n.map((x) => -x);
    s.add(put(group(
      piece([[a, 0.0]], [0.11, -0.03, 0], -7),
      piece([[not(a), 0.0], [b, 0.02]], [-0.12, 0.05, 0], 7),
      piece([[not(a), 0.0], [not(b), -0.02]], [-0.1, -0.08, 0], 1),
    ), { p: [0, -0.02, 0], r: [-6, 12, 0], s: 1.08 }));
    s.add(put(sword(1.25, { half: 0.15, steelLow: '#8a7ea8', steelTip: '#f4eef8', grip: '#3a1c2c' }), { p: [0.02, 0.4, 0.3], r: [0, 160, 180], s: 0.94 }));
  },
  skysplitter: (s) => {
    s.look({ drift: [0, 0, 1.36, 0], keyPower: 2.8 });
    s.ground({ at: [0.1, 0.35], glow: 1.4, spread: 0.62, streak: 0.7, angle: 78, planes: 0.3 });
    // The blade goes up and the clouds give way on both sides; between them the sky burns.
    const LEAN = -12;
    s.add(put(lit(slab([[-0.3, -1.3], [0.3, -1.3], [0.5, 0.2], [0.7, 1.4], [-0.7, 1.4], [-0.5, 0.2]], 0.01, 0.002), '#c4501c', 1.0, 0), { p: [0.06, 0, -0.5], r: [0, 0, LEAN] }));
    s.add(put(halo(1.0, { color: '#ffa03a', power: 1.1 }), { p: [0.2, 0.55, -0.4] }));
    /** A bank of cloud; the one behind it is all fire and shows as a burning edge. */
    const bank = (k, puffs, colors, out, z) => put(smoke(puffs.map(([x, y, ...r]) => [k * (x + out) + y * 0.21, y, ...r]), colors, { seed: 6 + k, fray: 0.05, soft: 0.06, light: [k * -0.8, 0.5, 0.1] }), { p: [0.05, 0, z] });
    for (const [k, puffs] of [[-1, [[0.86, 0.8, 0.46], [0.74, 0.22, 0.36, 0.15], [0.98, -0.2, 0.48, 0.2], [0.72, -0.66, 0.38, 0.3]]], [1, [[0.8, 0.62, 0.4], [1.02, 0.2, 0.5, 0.1], [0.76, -0.2, 0.34, 0.25], [0.9, -0.74, 0.48, 0.3]]]]) s.add(
      bank(k, puffs, ['#ff7a24', '#ff8a2c', '#ffa23c', '#ffc868'], -0.06, -0.3),
      bank(k, puffs, ['#1a0c2e', '#35194a', '#6a2a52', '#c8543c'], 0.02, -0.2),
    );
    const half = (y) => (y < 1.0 ? 0.215 - 0.02 * y : (0.195 * (1.5 - y)) / 0.5);
    const edge = [0.1, 0.4, 0.7, 1.0, 1.25, 1.5];
    s.add(put(group(put(group(
      sword(1.3, { half: 0.2, trim: '#8f4a2a', grip: '#3a1424' }),
      lit(blade(edge.map((y) => [y, -half(y), half(y)]), 0.14, 0.36), '#ffc890', 2.1, 0.45),
      lit(slab([[-0.035, 0.12], [0.035, 0.12], [0.02, 0.86], [0, 0.96], [-0.02, 0.86]], 0.15, 0.004), '#c8481c', 1.0, 0),
    ), { r: [0, 14, 0] })), { p: [-0.11, -0.43, 0.2], r: [0, 0, LEAN], s: 0.98 }));
    s.lamp([0.15, 0.1, 0.7], '#ffb46a', 2, 1.2);
  },
};
