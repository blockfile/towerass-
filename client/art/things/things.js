/** Gold, materials, potions. They are shown down to 20 px: one shape each, two or three facets of light, nothing small. */
import * as THREE from 'three';
import { cyl, glass, gold, group, jewel, lathe, loft, octa, part, put, slab, solid, torus, wood } from '../kit.js';
import { lit, ring } from '../light.js';

/** A window mirrored in something wet or smooth. */
const shine = (o) => put(lit(slab([[-0.09, -0.26], [0.02, -0.3], [0.08, -0.05], [0.1, 0.24], [0.02, 0.27], [-0.05, 0.0]], 0.01, 0.002), '#ffffff', 1.3), o);

/** Glass filled to the brim, a gold collar, a cork. `body` is its profile from below; the last point is the neck. */
function flask(body, [deep, bright, inner], glare) {
  const [w, top] = body.at(-1);
  const level = body.length - 2;
  return group(
    solid(part(lathe([...body.slice(0, level + 1).map(([r, y]) => [r * 0.95, y * 0.97]), [0, body[level][1] * 0.97]], 10), deep, { tip: bright, vary: 0.14, ao: 0 }), jewel({ inner, innerPower: 0.5, bump: 0.1, sky: 0.25 })),
    solid(part(lathe(body, 10), bright, { vary: 0.03, ao: 0 }), glass({ inner: bright, innerPower: 0.3, clear: 0.02, sky: 0.5 })),
    solid(part(lathe([[w, top - 0.1], [w + 0.1, top - 0.07], [w + 0.11, top + 0.06], [w, top + 0.09]], 10), '#b06c10', { tip: '#ffe48a' }), gold()),
    solid(part(lathe([[0, top], [w * 0.86, top], [w * 1.12, top + 0.3], [w * 0.95, top + 0.37], [0, top + 0.37]], 8), '#7a4422', { tip: '#e6b478', vary: 0.12 }), wood()),
    shine(glare),
  );
}

