/** Mage: Ruin burns, Rime freezes. */
import * as THREE from 'three';
import { bark, blade, cut, gold, group, ice, ico, jewel, lathe, loft, octa, part, paving, put, rough, slab, solid, steel, stone, surface, torus, tube } from '../kit.js';
import { band, bolt, burst, flame, halo, lit, ring, slash, sparks, star, strip } from '../light.js';

/** A grown crystal standing at y = 0: straight sides, then a point. */
const crystal = (w, h, { seg = 6, shoulder = 0.66, foot = 0.8 } = {}) => lathe([[0, 0], [w * foot, 0], [w, h * shoulder], [0, h]], seg);

/** Broken crust of a ball: plates with gaps, for light to come through from under them. */
function crust(n, r, { gap = 0.05, thick = 0.12, rand }) {
  const turn = Math.PI * (3 - Math.sqrt(5));
  const seeds = Array.from({ length: n }, (_, i) => { const y = 1 - ((i + 0.5) / n) * 2; const a = i * turn; const k = Math.sqrt(1 - y * y); return new THREE.Vector3(Math.cos(a) * k, y, Math.sin(a) * k).add(new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(1.5 / Math.sqrt(n))).normalize(); });
  return seeds.map((c) => {
    // Each plate is a square laid on its seed and cut down halfway to every neighbour.
    const u = new THREE.Vector3(0.3, 1, 0.2).cross(c).normalize();
    const v = c.clone().cross(u);
    let poly = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([x, y]) => c.clone().addScaledVector(u, x).addScaledVector(v, y));
    for (const other of seeds) {
      if (other === c) continue;
      const n = c.clone().sub(other).normalize();
      const out = [];
      poly.forEach((a, i) => {
        const b = poly[(i + 1) % poly.length];
        const [da, db] = [a.dot(n) - gap / 2, b.dot(n) - gap / 2];
        if (da >= 0) out.push(a);
        if (da >= 0 !== db >= 0) out.push(a.clone().lerp(b, da / (da - db)));
      });
      poly = out;
    }
    const lift = 1 + (rand() - 0.5) * 0.12;
    const layer = (k, h) => poly.map((q) => q.clone().normalize().lerp(c, k).multiplyScalar(h * r * lift).toArray());
    return loft([layer(0.12, 1 - thick), layer(0, 0.97), layer(0.14, 1.02)]);
  });
}

