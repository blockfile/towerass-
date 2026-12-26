/** What every hero can do: parry is gold, dodging is verdigris, as in the arena. */
import * as THREE from 'three';
import { cyl, gold, group, leather, loft, oval, part, put, slab, solid, strap } from '../kit.js';
import { band, burst, halo, sparks, star } from '../light.js';
import { sword } from './warrior.js';

const BRASS = { tip: '#f4d890' };

/** A boot from the side, its toe towards +X, its sole at y = 0. One skin over flat outlines: height, half width, half length, how far it sits forward. */
function boot() {
  const row = ([y, w, d, z]) => oval(d, w, 14, 0.85).map(([x, , q]) => [x + z, y, q]);
  return group(
    solid([
      part(loft([[0.06, 0.2, 0.44, 0.2], [0.14, 0.205, 0.45, 0.2], [0.24, 0.195, 0.41, 0.17], [0.34, 0.17, 0.3, 0.07], [0.46, 0.155, 0.22, 0], [0.62, 0.165, 0.2, -0.02], [0.85, 0.2, 0.22, -0.03], [1.12, 0.215, 0.23, -0.02]].map(row)), '#6e3f28', { tip: '#c88a56', ao: 0.1, vary: 0.07 }),
      part(loft([[0.98, 0.3, 0.31, 0], [1.03, 0.31, 0.325, 0], [1.26, 0.265, 0.28, 0], [1.32, 0.25, 0.265, 0], [1.3, 0.2, 0.22, 0], [1.16, 0.2, 0.22, 0]].map(row), false), '#8a5434', { tip: '#f0be80', ao: 0.25 }),
    ], leather({ rough: 0.42 })),
    solid([
      part(loft([[-0.06, 0.2, 0.46, 0.2], [0, 0.225, 0.48, 0.2], [0.08, 0.215, 0.47, 0.2]].map(row)), '#1a1622', { tip: '#3c3448' }),
      part(strap(0.235, 0.185, 0.1, { n: 12 }), '#2c1a22', { p: [0, 0.46, 0], tip: '#5a3c40' }),
      part(cyl(0.19, 0.19, 0.02, 14), '#160c16', { p: [0, 1.24, 0] }),
    ], leather()),
    solid([part(slab([[-0.09, 0.09], [0.09, 0.09], [0.09, -0.09], [-0.09, -0.09]], 0.06, 0.025), '#a8703a', { p: [0.05, 0.51, 0.2], ...BRASS })], gold()),
  );
}

export default {
  parry: (s) => {
    s.look({ drift: [0, 0, 0.4, 0], keyPower: 3.2 });
    s.ground({ at: [0, 0.05], glow: 1.2, spread: 0.6, planes: 0.5, rays: 0.3 });
    // The hero's sword over the enemy's: bright steel against dark, met where both are strongest.
    s.add(put(group(put(sword(1.86, { half: 0.19, steelLow: '#4a1c2c', steelTip: '#d8786a', grip: '#2a1420', trim: '#5a3a30' }), { r: [0, -24, 0] })), { p: [0.58, -0.6, -0.08], r: [0, 0, 44], s: 0.86 }));
    s.add(put(group(put(sword(1.86, { half: 0.19, steelLow: '#8a90b0', steelTip: '#fdf6e4' }), { r: [0, 24, 0] })), { p: [-0.58, -0.6, 0.2], r: [0, 0, -44], s: 0.86 }));
    s.add(put(halo(0.6, { color: '#ffa52a', power: 0.45 }), { p: [0, 0.02, 0.34] }));
    s.add(put(burst({ n: 11, inner: 0.06, outer: 0.4, color: '#ffb52e', power: 1.9, seed: 6 }), { p: [0, 0.02, 0.5] }));
    s.add(put(star(0.2, { color: '#fff0b8', power: 2.6, thin: 0.3 }), { p: [0, 0.02, 0.56] }));
    s.lamp([0, 0.05, 0.6], '#ffcf70', 4, 1.3);
    s.add(sparks(7, (t, r) => { const a = 20 + t * 320 + r() * 16; const l = 0.66 + r() * 0.2; return [Math.cos(a / 57.3) * l, 0.02 + Math.sin(a / 57.3) * l, a, 0.018]; }, { rand: s.rand, color: '#ffd060', power: 2.4 }));
  },
  dodge: (s) => {
    s.look({ drift: [0, 0, 0.1, 0], keyPower: 3.2 });
    s.ground({ at: [0.2, 0.1], glow: 1.1, spread: 0.7, planes: 0.5, streak: 0.7, angle: 14 });
    // What it leaves behind: the longest streak at the heel, thickest where the boot is now.
    for (const [y, from, w, z] of [[0.3, -1, 0.075, -0.3], [0, -1.1, 0.11, -0.3], [-0.34, -0.98, 0.09, 0.3], [-0.6, -0.7, 0.05, 0.3]]) {
      s.add(band([[from, y - 0.24, z], [-0.55, y - 0.12, z], [0.02, y, z]], { wide: (t) => w * t, color: '#6ff0d4', power: 1.5, fade: [0.7, 0.04] }));
    }
    s.add(put(group(put(boot(), { r: [0, -22, 0] })), { p: [-0.02, -0.5, 0.1], r: [0, 0, 16], s: 1.02 }));
    s.lamp([-0.6, -0.2, 0.6], '#6ff0d4', 3, 1.4);
  },
};