export default {
  gold: (s) => {
    s.look({ fill: 0.94 });
    // The mark of the Tower: a square set on its corner.
    const coin = () => solid([
      part(cyl(0.72, 0.72, 0.2, 14).rotateX(Math.PI / 2), '#d08208', { tip: '#ffd84a', vary: 0.05, ao: 0 }),
      part(torus(0.66, 0.11, 14), '#e08c0c', { p: [0, 0, 0.09], tip: '#fff2a0', vary: 0.05, ao: 0 }),
      part(octa(0.38), '#a85c06', { p: [0, 0, 0.09], s: [0.82, 1.15, 0.45], tip: '#e89a1c', vary: 0.12, ao: 0 }),
    ], gold({ puff: 0.3, tint: 0.08, metal: 0.55, rough: 0.4 }));
    return group(put(coin(), { p: [0.46, -0.36, -0.4], r: [0, 18, -8], s: 0.94 }), put(coin(), { p: [-0.24, 0.16, 0.1], r: [-6, -20, 8] }));
  },

  ember: (s) => {
    s.look({ fill: 0.94, keyPower: 3 });
    const tones = ['#1e0a26', '#3c1030', '#d8340c', '#ffa62c'].map((x) => new THREE.Color(x));
    const c = new THREE.Color();
    /** A crystal in rings, so that its colour can change along it: half width, straight part, tips; `ash` is how far up it is charred. */
    const shard = (w, h, up, down, turn, ash) => {
      const rows = [[0, -h / 2 - down], [w * 0.8, -h / 2]];
      for (let i = 1; i < 6; i++) rows.push([w * (0.8 + 0.2 * (i / 5)), -h / 2 + (h * i) / 5]);
      rows.push([w * 0.52, h / 2 + up * 0.48], [0, h / 2 + up]);
      const burnt = (x, y) => { const t = THREE.MathUtils.clamp((y + 0.09 * Math.sin(x * 9) - ash) / (h / 2 + up - ash) + 0.36, 0, 0.999) * 3; return c.lerpColors(tones[Math.floor(t)], tones[Math.floor(t) + 1], t % 1); };
      return solid(part(lathe(rows, 6).rotateY(turn), burnt, { vary: 0.16, ao: 0 }), jewel({ inner: '#ff5a1a', innerPower: 0.4 }));
    };
    /** A crack from its foot upwards: [x, y, half width]. */
    const crack = (line) => lit(slab([...line.map(([x, y, w]) => [x + w, y - w * 0.4]), ...line.map(([x, y, w]) => [x - w, y + w * 0.4]).reverse()], 0.06, 0.006), '#ffce50', 2, 0.45);
    s.lamp([0.05, -0.1, 1.1], '#ff8a24', 1.3, 0.7);
    return group(
      put(group(
        shard(0.6, 0.8, 0.8, 0.36, Math.PI / 6, -0.1),
        put(group(
          crack([[0.05, -0.74, 0.012], [0.0, -0.58, 0.04], [0.09, -0.44, 0.05], [0.03, -0.27, 0.07], [0.12, -0.1, 0.075], [0.02, 0.08, 0.07], [0.07, 0.24, 0.05], [-0.02, 0.4, 0.035], [0.0, 0.56, 0.008]]),
          crack([[0.1, -0.14, 0.04], [0.21, -0.02, 0.032], [0.2, 0.12, 0.024], [0.28, 0.24, 0.006]]),
          crack([[0.02, -0.3, 0.04], [-0.12, -0.2, 0.034], [-0.15, -0.06, 0.024], [-0.25, 0.04, 0.006]]),
        ), { p: [0, 0, 0.505] }),
      ), { r: [0, 0, 36] }),
      put(shard(0.34, 0.36, 0.44, 0.2, 0.5, -0.06), { p: [0.7, -0.44, 0.22], r: [0, 0, 26] }),
    );
  },

  resin: (s) => {
    s.look({ fill: 0.94 });
    const [deep, edge, heart, c] = ['#04544e', '#1fb89c', '#c8ffe0'].map((x) => new THREE.Color(x)).concat(new THREE.Color());
    // One drop, lit through; what once was said near it still runs in rings inside.
    const through = (x, y) => { const d = Math.hypot(x + 0.02, y + 0.2) / 0.62; return d < 0.55 ? c.lerpColors(heart, edge, d / 0.55) : c.lerpColors(edge, deep, Math.min(1, (d - 0.55) / 0.45)); };
    return put(group(
      solid(part(lathe([[0, -0.82], [0.3, -0.77], [0.55, -0.6], [0.66, -0.32], [0.6, -0.02], [0.42, 0.28], [0.22, 0.58], [0.09, 0.86], [0, 1.06]], 9), through, { vary: 0.12, ao: 0 }), jewel({ inner: '#5cffd0', innerPower: 0.6 })),
      put(ring(0.24, 0.035, { color: '#eafff2', power: 0.8 }), { p: [0, -0.24, 0.67] }),
      put(ring(0.42, 0.03, { color: '#9affdc', power: 0.6 }), { p: [0, -0.24, 0.67] }),
      shine({ p: [-0.32, 0.14, 0.5], r: [-10, -30, -24], s: 0.9 }),
    ), { r: [4, 0, -14] });
  },

  core: (s) => {
    s.look({ fill: 0.92 });
    s.lamp([0.05, 0, 1.35], '#ffb030', 1.1, 0.9);
    // The heart of a guardian: a stone with eight sides in two halves of bronze, and between them what drives it.
    const square = (r, y) => [0, 1, 2, 3].map((i) => { const a = (i * Math.PI) / 2; return [Math.sin(a) * r, y, Math.cos(a) * r]; });
    const [foot, top] = [square(0.98, 0.36), square(0.1, 1.42)].map((ring) => ring.map((p) => new THREE.Vector3(...p)));
    /** Outline of a side, drawn in by `k` and lifted by `out`. */
    const side = (i, k, out) => {
      const q = [foot[i], foot[(i + 1) % 4], top[(i + 1) % 4], top[i]];
      const m = q.reduce((sum, v) => sum.add(v), new THREE.Vector3()).divideScalar(4).lerp(foot[i].clone().add(foot[(i + 1) % 4]).divideScalar(2), 0.25);
      const n = q[1].clone().sub(q[0]).cross(q[3].clone().sub(q[0])).normalize();
      return q.map((v) => v.clone().lerp(m, k).addScaledVector(n, out).toArray());
    };
    const half = [
      part(loft([square(0.8, 0.18), square(0.99, 0.23), square(0.99, 0.36), square(0.11, 1.42), square(0.02, 1.5)]), '#4a2218', { tip: '#9a5a28', vary: 0.06, ao: 0 }),
      ...[0, 1, 2, 3].map((i) => part(loft([side(i, 0.17, 0), side(i, 0.22, 0.08), side(i, 0.3, 0.085)]), '#7a3e1a', { tip: '#eaa850', vary: 0.1, ao: 0 })),
    ];
    const bronze = () => gold({ rough: 0.42, metal: 0.7 });
    const clamp = (x) => part(slab([[-0.1, -0.46], [0.08, -0.42], [0.2, -0.2], [0.2, 0.2], [0.08, 0.42], [-0.1, 0.46], [-0.2, 0.32], [0.0, 0.22], [0.0, -0.22], [-0.2, -0.32]].map(([u, v]) => [u * x, v]), 0.32, 0.06), '#6a3418', { p: [x * 0.92, 0, 0], tip: '#f6b860', ao: 0 });
    return put(group(put(group(
      solid(half, bronze()),
      put(solid(half, bronze()), { r: [180, 0, 0] }),
      lit(loft([square(0.76, -0.3), square(0.82, -0.14), square(0.82, 0.14), square(0.76, 0.3)]), '#ff9a14', 1.9, 0.1),
      lit(loft([square(0.8, -0.13), square(0.89, -0.07), square(0.89, 0.07), square(0.8, 0.13)]), '#ffe488', 2.2, 0.6),
      solid([clamp(-1), clamp(1)], bronze()),
    ), { r: [0, 33, 0] })), { r: [6, 0, -28] });
  },

  health: (s) => {
    s.look({ fill: 0.94 });
    return put(flask([[0, -0.74], [0.3, -0.71], [0.56, -0.52], [0.66, -0.22], [0.6, 0.08], [0.42, 0.3], [0.24, 0.42], [0.21, 0.6]], ['#6e0010', '#f01828', '#ff3a2a'], { p: [-0.3, 0.02, 0.54], r: [-10, -30, -22] }), { r: [10, 0, -13] });
  },

  mana: (s) => {
    s.look({ fill: 0.94 });
    return put(flask([[0, -0.86], [0.5, -0.86], [0.6, -0.76], [0.5, -0.4], [0.34, 0.12], [0.22, 0.46], [0.2, 0.7]], ['#0a1484', '#1c8cff', '#3a9cff'], { p: [-0.17, -0.26, 0.42], r: [-16, -22, -20], s: 0.9 }), { r: [8, 0, 13] });
  },
};