export default {
  arcaneBolt: (s) => {
    const WAY = -42;
    s.look({ drift: [0, 0, WAY / 57.3, 0], keyPower: 3 });
    s.ground({ at: [0.15, -0.1], glow: 0.9, spread: 0.72, streak: 0.9, angle: WAY, planes: 0.7 });
    // A needle of violet stone, white hot along its middle; +Y is the way it flies.
    const [deep, pale, c] = [new THREE.Color('#2408a8'), new THREE.Color('#ecd0ff'), new THREE.Color()];
    const facet = (x, y) => c.lerpColors(deep, pale, THREE.MathUtils.clamp(0.5 - x * 2.6 + y * 0.15, 0, 1));
    const needle = [[0, -0.72], [0.15, -0.42], [0.22, -0.1], [0.18, 0.16], [0, 0.92]];
    // Two threads come straight from behind, go once round it and close at its point.
    const thread = (phase) => tube(Array.from({ length: 40 }, (_, i) => {
      const y = -1.75 + (i / 39) * 2.35;
      const a = phase + Math.PI * 2 * THREE.MathUtils.clamp((y + 0.72) / 1.2, 0, 1);
      const r = 0.1 + 0.2 * THREE.MathUtils.smoothstep(y, -1.1, -0.35) - 0.2 * THREE.MathUtils.smoothstep(y, 0.0, 0.6);
      return [Math.cos(a) * r, y, Math.sin(a) * r];
    }), (t) => 0.045 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.86)) ** 0.5, { sides: 6, steps: 60 });
    s.add(put(group(
      band([[0, -1.9, -0.3], [0, -1.1, -0.3], [0, -0.1, -0.3]], { wide: (t) => 0.03 + 0.2 * t, color: '#8a3cff', power: 0.7, soft: 0.9, fade: [0.5, 0.3] }),
      group(
        solid(part(lathe(needle, 6).rotateY(0.25), facet, { vary: 0.22, ao: 0 }), jewel({ inner: '#a878ff', innerPower: 0.9, innerEdge: 1.2, rough: 0.25 })),
        lit(thread(0.4), '#a44cff', 1.9, 0.25), lit(thread(0.4 + Math.PI), '#e08aff', 1.9, 0.3),
      ),
      put(lit(slab([[0, -0.5], [0.028, -0.1], [0.022, 0.3], [0, 0.8], [-0.022, 0.3], [-0.028, -0.1]], 0.02, 0.004), '#fff0ff', 2.6, 0.6), { p: [0, 0, 0.18] }),
    ), { p: [0.14, -0.1, 0.1], r: [0, 0, WAY - 90], s: 1.12 }));
    s.add(put(halo(0.75, { color: '#a05cff', power: 0.7 }), { p: [0.1, -0.08, -0.5] }));
    s.lamp([0.0, 0.2, 0.7], '#e0b0ff', 1.6, 1);
  },
  fireball: (s) => {
    s.look({ drift: [0, 0, 0.78, 0] });
    s.ground({ at: [0.25, 0.2], spread: 0.7, streak: 0.8, angle: 45, planes: 0.8 });
    // Tongues of fire fan out behind the ball: dark ones at the back, the hottest in front.
    const fire = (turn, w, h, back, z, seed, colors) => s.add(put(flame(w, h, { seed, licks: 2.2, body: 0.22, sway: 0.45, colors }), { p: [0.7 - back, 0.66 - back, z], r: [0, 0, 135 + turn] }));
    const deep = ['#4f0a2a', '#8f1626', '#c4341e', '#e8641e'];
    const hot = ['#8f1626', '#e8481a', '#ff9426', '#ffd870'];
    fire(0, 1.3, 2.2, 0, -0.5, 5, deep);
    fire(-17, 0.9, 1.7, 0.06, -0.45, 9, deep);
    fire(19, 0.9, 1.65, 0.06, -0.45, 11, deep);
    fire(3, 0.96, 1.7, 0.08, -0.3, 8, hot);
    fire(-13, 0.6, 1.25, 0.14, -0.28, 3, hot);
    fire(16, 0.6, 1.2, 0.14, -0.28, 14, hot);
    fire(2, 0.68, 1.3, 0.15, 0.05, 21, ['#e8481a', '#ff8a24', '#ffb440', '#ffe08a']);
    s.add(put(lit(rough(ico(0.21, 2), 0.012, 5), '#ffe08a', 4, 0.6), { p: [0.36, 0.32, 0.3] }), put(halo(0.75, { color: '#ff9a3c', power: 0.6 }), { p: [0.35, 0.31, 0.2] }));
    s.add(sparks(5, (t, r) => [-0.62 + t * 0.75 + r() * 0.12, -0.02 - t * 0.72 + r() * 0.14, 45, 0.02], { rand: s.rand, color: '#ff9a3c', power: 2 }));
  },
  deepWell: (s) => {
    s.look({ drift: [0, -0.1, 0, 2], keyPower: 2.4 });
    s.ground({ at: [0, 0.1], spread: 0.75, planes: 0.3 });
    const course = (n, y, r, [w, h, d], tones, seed) => Array.from({ length: n }, (_, i) => {
      const a = ((i + (seed % 2) / 2) / n) * Math.PI * 2 + 0.1;
      return part(rough(slab([[-w, -h], [w, -h], [w * 0.96, h], [-w * 0.96, h]], d, 0.04), 0.014, i + seed), tones[i % 2], { p: [Math.sin(a) * r, y, Math.cos(a) * r], r: [0, a, 0], vary: 0.16 });
    });
    // The water darkens towards the middle, where one star lies at the bottom.
    const [deep, edge, c] = [new THREE.Color('#020a34'), new THREE.Color('#1c78d8'), new THREE.Color()];
    const water = part(lathe([[0, 0], [0.12, 0.001], [0.26, 0.002], [0.4, 0.003], [0.57, 0.004]], 16), (x, y, z) => c.lerpColors(deep, edge, THREE.MathUtils.smoothstep(Math.hypot(x, z), 0.2, 0.62)), { p: [0, -0.1, 0], ao: 0, vary: 0.06 });
    s.add(put(group(
      solid([...course(10, 0, 0.66, [0.215, 0.1, 0.27], ['#5d6f98', '#7889b4'], 2), ...course(10, -0.22, 0.62, [0.2, 0.115, 0.22], ['#3c4a80', '#4a5a90'], 41), ...course(10, -0.45, 0.6, [0.2, 0.115, 0.2], ['#303c6c', '#3a4a7c'], 82)], stone()),
      solid(water, surface({ rough: 0.35, grain: [3, 3, 3], tint: 0.1, bump: 0.2, sky: 0.3, inner: '#4fa8ff', innerPower: 0.35 })),
      ...[[0.46, 0.024, 0.42], [0.31, 0.022, 0.3]].map(([r, w, gaps], i) => put(ring(r, w, { color: '#7cc8ff', power: 1.1, gaps, seed: i + 2 }), { p: [0, -0.085, 0], r: [-90, 0, 0] })),
      put(star(0.27, { color: '#d4f2ff', power: 2.6, thin: 0.2 }), { p: [0, -0.06, 0], r: [-90, 0, 0] }),
    ), { p: [0, 0, 0], r: [44, 0, 0], s: 1.05 }));
    s.add(put(halo(0.34, { color: '#7cc8ff', power: 0.6 }), { p: [0, -0.05, 0.75] }));
    s.lamp([0, 0.3, 0.1], '#4fb8ff', 1.6, 1.2);
  },
  cinderfield: (s) => {
    s.look({ drift: [0, 0.1, 1.45, 0], keyPower: 1.6 });
    s.ground({ at: [0, 0.1], glow: 1, spread: 0.72, planes: 0.3 });
    const hot = ['#8f1626', '#e8481a', '#ff9426', '#ffe08a'];
    const deep = ['#3f0a2a', '#7f1426', '#c4341e', '#ee6a20'];
    /** A tongue of fire standing on the circle: angle on it (0 is nearest), width, height. */
    const tongue = (deg, w, h, seed, colors, lean = 0) => {
      const [x, z] = [Math.sin(deg / 57.3) * 0.68, Math.cos(deg / 57.3) * 0.68];
      return put(flame(w, h, { seed, licks: 1.6, body: 0.24, sway: 0.5, colors }), { p: [x, -0.32 - z * 0.52, z * 0.8], r: [0, 0, lean] });
    };
    s.add(tongue(180, 0.9, 1.5, 4, deep), tongue(142, 0.74, 1.24, 9, deep, -5), tongue(218, 0.74, 1.3, 14, deep, 5), tongue(168, 0.6, 1.12, 21, hot, -2), tongue(203, 0.5, 0.92, 8, hot, 3), tongue(120, 0.46, 0.86, 17, hot, -8), tongue(240, 0.46, 0.8, 27, hot, 8));
    s.add(put(group(
      put(lit(lathe([[0, 0], [0.84, 0.001]], 18), '#ff7a14', 1.7, 0.04), { p: [0, -0.04, 0] }),
      solid(paving([[0.27, 5], [0.58, 7], [0.92, 11]], ['#1c1224', '#251629', '#170e20'], { gap: 0.04, lift: 0.02, rand: s.rand, tip: '#4a2e40' }), stone()),
    ), { p: [0, -0.32, 0], r: [34, 0, 0] }));
    s.add(tongue(78, 0.34, 0.6, 31, hot, -10), tongue(284, 0.34, 0.66, 37, hot, 10), tongue(38, 0.24, 0.36, 41, hot, -6), tongue(322, 0.26, 0.4, 47, hot, 6));
    s.lamp([0, 0.05, 0.1], '#ff7a2c', 3.5, 1.8);
    s.add(sparks(5, (t, r) => [-0.72 + t * 1.75, 0.5 + r() * 0.3, 82 + r() * 16, 0.017], { rand: s.rand, color: '#ffa040', power: 2 }));
  },
  arcLightning: (s) => {
    s.look({ drift: [0, 0, -0.95, 0], keyPower: 2.8 });
    s.ground({ at: [0, 0.08], glow: 1.1, spread: 0.7, streak: 0.5, angle: -55, planes: 0.6 });
    // A standing stone, split along the way of the bolt.
    const rock = part(rough(slab([[-0.52, -1.0], [0.52, -1.0], [0.54, 0.0], [0.44, 0.46], [0.12, 0.64], [-0.32, 0.54], [-0.52, 0.1]], 0.46, 0.1), 0.025, 3), '#1a1238', { tip: '#6f5c9c', vary: 0.16 });
    const n = [Math.sin(0.95), Math.cos(0.95), 0];
    s.add(put(solid(cut(rock, n, 0.02), stone()), { p: [0.26, 0.16, -0.1], r: [0, -12, -12] }), put(solid(cut(rock, n.map((x) => -x), 0.02), stone()), { p: [-0.2, -0.05, -0.1], r: [0, -12, 8] }));
    const zig = (k) => [[-0.6, 1.1], [-0.6 + 0.38 * k, 1.1], [-0.14 + 0.06 * k, 0.36], [0.08 + 0.05 * k, 0.4], [0.14 + 0.06 * k, -0.12], [0.32 + 0.06 * k, -0.08], [0.56, -0.36 - 0.52 * k], [0.16 - 0.2 * k, -0.14 - 0.1 * k], [-0.02 - 0.17 * k, -0.2 - 0.09 * k], [-0.04 - 0.16 * k, 0.24 - 0.12 * k], [-0.28 - 0.14 * k, 0.18 - 0.12 * k]];
    s.add(put(lit(slab(zig(1), 0.2, 0.07), '#ffae1a', 1.6, 0.14), { p: [0, 0.02, 0.4], r: [0, 8, 0] }));
    s.add(put(lit(slab(zig(0.42).map(([x, y]) => [x + 0.02, y]), 0.02, 0.005), '#fff0a8', 2.2, 0.5), { p: [-0.02, 0.02, 0.56], r: [0, 8, 0] }));
    for (const [from, to] of [[[0.24, 0.12], [0.88, 0.3]], [[-0.24, 0.02], [-0.86, -0.22]]]) s.add(put(bolt(from, to, { wide: 0.055, color: '#ffae2a', power: 2, jag: 0.09, rand: s.rand, n: 5, forks: 1 }), { p: [0, 0, 0.35] }));
    s.add(put(halo(0.8, { color: '#ffa02a', power: 0.5 }), { p: [0, 0.05, 0.3] }));
    s.lamp([0.05, 0.05, 0.5], '#ffb83a', 4.5, 1.3);
  },
  kindling: (s) => {
    s.look({ drift: [0, 0.1, 1.4, 0], keyPower: 3 });
    s.ground({ at: [0, 0.06], glow: 1.1, spread: 0.6, planes: 0.25 });
    const stick = (deg, h, w, lean = 1) => {
      const [x, z] = [Math.sin(deg / 57.3), Math.cos(deg / 57.3)];
      const [foot, head] = [[x * 0.84, -0.66, z * 0.5], [-x * 0.22 * lean, h * 1.18, -z * 0.12]];
      return [part(tube([foot, foot.map((q, i) => (q + head[i]) / 2 + (i ? 0 : 0.02)), head], (t) => w * (1.15 - t * 0.3), { sides: 6, steps: 5 }), '#3a1d22', { tip: '#a8704a', vary: 0.16, ao: 0.1 })];
    };
    const fire = (x, y, z, w, h, seed, colors) => put(flame(w, h, { seed, licks: 2.2, body: 0.22, sway: 0.5, colors }), { p: [x, y, z] });
    s.add(fire(0, -0.56, -0.16, 1.12, 1.86, 7, ['#6d1426', '#c43a1c', '#f0761e', '#ffb04a']));
    s.add(solid([stick(168, 0.46, 0.09), stick(-128, 0.4, 0.1), stick(120, 0.5, 0.1)], bark()));
    s.add(fire(0, -0.56, 0.06, 0.72, 1.5, 12, ['#c4341e', '#ff8a24', '#ffb84a', '#ffe9a0']));
    s.add(solid([stick(-62, 0.52, 0.105), stick(58, 0.44, 0.11), stick(4, 0.3, 0.085)], bark()));
    s.lamp([0, -0.12, 0.15], '#ff8a3a', 4, 1.5);
  },
  starfall: (s) => {
    s.look({ drift: [0, 0, 0.8, 0], keyPower: 3 });
    s.ground({ at: [-0.15, -0.05], glow: 1, spread: 0.7, streak: 0.7, angle: 48, planes: 0.6 });
    const five = (r) => slab(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 + Math.PI / 2; const l = r * (i % 2 ? 0.48 : 1); return [Math.cos(a) * l, Math.sin(a) * l]; }), r * 0.5, r * 0.18);
    const deep = ['#3a0f3a', '#8a1f4a', '#d85a2a', '#ffb04a'];
    const hot = ['#a82a3a', '#f0852a', '#ffc24a', '#fff0b4'];
    const fall = (x, y, r, turn, seed) => s.add(
      put(flame(r * 2.3, r * 4.6, { seed, licks: 1.8, body: 0.3, sway: 0.25, colors: deep }), { p: [x - r * 0.45, y - r * 0.45, -0.3], r: [0, 0, -44] }),
      put(flame(r * 1.5, r * 3.4, { seed: seed + 3, licks: 1.5, body: 0.32, sway: 0.25, colors: hot }), { p: [x - r * 0.3, y - r * 0.3, -0.2], r: [0, 0, -45] }),
      put(group(lit(five(r), '#ffae1a', 1.55, 0.16), put(lit(five(r * 0.5), '#fff0b0', 2, 0.5), { p: [0, 0, r * 0.14] })), { p: [x, y, 0.1], r: [-20, 26, turn] }),
    );
    fall(0.52, 0.5, 0.17, 20, 5);
    fall(-0.52, 0.58, 0.15, -12, 9);
    fall(-0.2, -0.1, 0.5, 14, 14);
    s.add(put(halo(0.7, { color: '#ffb84a', power: 0.5 }), { p: [-0.2, -0.14, 0.4] }));
  },
  surge: (s) => {
    s.look({ drift: [0, 0, 0, 2], keyPower: 3 });
    s.ground({ at: [0, 0.12], glow: 1.1, spread: 0.6, planes: 0.3 });
    // A broad cut stone in bronze claws, and the charge that jumps from one to the other.
    const [heart, rose, night, c] = [new THREE.Color('#ffe0f4'), new THREE.Color('#e02a94'), new THREE.Color('#4a1090'), new THREE.Color()];
    const glow = (x, y) => { const d = Math.hypot(x * 0.8, (y - 0.02) * 1.25); return d < 0.3 ? c.lerpColors(heart, rose, d / 0.3) : c.lerpColors(rose, night, THREE.MathUtils.clamp((d - 0.3) / 0.35, 0, 1)); };
    s.add(put(group(
      solid(part(lathe([[0, -0.56], [0.3, -0.27], [0.68, 0.08], [0.66, 0.18], [0.5, 0.3], [0.38, 0.37], [0, 0.38]], 8).rotateY(0.2), glow, { vary: 0.3, ao: 0 }), jewel({ inner: '#ff9ae0', innerPower: 0.8, innerEdge: 1.1 })),
      solid([
        ...[-82, 82].map((deg) => { const a = deg / 57.3; const at = (r, y) => [Math.sin(a) * r, y, Math.cos(a) * r]; return part(tube([at(0.1, -0.72), at(0.5, -0.5), at(0.78, -0.08), at(0.76, 0.2), at(0.6, 0.3)], (t) => 0.11 * (1 - t * 0.55), { sides: 6, steps: 12 }), '#6a3020', { tip: '#f0b070', ao: 0.1 }); }),
        part(lathe([[0, -0.94], [0.36, -0.92], [0.38, -0.84], [0.2, -0.76], [0.18, -0.66], [0, -0.6]], 8), '#6a3020', { tip: '#e0a060' }),
      ], gold()),
    ), { p: [0, 0.02, 0], r: [14, 0, 0], s: 1.04 }));
    const arc = [[-0.75, 0.3], [-0.58, 0.6], [-0.46, 0.55], [-0.24, 0.8], [-0.2, 0.67], [0.12, 0.78], [0.18, 0.63], [0.36, 0.7], [0.5, 0.52], [0.56, 0.56], [0.75, 0.3]];
    const line = (w) => slab([...arc.map(([x, y], i) => [x, y + w * (i % 10 ? 1 : 0.2)]), ...arc.map(([x, y], i) => [x, y - w * (i % 10 ? 1 : 0.2)]).reverse()], 0.02, 0.003);
    s.add(put(lit(line(0.055), '#c05cff', 1.8, 0.2), { p: [0, 0, 0.4] }), put(lit(line(0.026), '#ffe4ff', 2.4, 0.6), { p: [0, 0, 0.42] }));
    s.add(put(lit(lathe([[0, -0.3], [0.21, 0.03], [0.13, 0.13], [0, 0.14]], 8).rotateY(0.2), '#ffa8e4', 2.2, 0.55), { p: [0, 0.0, 0.62], r: [14, 0, 0] }), put(halo(0.5, { color: '#ff7ad0', power: 0.9 }), { p: [0, 0.03, 0.84] }));
    s.lamp([0, 0.6, 0.5], '#d48aff', 2, 1);
  },
  cataclysm: (s) => {
    s.look({ drift: [0, 0, 1.55, 0], keyPower: 2.2 });
    s.ground({ at: [0, -0.3], glow: 1, spread: 0.8, streak: 0.7, angle: 90, planes: 0.7 });
    const deep = ['#3f0a2a', '#8f1626', '#c4341e', '#e8641e'];
    const hot = ['#8f1626', '#e8481a', '#ff9426', '#ffd870'];
    const fire = (x, y, z, w, h, turn, seed, colors) => s.add(put(flame(w, h, { seed, licks: 2.2, body: 0.4, sway: 0.4, colors }), { p: [x, y, z], r: [0, 0, turn] }));
    // Fire breaks on its belly and streams up on both sides.
    fire(0, -0.98, -0.75, 2.3, 2.1, 0, 5, deep);
    fire(-0.3, -0.86, -0.7, 1.3, 1.95, 9, 9, hot);
    fire(0.3, -0.86, -0.7, 1.3, 1.85, -9, 12, hot);
    fire(0, -0.84, -0.66, 1.5, 1.5, 0, 17, ['#e8481a', '#ff8a24', '#ffb440', '#ffe08a']);
    // A mountain, not a ball: long, uneven, and glowing where it meets the air.
    const [cold, red, c] = [new THREE.Color('#2c1828'), new THREE.Color('#e0481a'), new THREE.Color()];
    const heat = (x, y) => c.lerpColors(cold, red, THREE.MathUtils.smoothstep(-y, 0.12, 0.66) * 0.9);
    s.add(put(group(
      lit(rough(ico(0.53, 2), 0.02, 4), '#ff8a1c', 1.9, 0.16),
      solid(crust(25, 0.62, { gap: 0.12, thick: 0.22, rand: s.rand }).map((g, i) => part(rough(g.scale(1 + (i % 3) * 0.05, 1 + (i % 3) * 0.05, 1 + (i % 3) * 0.05), 0.035, i + 1), heat, { vary: 0.24, ao: 0.1 })), stone({ bump: 1.2 })),
    ), { p: [0, -0.02, 0], r: [6, 64, 12], s: 0.94 }));
    // Splinters stay behind on its way down.
    s.add(solid([[-0.52, 0.66, 0.13, 3], [0.46, 0.74, 0.1, 8], [0.68, 0.42, 0.075, 5]].map(([x, y, r, seed]) => part(rough(ico(r, 1), r * 0.25, seed), '#7a2418', { p: [x, y, 0], s: [0.85, 1.2, 0.9], r: [0, 0, seed], tip: '#3a2034', vary: 0.2, ao: 0 })), stone()));

    s.lamp([0, -0.75, 0.6], '#ff7a2c', 6, 1.7);
    s.add(put(halo(0.8, { color: '#ff7a2c', power: 0.7 }), { p: [0, -0.66, 0.75] }));
  },
  frostNova: (s) => {
    s.look({ drift: [0, -0.1, 0, 1], keyPower: 2.3 });
    s.ground({ at: [0, -0.02], glow: 1.3, spread: 0.7, planes: 0.4 });
    // Ice breaks out of the ground in a circle, the far side tall, the near side leaning towards the viewer.
    const spike = (deg, r, l, w, out) => {
      const a = deg / 57.3;
      return part(crystal(w, l, { seg: 5, shoulder: 0.36, foot: 0.7 }).rotateX(out), '#0a2a98', { p: [Math.sin(a) * r, -0.06, Math.cos(a) * r], r: [0, a, 0], tip: '#8fdcff', vary: 0.34, ao: 0 });
    };
    const circle = (n, turn, r, l, w, out) => Array.from({ length: n }, (_, i) => spike(turn + (i * 360) / n + (s.rand() - 0.5) * 10, r, l * (0.82 + s.rand() * 0.36), w, out + (s.rand() - 0.5) * 0.12));
    s.add(put(group(
      put(ring(0.36, 0.05, { color: '#bfeaff', power: 1.6 }), { p: [0, 0.03, 0], r: [-90, 0, 0] }),
      put(lit(lathe([[0, 0], [0.5, 0.001]], 16), '#4fb4ff', 1.1, 0.1), { p: [0, -0.02, 0] }),
      solid([circle(11, 16, 0.62, 0.86, 0.15, 0.78), circle(8, 0, 0.5, 0.5, 0.11, 0.42)], ice()),
    ), { p: [0, -0.14, 0], r: [42, 0, 0], s: 0.8 }));
    s.lamp([0, 0.05, 0.25], '#9fe0ff', 4, 1.3);
    s.add(put(burst({ n: 11, inner: 0.13, outer: 0.5, color: '#bfecff', power: 2.2, seed: 6 }), { p: [0, 0.0, 0.25] }), put(halo(0.5, { color: '#9fe0ff', power: 0.8 }), { p: [0, 0, 0.4] }));
  },
  manaWard: (s) => {
    s.look({ drift: [0, 0, 0, 2], keyPower: 3 });
    s.ground({ at: [0.05, 0.05], glow: 1.1, spread: 0.7, planes: 0.4 });
    const corner = (i, r) => [Math.sin((i * Math.PI) / 3) * r, Math.cos((i * Math.PI) / 3) * r];
    // Six panes lean towards the middle like the lid of a jewel case; the drop of mana sits where they meet.
    const pane = (i) => {
      const [a, b] = [corner(i, 0.74), corner(i + 1, 0.74)];
      const [c, d] = [corner(i + 1, 0.27), corner(i, 0.27)];
      const layer = (k, z0, z1) => { const m = [a, b, c, d].reduce(([x, y], q) => [x + q[0] / 4, y + q[1] / 4], [0, 0]); return [[a, z0], [b, z0], [c, z1], [d, z1]].map(([[x, y], z]) => [m[0] + (x - m[0]) * k, m[1] + (y - m[1]) * k, z]); };
      return part(loft([layer(0.94, -0.06, 0.12), layer(0.94, 0.0, 0.18), layer(0.8, 0.05, 0.23)]), ['#0f5c70', '#148078', '#0c4a78'][i % 3], { tip: ['#54d4c4', '#8cf0d8', '#3cb4d0'][i % 3], vary: 0.1, ao: 0 });
    };
    s.add(put(group(
      solid(Array.from({ length: 6 }, (_, i) => pane(i)), jewel({ inner: '#7ff0e0', innerPower: 0.55, innerEdge: 1.2 })),
      solid([
        part(tube(Array.from({ length: 6 }, (_, i) => [...corner(i, 0.8), 0]), 0.075, { closed: true, steps: 6, sides: 6 }), '#5a7a96', { tip: '#d8f0f4' }),
        ...Array.from({ length: 6 }, (_, i) => part(octa(0.13), '#8fb0c0', { p: [...corner(i, 0.82), 0.02], tip: '#e8fbfa' })),
        part(torus(0.29, 0.05, 12), '#6a8aa4', { p: [0, 0, 0.18], tip: '#e0f6f6' }),
      ], steel()),
      put(lit(lathe([[0, -0.2], [0.13, -0.16], [0.19, -0.05], [0.16, 0.06], [0.07, 0.2], [0, 0.32]], 8), '#5ab8ff', 1.5, 0.3), { p: [0, -0.02, 0.26] }),
    ), { p: [0, 0.03, 0], r: [-4, 26, 0], s: 1 }));
    s.lamp([0.1, 0, 0.8], '#7fd0ff', 2.4, 1);
    s.add(put(halo(0.4, { color: '#6fc4ff', power: 0.7 }), { p: [0.12, 0.02, 0.6] }));
  },
  icelance: (s) => {
    s.look({ drift: [0, 0, 0.78, 0], keyPower: 2.8 });
    s.ground({ at: [0.25, 0.25], glow: 1, spread: 0.7, streak: 0.9, angle: 45, planes: 0.8 });
    const [deep, pale, c] = [new THREE.Color('#0838b8'), new THREE.Color('#e0faff'), new THREE.Color()];
    const heart = (x, y) => c.lerpColors(deep, pale, THREE.MathUtils.clamp((Math.abs(x) / 0.21) ** 1.8 * 0.95 + Math.max(0, y - 0.7) * 1.1, 0, 1));
    // Young crystals sprout from its neck, all of them pointing the way it flies.
    const sprout = (x, y, l, w, lean) => part(crystal(w, l, { seg: 5, shoulder: 0.45 }), '#1450c8', { p: [x, y, 0.05], r: [0.12, 0, lean], tip: '#e0faff', vary: 0.24, ao: 0 });
    s.add(put(solid([
      part(blade([[-1.36, -0.035, 0.03], [-0.6, -0.075, 0.07], [-0.34, -0.085, 0.085], [-0.24, -0.2, 0.16], [0.02, -0.24, 0.22], [0.12, -0.19, 0.22], [0.52, -0.17, 0.13], [0.6, -0.12, 0.13], [1.18, 0, 0.01]], 0.32, 0.24), heart, { vary: 0.16, ao: 0 }),
      sprout(-0.06, -0.34, 0.66, 0.1, 0.5), sprout(0.06, -0.38, 0.54, 0.09, -0.56), sprout(-0.03, -0.56, 0.36, 0.07, 0.72), sprout(0.03, -0.62, 0.3, 0.06, -0.8),
    ], ice({ innerPower: 2.2 })), { p: [-0.02, -0.02, 0.1], r: [0, 16, -45], s: 1.06 }));
    for (const [off, from, to] of [[0.34, -1.2, -0.3], [-0.34, -1.15, -0.35]]) s.add(band([[from, 0], [(from + to) / 2, 0], [to, 0]].map(([l]) => [(l - off) * 0.7, (l + off) * 0.7, -0.2]), { wide: (t) => 0.06 * t, color: '#8fdcff', power: 1.2, fade: [0.7, 0.04] }));
    s.lamp([0.66, 0.66, 0.6], '#d8f6ff', 2, 1);
    s.add(put(halo(0.4, { color: '#2f9cff', power: 1.2 }), { p: [0.74, 0.76, 0] }));
  },
  spellweave: (s) => {
    const WAY = 45;
    s.look({ drift: [0, 0, (90 + WAY) / 57.3, 0], keyPower: 3 });
    s.ground({ at: [-0.1, 0.1], glow: 1.15, spread: 0.7, streak: 0.6, angle: 90 + WAY, planes: 0.4 });
    // Three spells plaited into one; +Y is the way they run, to where they become a single light.
    const [white, c] = [new THREE.Color('#ffffff'), new THREE.Color()];
    const strand = (k, low, tip) => {
      const [dark, light] = [new THREE.Color(low), new THREE.Color(tip)];
      const points = Array.from({ length: 48 }, (_, i) => {
        const y = -1.6 + (i / 47) * 2.62;
        const a = (y * 0.72 + 0.1 + k / 3) * Math.PI * 2;
        const far = (0.34 + 0.16 * THREE.MathUtils.smoothstep(-y, 0.5, 1.5)) * (1 - THREE.MathUtils.smoothstep(y, 0.42, 1.02)) * (1 - 0.42 * Math.exp(-((y / 0.2) ** 2)));
        return [Math.sin(a) * far, y, Math.sin(a * 2) * 0.13];
      });
      // All three pale towards the end, where they are one.
      return part(tube(points, (t) => 0.115 * (1 - 0.6 * Math.max(0, t - 0.7) / 0.3), { sides: 8, steps: 70 }), (x, y) => c.lerpColors(dark, light, THREE.MathUtils.clamp(0.6 + y * 0.3 + x * 0.4, 0, 1)).lerp(white, THREE.MathUtils.smoothstep(y, 0.35, 0.9)), { vary: 0.12, ao: 0 });
    };
    s.add(put(group(
      solid(strand(0, '#0a5ac0', '#7fe4ff'), jewel({ inner: '#8fe0ff', innerPower: 1.5, innerEdge: 1.4 })),
      solid(strand(1, '#4a1cb8', '#c08aff'), jewel({ inner: '#b48aff', innerPower: 1.5, innerEdge: 1.4 })),
      solid(strand(2, '#7f8fd0', '#ffffff'), jewel({ inner: '#ffffff', innerPower: 1.0, innerEdge: 1.4 })),
      solid(part(lathe([[0.3, -0.11], [0.37, -0.09], [0.38, 0.09], [0.31, 0.11], [0.28, 0.0], [0.3, -0.11]], 14), '#5a6a94', { p: [0, -0.02, 0], tip: '#eef4ff' }), steel()),
      put(lit(lathe([[0, -0.2], [0.1, -0.08], [0.13, 0.04], [0.08, 0.18], [0, 0.4]], 10), '#dcecff', 2.6, 0.6), { p: [0, 0.9, 0.05] }),
    ), { p: [0.1, -0.08, 0.1], r: [0, 0, WAY], s: 0.98 }));
    s.add(put(halo(0.5, { color: '#a8c4ff', power: 1.2 }), { p: [-0.58, 0.6, 0.4] }));
    s.lamp([-0.6, 0.6, 0.6], '#d0e0ff', 2, 1);
  },
  coldSnap: (s) => {
    s.look({ drift: [0, 0, 1.55, 0], keyPower: 3 });
    s.ground({ at: [0, 0.1], glow: 1.1, spread: 0.7, planes: 0.3 });
    const icicle = (x, z, w, l, seed) => part(rough(lathe([[0, -l], [w * 0.32, -l * 0.66], [w * 0.62, -l * 0.34], [w * 0.8, -l * 0.3], [w, 0], [0, 0.02]], 6), 0.012, seed), '#e0faff', { p: [x, 0.52, z], tip: '#1560b8', vary: 0.22, ao: 0 });
    const long = icicle(0.03, 0.12, 0.2, 1.34, 3);
    const n = [0.34, 0.94, 0];
    s.add(solid([icicle(-0.56, 0, 0.13, 0.56, 1), icicle(-0.31, 0.06, 0.15, 0.86, 2), icicle(0.36, 0.05, 0.15, 0.7, 4), icicle(0.6, 0, 0.12, 0.44, 5), ...cut(long, n, -0.08)], ice()));
    s.add(put(solid(cut(long, n.map((x) => -x), 0.08), ice()), { p: [0.05, -0.09, 0.02], r: [0, 0, -7] }));
    s.add(solid(Array.from({ length: 7 }, (_, i) => part(rough(ico(0.2, 1), 0.03, i + 5), '#6f9cc8', { p: [-0.62 + i * 0.207, 0.6 + (i % 2) * 0.05, 0.04], s: [1.1, 0.72, 1.1], tip: '#f4fdff', vary: 0.06 })), stone({ inner: '#bfeaff', innerPower: 0.2, bump: 0.4 })));
    // Cold light stands in the break.
    s.add(put(lit(slab([[-0.17, -0.02], [0.14, -0.12], [0.13, -0.04], [-0.17, 0.07]], 0.12, 0.02), '#7ff0ff', 1.9, 0.4), { p: [0.05, 0.02, 0.0] }), put(halo(0.34, { color: '#5fe4ff', power: 0.8 }), { p: [0.04, 0, 0.3] }));
    s.lamp([0.05, -0.05, 0.4], '#8ff0ff', 1.8, 0.8);
  },
  blizzard: (s) => {
    s.look({ drift: [0, 0, 0.7, 0], keyPower: 2.8 });
    s.ground({ at: [0.05, 0.0], glow: 1.0, spread: 0.55, streak: 1, angle: 40, planes: 0.6 });
    // Everything comes from one side: three gusts, and the ice they carry, points ahead.
    const gust = (points, w, z, o) => { const at = points.map(([x, y]) => [x, y, z]); const m = slash(at, { tear: 0.34, ...o }); m.geometry = strip(at, (t) => w * (0.25 + 0.75 * t) * (1 - THREE.MathUtils.smoothstep(t, 0.8, 1)) ** 0.7); return m; };
    const [deep, pale, c] = [new THREE.Color('#0a3cc0'), new THREE.Color('#e4fbff'), new THREE.Color()];
    const shard = (x, y, z, l, w, turn, seed) => put(solid(part(lathe([[0, 0], [w * 0.5, l * 0.08], [w, l * 0.34], [0, l]], 5).rotateY(seed), (px, py) => c.lerpColors(deep, pale, THREE.MathUtils.clamp(0.35 - (px / w) * 0.5 + (py / l - 0.4) * 0.9, 0, 1)), { vary: 0.3, ao: 0 }), ice({ innerPower: 1.8 })), { p: [x, y, z], r: [0, 0, 180 - turn] });
    s.add(gust([[1.2, 1.1], [0.5, 0.86], [-0.2, 0.52], [-1.0, -0.06]], 0.25, -0.4, { color: '#8cc4f6', dark: '#1f64ac', power: 0.8, seed: 3 }));
    s.add(shard(0.3, 0.9, -0.2, 0.72, 0.13, 55, 4), shard(-0.42, 0.62, -0.1, 0.5, 0.1, 53, 5));
    s.add(gust([[1.25, 0.62], [0.6, 0.36], [-0.1, -0.04], [-0.98, -0.7]], 0.31, 0.1, { color: '#d4ecff', dark: '#3a8ad4', power: 1.3, seed: 7 }));
    s.add(shard(0.62, 0.42, 0.3, 1.36, 0.25, 53, 1));
    s.add(gust([[1.25, -0.24], [0.75, -0.4], [0.2, -0.7], [-0.3, -1.12]], 0.26, 0.35, { color: '#b4dcff', dark: '#2f7ac0', power: 1.1, seed: 11 }));
    s.add(shard(0.94, 0.06, 0.45, 0.84, 0.16, 50, 3), shard(-0.3, -0.62, 0.45, 0.46, 0.09, 54, 2));
    s.lamp([-0.3, 0.1, 0.8], '#c4ecff', 1.5, 1.2);
  },
};
