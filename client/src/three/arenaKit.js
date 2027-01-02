/**
 * Building kit for the 100 arenas.
 *
 * A Site collects everything one floor needs and bakes it into a handful of meshes.
 * Coordinates: the fight happens on a flat disc of radius R at the origin. Angles are measured from the
 * gate on the far side (0 = -Z), growing clockwise seen from above, so ry = -angle makes a prop face the centre.
 * Everything drawn inside the disc stays under 0.02 high, so attack warnings always lie on top of it.
 */
import { compactScene } from '../lib/graphics.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { bake, box, clamp, cone, cyl, ico, lerp, octa, part, rough, seeded, smoothstep, solidMaterial, taper, torus } from './kit.js';
import { cloudGeometry, curve, disposeScene, limb, mist, motes, skyDome, starField, taperRadii } from './sky.js';
import { clad, masonry } from './surfaces.js';
import { softDot } from './textures.js';

export const R = 12;
export const TAU = Math.PI * 2;
export const color = (c) => new THREE.Color(c);
export const mix = (a, b, t) => color(a).lerp(color(b), t);
export const shade = (c, k) => color(c).multiplyScalar(k);
/** Unlit colour for glow parts; above 1 it blooms. */
export const hot = (c, power = 1.6) => {
  const v = shade(c, power);
  return () => v;
};
const LIT = { ao: 0, vary: 0.04 };

/** Tallest thing allowed at depth z: scenery in front of the players must never cover them. */
export const headroom = (z) => (z > 5 ? 1.1 : z > 1 ? lerp(1.1, 5, (5 - z) / 4) : 40);

// ---- flat polygons in (x, z)
const area = (p) => p.reduce((sum, [x, z], i) => sum + x * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * z, 0) / 2;
const centre = (p) => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];

/** The part of a convex polygon on the side of a line that the normal points to. */
function cut(poly, ox, oz, nx, nz) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const da = (a[0] - ox) * nx + (a[1] - oz) * nz;
    const db = (b[0] - ox) * nx + (b[1] - oz) * nz;
    if (da >= 0) out.push(a);
    if (da >= 0 !== db >= 0) {
      const t = da / (da - db);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return out;
}
/** Shrink a convex polygon by d on every side. */
function inset(poly, d) {
  const sign = Math.sign(area(poly));
  let out = poly;
  for (let i = 0; i < poly.length && out.length > 2; i++) {
    const [ax, az] = poly[i];
    const [bx, bz] = poly[(i + 1) % poly.length];
    const len = Math.hypot(bx - ax, bz - az);
    if (len < 1e-4) continue;
    const nx = (-sign * (bz - az)) / len;
    const nz = (sign * (bx - ax)) / len;
    out = cut(out, ax + nx * d, az + nz * d, nx, nz);
  }
  return out;
}
function clipDisc(poly, r) {
  if (poly.every(([x, z]) => Math.hypot(x, z) < r * 0.995)) return poly;
  let out = poly;
  for (let k = 0; k < 72 && out.length > 2; k++) {
    const a = (k / 72) * TAU;
    out = cut(out, Math.cos(a) * r, Math.sin(a) * r, -Math.cos(a), -Math.sin(a));
  }
  return out;
}

/** Triangle soup with colours: the ground is written straight into this. */
export class Tris {
  pos = [];
  col = [];
  tri(a, b, c, ca, cb = ca, cc = ca) {
    this.pos.push(...a, ...b, ...c);
    this.col.push(ca.r, ca.g, ca.b, cb.r, cb.g, cb.b, cc.r, cc.g, cc.b);
  }
  /** Convex polygon at height y, facing up. */
  face(poly, y, tint) {
    const p = area(poly) > 0 ? [...poly].reverse() : poly;
    for (let i = 1; i < p.length - 1; i++) {
      this.tri([p[0][0], y, p[0][1]], [p[i][0], y, p[i][1]], [p[i + 1][0], y, p[i + 1][1]], tint(...p[0]), tint(...p[i]), tint(...p[i + 1]));
    }
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.col), 3));
    return g;
  }
}

// ---- paving patterns: each returns convex polygons that cover the disc
const turn = (x, z, a) => [x * Math.cos(a) - z * Math.sin(a), x * Math.sin(a) + z * Math.cos(a)];

export function voronoi(points, reach) {
  return points.map(([x, z], i) => {
    let cell = [[x - reach, z - reach], [x + reach, z - reach], [x + reach, z + reach], [x - reach, z + reach]];
    points.forEach(([u, v], j) => {
      if (j === i || Math.hypot(u - x, v - z) > reach * 2.4 || cell.length < 3) return;
      cell = cut(cell, (x + u) / 2, (z + v) / 2, x - u, z - v);
    });
    return cell;
  });
}

export const PAVING = {
  rings(rand, { width = 1.5, size = 1.8, hub = 1.1 } = {}) {
    const n0 = 10;
    const out = [Array.from({ length: n0 }, (_, i) => [Math.cos((i / n0) * TAU) * hub, Math.sin((i / n0) * TAU) * hub])];
    const count = Math.round((R - hub) / width);
    const w = (R + 0.15 - hub) / count;
    for (let k = 0; k < count; k++) {
      const r0 = hub + k * w;
      const n = Math.max(8, Math.round((TAU * (r0 + w / 2)) / size));
      const shift = rand() * TAU;
      for (let i = 0; i < n; i++) {
        const a = shift + (i / n) * TAU;
        const b = shift + ((i + 1) / n) * TAU;
        out.push([[Math.cos(a) * r0, Math.sin(a) * r0], [Math.cos(a) * (r0 + w), Math.sin(a) * (r0 + w)], [Math.cos(b) * (r0 + w), Math.sin(b) * (r0 + w)], [Math.cos(b) * r0, Math.sin(b) * r0]]);
      }
    }
    return out;
  },
  courses(rand, { width = 1.5, length = [1.8, 3.4], angle = 0 } = {}) {
    const out = [];
    for (let z = -13; z < 13; z += width) {
      let x = -13 - rand() * 2;
      while (x < 13) {
        const l = length[0] + rand() * (length[1] - length[0]);
        out.push([[x, z], [x + l, z], [x + l, z + width], [x, z + width]].map(([u, v]) => turn(u, v, angle)));
        x += l;
      }
    }
    return out;
  },
  grid(rand, { size = 1.9, angle = 0 } = {}) {
    const out = [];
    const n = Math.ceil(18 / size);
    for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) out.push([[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([u, v]) => turn(u * size, v * size, angle)));
    return out;
  },
  hex(rand, { size = 1.15, angle = 0 } = {}) {
    const out = [];
    const w = Math.sqrt(3) * size;
    for (let j = -9; j <= 9; j++) {
      for (let i = -9; i <= 9; i++) {
        const [x, z] = [(i + (j & 1) / 2) * w, j * 1.5 * size];
        if (Math.hypot(x, z) > R + size) continue;
        out.push(Array.from({ length: 6 }, (_, k) => turn(x + Math.sin((k / 6) * TAU) * size, z + Math.cos((k / 6) * TAU) * size, angle)));
      }
    }
    return out;
  },
  flags(rand, { size = 1.9, jitter = 0.36 } = {}) {
    const pts = [];
    const n = Math.ceil(15 / size);
    for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) pts.push([(i + (j & 1) / 2 + (rand() - 0.5) * 2 * jitter) * size, (j * 0.87 + (rand() - 0.5) * 2 * jitter) * size]);
    return voronoi(pts.filter(([x, z]) => Math.hypot(x, z) < R + size), size * 1.6);
  },
  sunflower(rand, { count = 260 } = {}) {
    const pts = Array.from({ length: count }, (_, i) => {
      const r = (R + 0.8) * Math.sqrt((i + 0.5) / count);
      return [Math.cos(i * 2.39996) * r, Math.sin(i * 2.39996) * r];
    });
    return voronoi(pts, 2);
  },
  herring(rand, { size = 0.95, angle = 0.4 } = {}) {
    const out = [];
    const n = Math.ceil(17 / size);
    for (let x = -n; x < n; x++) {
      for (let y = -n; y < n; y++) {
        const v = (((x - y) % 4) + 4) % 4;
        if (v !== 0 && v !== 3) continue;
        const [w, h] = v === 0 ? [2, 1] : [1, 2];
        out.push([[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(([a, b]) => turn(a * size, b * size, angle)));
      }
    }
    return out;
  },
  triangles(rand, { size = 2.3, angle = 0 } = {}) {
    const out = [];
    const h = size * 0.866;
    for (let j = -8; j < 8; j++) {
      for (let i = -9; i < 9; i++) {
        const o = (j & 1) / 2;
        const at = (a, b) => turn(a * size, b * h, angle);
        const p = [at(i + o, j), at(i + 1 + o, j), at(i + 0.5 + o, j + 1), at(i + 1.5 + o, j + 1)];
        out.push([p[0], p[1], p[2]], [p[1], p[3], p[2]]);
      }
    }
    return out;
  },
};

// ---- inlays: line work set into the floor
const loop = (n, at) => Array.from({ length: n + 1 }, (_, i) => at((i / n) * TAU));
const polar = (r, a) => [Math.sin(a) * r, -Math.cos(a) * r];

/** Each returns { lines: [{ pts, w }], fills: [polygon, ...] }. */
export const INLAY = {
  rings: (s, radii = [4, 7.6, 10.6], w = 0.16) => ({ lines: radii.map((r) => ({ pts: loop(48, (a) => polar(r, a)), w })) }),
  star(s, n = 8, k = 3, r = 9.4) {
    const lines = Array.from({ length: n }, (_, i) => ({ pts: [polar(r, (i / n) * TAU), polar(r, ((i + k) / n) * TAU)], w: 0.15 }));
    return { lines: [...lines, ...INLAY.rings(s, [r, r + 0.55]).lines] };
  },
  compass(s, n = 8, r = 8.2) {
    const fills = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      const long = i % 2 ? r * 0.62 : r;
      for (const side of [-1, 1]) fills.push(Object.assign([polar(0.5, a), polar(r * 0.2, a + (side * Math.PI) / n), polar(long, a)], { k: side > 0 ? 1 : 0.62 }));
    }
    return { fills, lines: INLAY.rings(s, [r + 0.7, r + 1.15], 0.13).lines };
  },
  rose(s, n = 8, r = 9) {
    const lines = Array.from({ length: n }, (_, i) => ({ pts: loop(26, (a) => { const [x, z] = polar(r / 2, a); const c = polar(r / 2, (i / n) * TAU); return [c[0] + x, c[1] + z]; }), w: 0.13 }));
    return { lines: [...lines, ...INLAY.rings(s, [r + 0.6]).lines] };
  },
  spiral(s, arms = 5, twist = 1.5) {
    return { lines: Array.from({ length: arms }, (_, i) => ({ pts: Array.from({ length: 26 }, (_, k) => polar(1.2 + (k / 25) * 9.6, (i / arms) * TAU + (k / 25) * twist * Math.PI)), w: 0.17 })) };
  },
  rays(s, n = 16) {
    const lines = Array.from({ length: n }, (_, i) => ({ pts: [polar(i % 2 ? 5.4 : 3.6, (i / n) * TAU), polar(i % 2 ? 9 : 10.4, (i / n) * TAU)], w: i % 2 ? 0.12 : 0.24 }));
    return { lines: [...lines, ...INLAY.rings(s, [3, 11]).lines] };
  },
  knot(s, n = 6, r = 7.6, amp = 2) {
    const wave = (o) => loop(n * 14, (a) => polar(r + Math.cos(a * n + o) * amp, a));
    return { lines: [{ pts: wave(0), w: 0.2 }, { pts: wave(Math.PI), w: 0.2 }, ...INLAY.rings(s, [2.6]).lines] };
  },
  web(s, n = 12) {
    const lines = Array.from({ length: n }, (_, i) => ({ pts: [polar(0.4, (i / n) * TAU), polar(11.6, (i / n) * TAU)], w: 0.06 }));
    for (let r = 2; r < 11.5; r += 1.55) lines.push({ pts: loop(n, (a) => a).flatMap((a, i) => (i < n ? [polar(r, a), polar(r * 0.93, a + Math.PI / n)] : [polar(r, a)])), w: 0.05 });
    return { lines };
  },
  eye(s) {
    const lid = (k) => Array.from({ length: 25 }, (_, i) => { const x = (i / 24) * 2 - 1; return [x * 9.6, k * (1 - x * x) * 5]; });
    return { lines: [{ pts: lid(1), w: 0.24 }, { pts: lid(-1), w: 0.24 }, ...INLAY.rings(s, [3.6, 3], 0.2).lines, ...INLAY.rings(s, [11]).lines], fills: [[[0, -2.7], [0.65, 0], [0, 2.7], [-0.65, 0]]] };
  },
  /** A crescent moon set in small tiles. Tilted, and laid in courses, so that it reads as flat. */
  crescent(s, r = 8) {
    const tilt = s.pick([-1, 1]) * s.range(0.7, 1);
    const [ix, iz] = polar(r * 0.42, tilt);
    const inner = r * 0.8;
    const inside = ([x, z]) => Math.hypot(x - ix, z - iz) < inner;
    const fills = [];
    const rows = Math.round((r * 0.62) / 0.6);
    const d = (r * 0.62) / rows;
    for (let j = 0; j < rows; j++) {
      const mid = r - (j + 0.5) * d;
      const n = Math.round((TAU * mid) / 0.95);
      for (let i = 0; i < n; i++) {
        const [a, b] = [i + (j % 2) * 0.5, i + (j % 2) * 0.5 + 1].map((k) => (k / n) * TAU);
        const [ga, gr] = [0.025 / mid, 0.025];
        const f = [[mid + d / 2 - gr, a + ga], [mid + d / 2 - gr, b - ga], [mid - d / 2 + gr, b - ga], [mid - d / 2 + gr, a + ga]].map(([q, k]) => polar(q, k));
        const c = polar(mid, (a + b) / 2);
        if (f.some(inside) || s.wear(...c) < 0.24) continue;
        fills.push(Object.assign(f, { k: 0.86 }));
      }
    }
    // The outline: both arcs, from horn to horn.
    const horn = Math.acos((0.42 ** 2 + 1 - 0.8 ** 2) / (2 * 0.42));
    const outer = Array.from({ length: 41 }, (_, k) => polar(r + 0.12, tilt + horn + (k / 40) * (TAU - 2 * horn)));
    const bow = Array.from({ length: 61 }, (_, k) => polar(inner, (k / 60) * TAU)).map(([x, z]) => [x + ix, z + iz]).filter(([x, z]) => Math.hypot(x, z) < r);
    const gap = bow.findIndex((q, k) => k && Math.hypot(q[0] - bow[k - 1][0], q[1] - bow[k - 1][1]) > 1.2);
    const arc = gap > 0 ? [...bow.slice(gap), ...bow.slice(0, gap)] : bow;
    return { fills, lines: [{ pts: outer, w: 0.13 }, { pts: arc, w: 0.13 }, ...INLAY.rings(s, [10.6]).lines] };
  },
  key(s, r = 9.6, n = 18) {
    const pts = [];
    for (let i = 0; i < n; i++) for (const [da, dr] of [[0, 0], [0, 1], [0.7, 1], [0.7, 0.4], [0.35, 0.4], [0.35, 0], [1, 0]]) pts.push(polar(r + dr * 1.1, ((i + da) / n) * TAU));
    return { lines: [{ pts, w: 0.14 }, ...INLAY.rings(s, [r - 0.6, 3.4, 2.9]).lines] };
  },
  crown(s) {
    const pts = [[-5, 3.4], [-6, -3], [-3, 0], [0, -4.6], [3, 0], [6, -3], [5, 3.4], [-5, 3.4]];
    return { lines: [{ pts, w: 0.24 }, { pts: [[-4.8, 2.3], [4.8, 2.3]], w: 0.14 }, ...INLAY.rings(s, [8.6, 9.2]).lines], fills: [-6, 0, 6].map((x) => { const z = x ? -3.7 : -5.4; return [[x, z - 0.55], [x + 0.45, z], [x, z + 0.55], [x - 0.45, z]]; }) };
  },
  lattice(s, step = 3) {
    const lines = [];
    for (let k = -4; k <= 4; k++) for (const a of [0.785, -0.785]) lines.push({ pts: [turn(-12, k * step, a), turn(12, k * step, a)], w: 0.12 });
    return { lines };
  },
  chevrons(s, n = 6) {
    return { lines: Array.from({ length: n }, (_, i) => ({ pts: [[-7.5 + i * 0.5, -5.4 + i * 2.6], [0, -9.4 + i * 2.6], [7.5 - i * 0.5, -5.4 + i * 2.6]], w: 0.24 })) };
  },
  runes(s, n = 14, r = 9.6) {
    const lines = INLAY.rings(s, [r - 1, r + 1]).lines;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      const at = (u, v) => polar(r + v, a + u / r);
      lines.push({ pts: [at(0, -0.6), at(0, 0.6)], w: 0.13 });
      for (let k = 0; k < 2; k++) {
        const y = -0.5 + s.rand();
        const side = s.rand() < 0.5 ? -1 : 1;
        lines.push({ pts: [at(0, y), at(side * 0.45, y + (s.rand() - 0.3) * 0.7)], w: 0.12 });
      }
    }
    return { lines };
  },
  stars(s, links = 5) {
    const lines = [];
    const fills = [];
    for (let i = 0; i < links; i++) {
      let [x, z] = polar(3 + s.rand() * 4.5, (i / links) * TAU + s.rand());
      const pts = [[x, z]];
      for (let k = 0; k < 4; k++) {
        const a = s.rand() * TAU;
        const q = [x + Math.cos(a) * (1.6 + s.rand() * 1.6), z + Math.sin(a) * (1.6 + s.rand() * 1.6)];
        if (Math.hypot(...q) > 10.6) continue;
        [x, z] = q;
        pts.push(q);
      }
      lines.push({ pts, w: 0.05 });
      for (const [u, v] of pts) for (const q of [0.34 + s.rand() * 0.3]) fills.push([[u, v - q], [u + q * 0.28, v], [u, v + q], [u - q * 0.28, v]], [[u - q, v], [u, v - q * 0.28], [u + q, v], [u, v + q * 0.28]]);
    }
    return { lines, fills };
  },
};

// ---- props
/** A prop is built around its own origin, then placed on the site. */
export class Prop {
  solid = [];
  glow = [];
  cloth = [];
  flames = [];
  add(geo, tint, o) {
    const shape = part(geo, tint, o);
    if (o?.finish) shape.userData.finish = o.finish;
    this.solid.push(shape);
    return this;
  }
  lit(geo, tint, power, o) {
    this.glow.push(part(geo, hot(tint, power), { ...LIT, ...o }));
    return this;
  }
  flame(p, size = 1) {
    this.flames.push({ p, size });
    return this;
  }
  merge(other, { at = [0, 0, 0], ry = 0, rx = 0, rz = 0, k = 1 } = {}) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(k, k, k));
    for (const list of ['solid', 'glow', 'cloth']) for (const g of other[list]) this[list].push(g.clone().applyMatrix4(m));
    for (const f of other.flames) this.flames.push({ p: new THREE.Vector3(...f.p).applyMatrix4(m).toArray(), size: f.size * k });
    return this;
  }
}

export class Site {
  constructor(seed) {
    this.rand = seeded(seed * 9973 + 17);
    this.object = new THREE.Group();
    this.viewer = { value: new THREE.Vector3() };
    this.ground = new Tris();
    this.all = new Prop();
    this.ticks = [];
    this.owned = [];
    this.flameColor = '#ffa352';
    this.background = color('#1a1430');
    this.fog = new THREE.Fog('#1a1430', 20, 50);
    const [a, b, c, d] = [0, 0, 0, 0].map(() => this.rand() * 50);
    /** Soft blotches, about 0..1, used to weather the ground. */
    this.stain = (x, z) => 0.5 + 0.3 * Math.sin(x * 0.55 + a + Math.sin(z * 0.43 + b) * 1.6) + 0.2 * Math.sin(z * 1.05 + c + Math.sin(x * 0.9 + d) * 1.2);
  }
  /** Patchy 0..1 noise at the scale of single stones: where inlays have worn away. */
  wear(x, z) {
    return clamp(0.5 + 0.34 * Math.sin(x * 1.3 + z * 0.7 + this.stain(z, x) * 7) + 0.24 * Math.sin(z * 1.9 - x * 0.8 + 2), 0, 1);
  }
  range(a, b) {
    return a + (b - a) * this.rand();
  }
  pick(list) {
    return list[Math.floor(this.rand() * list.length)];
  }
  at(angle, r) {
    return [Math.sin(angle) * r, -Math.cos(angle) * r];
  }
  add(object) {
    this.object.add(object);
    return object;
  }
  tick(fn) {
    this.ticks.push(fn);
  }
  live({ object, update }) {
    this.add(object);
    this.tick(update);
  }
  put(prop, where) {
    this.all.merge(prop, where);
  }
  /** Place a prop that moves: gets its own meshes and is posed by fn(group, time). */
  mover(prop, { at = [0, 0, 0], ry = 0, k = 1 }, fn) {
    const g = new THREE.Group();
    g.position.set(...at);
    g.rotation.y = ry;
    g.scale.setScalar(k);
    if (prop.solid.length) {
      const m = new THREE.Mesh(clad(bake(prop.solid), prop.solid), this.solidMat());
      m.castShadow = m.receiveShadow = true;
      g.add(m);
    }
    if (prop.glow.length) g.add(new THREE.Mesh(bake(prop.glow), this.glowMat()));
    this.add(g);
    this.tick((t) => fn(g, t));
    return g;
  }
  solidMat() {
    return (this._solid ??= masonry(solidMaterial({ roughness: 0.82, metalness: 0.05 }), this.viewer, true));
  }
  glowMat() {
    return (this._glow ??= new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
  }

  /** Visit points around the arena, skipping the gate. fn(x, z, ry, angle, i). */
  around(n, r, fn, { gate = 0.36, jitter = 0.35, near = true } = {}) {
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5 + (this.rand() - 0.5) * 2 * jitter) / n) * TAU - Math.PI;
      if (Math.abs(a) < gate) continue;
      const [x, z] = this.at(a, Array.isArray(r) ? this.range(...r) : r);
      if (!near && z > 1) continue;
      fn(x, z, -a, a, i);
    }
  }

  // ---- ground
  /** Bevelled stones over a dark bed. tint(x, z, i) gives each stone its colour. */
  pave(cells, { tint, gap = 0.05, bevel = 0.045, lift = 0.02, tone = 0.13, stains = 0.3, bed = 0.35, r = R, skip = 0, chips = 0.4, hue = 0.032 }) {
    const base = tint(0, 0, 0);
    this.ground.face(loop(48, (a) => polar(r + 0.3, a)).slice(0, -1), -0.13, () => shade(base, bed));
    cells.forEach((cell, i) => {
      const p = inset(clipDisc(cell, r), gap / 2);
      if (p.length < 3 || Math.abs(area(p)) < 0.06) return;
      const [cx, cz] = centre(p);
      if (skip && this.rand() < skip * smoothstep(Math.hypot(cx, cz), 5, R)) return;
      const c = color(tint(cx, cz, i)).offsetHSL((this.rand() - 0.5) * hue, (this.rand() - 0.5) * 0.06, 0).multiplyScalar(1 + (this.rand() - 0.5) * 2 * tone);
      const shaded = (k) => (x, z) => c.clone().multiplyScalar(k * (1 - stains * this.stain(x, z)) * (1 - 0.22 * smoothstep(Math.hypot(x, z), 8.5, R)));
      const q = area(p) > 0 ? [...p].reverse() : p;
      const y = -this.rand() * lift;
      const size = Math.sqrt(Math.abs(area(q)));
      const k = 1 - Math.min(0.3, (bevel * 2) / size);
      const top = q.map(([x, z]) => [cx + (x - cx) * k, cz + (z - cz) * k]);
      const lit = shaded(1);
      const edge = shaded(1.12);
      const dark = shaded(0.45);
      this.ground.face(top, y, lit);
      const up = (list, h, j) => [list[j][0], h, list[j][1]];
      for (let a = 0; a < q.length; a++) {
        const b = (a + 1) % q.length;
        const [ca, cb] = [edge(...q[a]), edge(...q[b])];
        this.ground.tri(up(q, y - bevel, a), up(q, y - bevel, b), up(top, y, b), ca, cb, cb);
        this.ground.tri(up(q, y - bevel, a), up(top, y, b), up(top, y, a), ca, cb, ca);
        const [da, db] = [dark(...q[a]), dark(...q[b])];
        this.ground.tri(up(q, -0.14, a), up(q, -0.14, b), up(q, y - bevel, b), da, db, db);
        this.ground.tri(up(q, -0.14, a), up(q, y - bevel, b), up(q, y - bevel, a), da, db, da);
      }
      // Age: a broken corner, or a hairline across the stone.
      const worn = shaded(0.62);
      if (size > 0.8 && this.rand() < chips) {
        const a = Math.floor(this.rand() * top.length);
        const [p0, p1, p2] = [top[a], top[(a + 1) % top.length], top[(a + top.length - 1) % top.length]];
        const [u, v] = [this.range(0.08, 0.3), this.range(0.08, 0.3)];
        this.ground.face([p0, [lerp(p0[0], p1[0], u), lerp(p0[1], p1[1], u)], [lerp(p0[0], p2[0], v), lerp(p0[1], p2[1], v)]], y + 0.004, worn);
      }
      if (size > 1.1 && this.rand() < chips * 0.45) {
        const a = Math.floor(this.rand() * top.length);
        const b = (a + Math.floor(top.length / 2)) % top.length;
        const mid = (k0, k1, f) => [lerp(k0[0], k1[0], f), lerp(k0[1], k1[1], f)];
        const from = mid(top[a], top[(a + 1) % top.length], this.range(0.3, 0.7));
        const to = mid(top[b], top[(b + 1) % top.length], this.range(0.3, 0.7));
        const bend = [cx + this.range(-0.16, 0.16) * size, cz + this.range(-0.16, 0.16) * size];
        this.ribbon([from, bend, to], 0.045, 0.02, worn, y + 0.004);
      }
    });
  }

  /** Flat strip that tapers from width w0 to w1: veins, roots under the soil, hairlines. */
  ribbon(pts, w0, w1, tint, y = 0.012) {
    const n = pts.length - 1;
    const sides = pts.map(([x, z], i) => {
      const [a, b] = [pts[Math.max(0, i - 1)], pts[Math.min(n, i + 1)]];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const w = lerp(w0, w1, i / n) / 2;
      return [[x - ((b[1] - a[1]) / len) * w, z + ((b[0] - a[0]) / len) * w], [x + ((b[1] - a[1]) / len) * w, z - ((b[0] - a[0]) / len) * w]];
    });
    for (let i = 0; i < n; i++) this.ground.face([sides[i][0], sides[i][1], sides[i + 1][1], sides[i + 1][0]], y, tint);
  }

  /** Broken line work laid into the paving. */
  inlay({ lines = [], fills = [] }, { tint, missing = 0.14, strength = 1, y = 0.011, width = 1, max = 11.6 }) {
    const weathered = (k) => (x, z) => color(tint).multiplyScalar(k * (1 - 0.35 * this.stain(x, z)));
    for (const f of fills) {
      if (f.some(([x, z]) => Math.hypot(x, z) > max)) continue;
      const k = (f.k ?? 1) * strength * this.range(0.82, 0.96);
      this.ground.face(f, y + 0.001, weathered(k));
    }
    for (const { pts, w } of lines) {
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, az] = pts[i];
        const [bx, bz] = pts[i + 1];
        const len = Math.hypot(bx - ax, bz - az);
        if (len < 0.02) continue;
        const n = Math.max(1, Math.round(len / 0.5));
        const [dx, dz] = [(bx - ax) / len, (bz - az) / len];
        const half = (w * width) / 2;
        for (let k = 0; k < n; k++) {
          const mid = ((k + 0.5) / n) * len;
          if (this.wear(ax + dx * mid, az + dz * mid) < missing * 1.25 || this.rand() < missing * 0.15) continue;
          const g = n > 1 || len > 0.4 ? 0.014 : -0.012;
          const s0 = (k / n) * len + g;
          const s1 = ((k + 1) / n) * len - g;
          const q = [[s0, -half], [s1, -half], [s1, half], [s0, half]].map(([u, v]) => [ax + dx * u - dz * v, az + dz * u + dx * v]);
          if (q.some(([x, z]) => Math.hypot(x, z) > max)) continue;
          this.ground.face(q, y, weathered(strength * this.range(0.85, 1.08)));
        }
      }
    }
  }

  /** Jagged fractures running in from the edge. */
  cracks(n, { tint = '#17131f', length = [3, 6.5], width = 0.1, glow = 0, from = 11.8 } = {}) {
    const target = glow ? (this.glowGround ??= new Tris()) : this.ground;
    const c = glow ? shade(tint, glow) : color(tint);
    const run = (x, z, a, len, w) => {
      const steps = Math.max(3, Math.round(len / 0.7));
      let [px, pz] = [x, z];
      for (let k = 0; k < steps; k++) {
        a += this.range(-0.55, 0.55);
        const l = (len / steps) * this.range(0.7, 1.3);
        const [qx, qz] = [px + Math.cos(a) * l, pz + Math.sin(a) * l];
        const w0 = w * (1 - k / steps);
        const w1 = w * (1 - (k + 1) / steps);
        const [nx, nz] = [-Math.sin(a) / 2, Math.cos(a) / 2];
        if (Math.hypot(qx, qz) < 11.9) target.face([[px + nx * w0, pz + nz * w0], [px - nx * w0, pz - nz * w0], [qx - nx * w1, qz - nz * w1], [qx + nx * w1, qz + nz * w1]], 0.014, () => c);
        if (w > 0.05 && this.rand() < 0.26) run(qx, qz, a + this.pick([-1, 1]) * this.range(0.6, 1.1), len * 0.4, w1 * 0.8);
        [px, pz] = [qx, qz];
      }
    };
    for (let i = 0; i < n; i++) {
      const a = ((i + this.rand()) / n) * TAU;
      run(Math.cos(a) * from, Math.sin(a) * from, a + Math.PI + this.range(-0.5, 0.5), this.range(...length), width);
    }
  }

  /** Faceted land. Flat inside the ring, height(x, z, r) outside it. */
  terrain({ tint, height = () => 0, step = 1.1, bump = 0.05, reach = 30, near = 23, inner = 0, vary = 0.07, dip, deep = false }) {
    const rows = [];
    const h = step * 0.87;
    for (let z = -reach, j = 0; z <= near; z += h, j++) {
      const row = [];
      for (let x = -reach - (j % 2) * step * 0.5; x <= reach + step; x += step) {
        const [px, pz] = [x + this.range(-0.28, 0.28) * step, z + this.range(-0.28, 0.28) * step];
        const r = Math.hypot(px, pz);
        const out = deep ? 1 : smoothstep(r, 12.1, 13.2);
        const sunk = (inner && r < 13 ? -0.07 : 0) - (dip ? 0.09 * (1 - smoothstep(r, dip, dip + 0.9)) : 0);
        row.push([px, sunk - this.rand() * bump * (1 - out) + (out ? height(px, pz, r) * out : 0), pz]);
      }
      rows.push(row);
    }
    const put = (a, b, c) => {
      const [x, y, z] = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
      if (inner && Math.hypot(x, z) < inner) return;
      const k = 1 + (this.rand() - 0.5) * 2 * vary;
      this.ground.tri(a, b, c, color(tint(x, z, y)).offsetHSL((this.rand() - 0.5) * 0.02, 0, 0).multiplyScalar(k * (1 - 0.25 * this.stain(x, z))));
    };
    for (let j = 0; j < rows.length - 1; j++) {
      const [a, b] = [rows[j], rows[j + 1]];
      const odd = j % 2;
      for (let i = 0; i < Math.min(a.length, b.length) - 1; i++) {
        if (odd) {
          put(a[i], b[i], a[i + 1]);
          put(a[i + 1], b[i], b[i + 1]);
        } else {
          put(a[i], b[i], b[i + 1]);
          put(a[i], b[i + 1], a[i + 1]);
        }
      }
    }
  }

  // ---- edges
  /** Low kerb that marks the limit of the fighting floor. */
  kerb({ tint, h = 0.26, w = 0.55, size = 1.5, r = 12.1, missing = 0, gate = 0 }) {
    const n = Math.round((TAU * r) / size);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      if (this.rand() < missing || Math.abs(Math.sin(a / 2)) * 2 < gate) continue;
      const [x, z] = this.at(a, r + w / 2);
      const hh = h * this.range(0.8, 1.15);
      this.all.add(box((TAU * (r + w / 2)) / n - 0.05, hh + 0.3, w * this.range(0.92, 1.05)), shade(tint, this.range(0.85, 1.12)), { p: [x, hh / 2 - 0.15, z], r: [0, -a, this.range(-0.02, 0.02)], ao: 0.4 });
    }
  }

  /** A walkway outside the kerb for columns and statues to stand on; the cliff then starts at its rim. */
  apron({ tint, w = 2.1, gate = 0 }) {
    this.kerb({ tint, r: 12.66, w, h: -0.07, size: 2.1, gate });
    return 12.66 + w - 0.05;
  }

  /** Coursed wall on a circle. top(angle) is its height there; tint is one colour or (angle, y). Keeps clear of the gate and stays low in front. */
  ringWall({ tint, r = 13.1, thick = 0.9, block = 1.7, course = 0.62, top, gate = 0.3, moss }) {
    const n = Math.round((TAU * r) / block);
    const max = 12;
    for (let c = 0; c < max; c++) {
      for (let i = 0; i < n; i++) {
        const a = ((i + (c % 2) / 2) / n) * TAU - Math.PI;
        if (Math.abs(a) < gate) continue;
        const [x, z] = this.at(a, r);
        const limit = Math.min(top(a), headroom(z));
        if ((c + 0.6) * course > limit) continue;
        const loose = (c + 1.6) * course > limit;
        const t = this.range(0.82, 1.14);
        const stone = typeof tint === 'function' ? tint(a, (c + 0.5) * course) : tint;
        this.all.add(box(block * this.range(0.93, 0.98), course * 0.96, thick * this.range(0.9, 1.08)), moss && loose && this.rand() < 0.6 ? mix(stone, moss, 0.55) : shade(stone, t), {
          p: [x, (c + 0.5) * course, z], r: [0, -a + (loose ? this.range(-0.09, 0.09) : 0), loose ? this.range(-0.04, 0.04) : 0], ao: 0.3,
        });
      }
    }
  }

  /** The arena as the top of a rock or masonry stump. */
  cliff({ tint, depth = 9, r = 12.35, spread = 0.86, seg = 44, rows = 5, jag = 0.35 }) {
    const t = new Tris();
    const ring = Array.from({ length: rows + 1 }, (_, j) => Array.from({ length: seg }, (_, i) => {
      const a = (i / seg) * TAU;
      const k = j / rows;
      const rr = r * lerp(1, spread, k ** 0.8) + (j ? this.range(-jag, jag) : 0);
      return [Math.sin(a) * rr, j ? -depth * k + this.range(-jag, jag) * 0.7 : -0.02, -Math.cos(a) * rr];
    }));
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < seg; i++) {
        const n = (i + 1) % seg;
        const c = shade(tint, this.range(0.75, 1.1) * lerp(1, 0.3, j / rows));
        t.tri(ring[j][i], ring[j][n], ring[j + 1][n], c);
        t.tri(ring[j][i], ring[j + 1][n], ring[j + 1][i], shade(c, 0.9));
      }
    }
    // Wind outward whichever way the ring runs.
    const g = t.geometry();
    this.cliffs = [...(this.cliffs ?? []), g];
  }

  /** Pillar of rock under something that stands past the edge of a drop. */
  foot(x, z, tint, w = 1.1, depth = 10) {
    this.all.add(rough(cyl(w, w * 1.35, depth, 7), 0.16, Math.floor(this.rand() * 99)), shade(tint, this.range(0.75, 0.95)), { p: [x, -depth / 2 - 0.05, z], r: [0, this.rand() * 6, 0], ao: 0.5 });
  }
  /** Spur of ground that carries the gate when the arena is surrounded by a drop. */
  ledge(tint, { w = 9, d = 8, depth = 10 } = {}) {
    this.all.add(rough(taper(w, w * 0.8, depth, d, d * 0.7), 0.35, 5), shade(tint, 0.8), { p: [0, -depth / 2 - 0.35, -11.4 - d / 2], ao: 0.6 });
    const n = Math.round(d / 1.3);
    for (let k = 0; k < n; k++) {
      const cuts = Math.round(w / 2);
      for (let q = 0; q < cuts; q++) this.all.add(box(w / cuts - 0.05, 0.4, d / n - 0.05), shade(tint, this.range(0.9, 1.1)), { p: [(q - cuts / 2 + 0.5) * (w / cuts), -0.26 - this.rand() * 0.04, -11.7 - (k + 0.5) * (d / n)], ao: 0.3 });
    }
  }

  rocks(n, r, size, tint, { flat = 0.75, sink = 0.2, gate = 0.34, moss } = {}) {
    this.around(n, r, (x, z, ry, a, i) => {
      const s = Math.min(this.range(...size), headroom(z) / (flat * 1.35));
      const out = Math.max(1, (R + 0.1 + s * 1.3) / Math.hypot(x, z)); // big ones stand further back
      const top = moss && color(moss);
      const stone = shade(tint, this.range(0.82, 1.14));
      this.all.add(rough(ico(1, s > 1.4 ? 1 : 0), 0.2, i * 17 + Math.floor(this.rand() * 999)), top ? (px, py) => (py > s * flat * 0.45 ? top : stone) : stone, {
        p: [x * out, s * (flat - sink) * 0.55, z * out], s: [s * this.range(0.85, 1.25), s * flat, s * this.range(0.85, 1.15)], r: [0, this.rand() * 6, 0], ao: 0.4,
      });
    }, { gate, jitter: 0.45 });
  }

  rubble(x, z, n, spread, size, tint) {
    for (let i = 0; i < n; i++) {
      const a = this.rand() * TAU;
      const d = spread * Math.sqrt(this.rand());
      const [px, pz] = [x + Math.cos(a) * d, z + Math.sin(a) * d];
      const s = size * this.range(0.4, 1.1);
      if (Math.hypot(px, pz) < R + 0.35 + s * 0.7) continue;
      this.all.add(this.rand() < 0.5 ? rough(ico(1), 0.2, i + 3) : box(1.5, 1, 1.2), shade(tint, this.range(0.75, 1.1)), { p: [px, s * 0.35, pz], s, r: [this.rand(), this.rand() * 6, this.rand() * 0.6], ao: 0.4 });
    }
  }

  /** Little blades and tufts, drawn as crossed slivers. */
  tufts(n, r, tints, { h = [0.25, 0.6], width = 0.1 } = {}) {
    for (let i = 0; i < n; i++) {
      const a = this.rand() * TAU;
      const [x, z] = this.at(a, this.range(...r));
      const c = shade(this.pick(tints), this.range(0.8, 1.2));
      for (let k = 0; k < 3; k++) {
        const hh = this.range(...h);
        this.all.add(cone(width, hh, 3), c, { p: [x + this.range(-0.16, 0.16), hh / 2 - 0.02, z + this.range(-0.16, 0.16)], r: [this.range(-0.35, 0.35), this.rand() * 6, this.range(-0.35, 0.35)], s: [1, 1, 0.45], ao: 0.5 });
      }
    }
  }

  // ---- surroundings
  /** Animated faceted water around the arena. */
  water({ y = -0.3, tint = '#16223e', crest = '#3a5a86', wave = 0.14, inner = 11.6, reach = 30, near = 24, rough: roughness = 0.5, opacity = 1 }) {
    const t = new Tris();
    const step = 1.35;
    const [a, b] = [color(tint), color(crest)];
    const wobble = (n) => (Math.abs(Math.sin(n) * 43758.5) % 1) - 0.5;
    const at = (i, j) => [(i + (j & 1) / 2 + wobble(i * 12.9 + j * 78.2) * 0.62) * step, y, (j + wobble(i * 39.3 + j * 11.1) * 0.62) * step * 0.87];
    for (let j = Math.floor(-reach / (step * 0.87)); j < near / (step * 0.87); j++) {
      for (let i = Math.floor(-reach / step); i < reach / step; i++) {
        const p = [at(i, j), at(i + 1, j), at(i + (j & 1), j + 1), at(i + 1 + (j & 1), j + 1)];
        for (const [u, v, w] of j & 1 ? [[p[0], p[2], p[1]], [p[0], at(i, j + 1), p[2]]] : [[p[0], p[2], p[1]], [p[1], p[2], p[3]]]) {
          if (Math.hypot((u[0] + v[0] + w[0]) / 3, (u[2] + v[2] + w[2]) / 3) < inner) continue;
          t.tri(u, v, w, a.clone().lerp(b, this.rand() ** 2 * 0.4));
        }
      }
    }
    const g = t.geometry();
    g.computeVertexNormals();
    const m = solidMaterial({ roughness, metalness: 0, transparent: opacity < 1, opacity });
    const time = { value: 0 };
    m.onBeforeCompile = (s) => {
      s.uniforms.uTime = time;
      s.vertexShader = `uniform float uTime;\n${s.vertexShader}`.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        transformed.y += (sin(position.x * .9 + uTime * .8) * .5 + sin(position.z * 1.3 - uTime * .65 + position.x * .4) * .5) * ${wave.toFixed(3)};`,
      );
    };
    const mesh = new THREE.Mesh(g, m);
    mesh.receiveShadow = true;
    this.add(mesh);
    this.tick((t0) => (time.value = t0));
  }

  /** Water a finger deep on the paving: the stones show through. Each pool is a flat polygon. */
  shallows(pools, { tint = '#0f3f46', opacity = 0.6 } = {}) {
    const t = new Tris();
    for (const p of pools) t.face(p, 0.016, () => color(tint));
    const g = t.geometry();
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, solidMaterial({ roughness: 0.65, metalness: 0, transparent: true, opacity, depthWrite: false }));
    mesh.receiveShadow = true;
    this.add(mesh);
  }
  /** Rings that widen and fade where drops fall. spots: [x, y, z, size]. */
  ripples(spots, { tint = '#8fe8dc', power = 0.5, pace = 0.3 } = {}) {
    const mesh = new THREE.InstancedMesh(new THREE.RingGeometry(0.9, 1, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), spots.length * 2);
    mesh.frustumCulled = false;
    this.add(mesh);
    const [o, c] = [new THREE.Object3D(), color(tint)];
    this.tick((t) => {
      spots.forEach(([x, y, z, size], i) => {
        for (const k of [0, 1]) {
          const u = (t * pace + i * 0.37 + k * 0.3) % 1;
          o.position.set(x, y, z);
          o.scale.setScalar(0.1 + u * size);
          o.updateMatrix();
          mesh.setMatrixAt(i * 2 + k, o.matrix);
          mesh.setColorAt(i * 2 + k, c.clone().multiplyScalar(power * (1 - u) ** 1.5));
        }
      });
      mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
    });
  }
  /** Water that pours down in threads. from: [x, top, z]; low: where it lands. */
  pour(from, low, { tint = '#6fd8cc', power = 0.55, width = 0.7 } = {}) {
    const n = 12;
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false }), from.length * n);
    mesh.frustumCulled = false;
    const threads = from.flatMap((f) => Array.from({ length: n }, () => ({ f, u: this.range(-0.5, 0.5) * width, v: this.range(-0.12, 0.12), l: this.range(0.5, 1.3), p: this.rand(), s: this.range(0.8, 1.2) })));
    threads.forEach((_, i) => mesh.setColorAt(i, shade(tint, power * this.range(0.7, 1.5))));
    this.add(mesh);
    const o = new THREE.Object3D();
    this.tick((t) => {
      threads.forEach(({ f, u, v, l, p, s }, i) => {
        const fall = ((t * s * 1.1 + p) % 1) ** 1.6;
        const a = Math.atan2(f[0], -f[2]);
        const top = lerp(f[1], low, fall);
        const h = Math.min(l * (0.5 + fall), Math.max(0.02, top - low));
        o.position.set(f[0] + Math.cos(a) * u - Math.sin(a) * v, top - h / 2, f[2] + Math.sin(a) * u + Math.cos(a) * v);
        o.rotation.y = -a;
        o.scale.set(0.09, h, 0.05);
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    });
  }

  sky(o, stars) {
    this.add(skyDome(o));
    if (stars) this.add(starField({ count: 700, radius: 230, lowest: -1, ...stars }));
  }
  /** Clouds below the arena, drifting past. */
  clouds(n, { y = [-9, -5], r = [10, 26], size = [2, 4], lit, under, speed = 0.25 }) {
    const g = cloudGeometry(Math.floor(this.rand() * 999), lit, under);
    const m = solidMaterial({ roughness: 1, metalness: 0 });
    const mesh = new THREE.InstancedMesh(g, m, n);
    const items = Array.from({ length: n }, () => ({ a: this.rand() * TAU, r: this.range(...r), y: this.range(...y), s: this.range(...size), ry: this.rand() * 6 }));
    const o = new THREE.Object3D();
    mesh.frustumCulled = false;
    this.add(mesh);
    this.tick((t) => {
      items.forEach((c, i) => {
        const a = c.a + (t * speed * 0.1) / c.s;
        o.position.set(Math.sin(a) * c.r, c.y + Math.sin(t * 0.2 + c.ry) * 0.3, -Math.cos(a) * c.r);
        o.rotation.y = c.ry;
        o.scale.setScalar(c.s);
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    });
  }
  motes(o) {
    this.live(motes({ seed: Math.floor(this.rand() * 999) + 1, ...o }));
  }
  mist(o) {
    this.live(mist({ seed: Math.floor(this.rand() * 999) + 1, arc: [0, TAU], count: 6, ...o }));
  }

  /** hemi: [sky, ground, power], key: [colour, power, position], rim: [colour, power, position]. */
  light({ hemi, key, rim }) {
    this.add(new THREE.HemisphereLight(hemi[0], hemi[1], hemi[2]));
    const sun = new THREE.DirectionalLight(key[0], key[1]);
    sun.position.set(...(key[2] ?? [-3.5, 12, 5])).setLength(30);
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(compactScene() ? 1024 : 2048);
    sun.shadow.normalBias = 0.035;
    sun.shadow.bias = -0.0004;
    Object.assign(sun.shadow.camera, { left: -14.5, right: 14.5, top: 14.5, bottom: -14.5, near: 8, far: 52 });
    this.add(sun);
    if (rim) {
      const back = new THREE.DirectionalLight(rim[0], rim[1]);
      back.position.set(...(rim[2] ?? [5, 5, -9]));
      this.add(back);
    }
  }
  lamp(tint, power, reach, at) {
    const l = new THREE.PointLight(tint, power * 0.42, reach, 1.6);
    l.position.set(...at);
    return this.add(l);
  }
  haze(tint, near = 20, far = 50) {
    this.background = color(tint);
    this.fog = new THREE.Fog(tint, near, far);
  }

  #flames() {
    const list = this.all.flames;
    if (!list.length) return;
    const geo = part(octa(1), '#ffffff', { s: [0.5, 1, 0.5], ao: 0, vary: 0 });
    geo.deleteAttribute('color');
    const mat = new THREE.MeshBasicMaterial({ toneMapped: false });
    const mesh = new THREE.InstancedMesh(geo, mat, list.length * 2);
    mesh.frustumCulled = false;
    const outer = shade(this.flameColor, 1.7);
    const inner = mix(this.flameColor, '#ffffff', 0.55).multiplyScalar(2.2);
    list.forEach((_, i) => {
      mesh.setColorAt(i * 2, outer);
      mesh.setColorAt(i * 2 + 1, inner);
    });
    this.add(mesh);
    const halo = new THREE.BufferGeometry();
    halo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(list.flatMap((f) => [f.p[0], f.p[1] + f.size * 0.3, f.p[2]])), 3));
    this.add(new THREE.Points(halo, new THREE.PointsMaterial({ size: 3.6, map: softDot(), color: shade(this.flameColor, 0.5), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })));
    const o = new THREE.Object3D();
    this.tick((t) => {
      list.forEach((f, i) => {
        const w = Math.sin(t * 9 + i * 2.1) * 0.12 + Math.sin(t * 15.7 + i) * 0.08;
        for (const k of [0, 1]) {
          const h = f.size * (k ? 0.2 : 0.36) * (1 + w * (k ? -0.7 : 1));
          o.position.set(f.p[0] + w * 0.1 * f.size, f.p[1] + h * 0.85, f.p[2]);
          o.rotation.set(w * 0.5, i + t * 0.7, w * 0.6);
          o.scale.set(f.size * (k ? 0.2 : 0.34), h, f.size * (k ? 0.2 : 0.34));
          o.updateMatrix();
          mesh.setMatrixAt(i * 2 + k, o.matrix);
        }
      });
      mesh.instanceMatrix.needsUpdate = true;
    });
  }

  #cloth() {
    if (!this.all.cloth.length) return;
    const g = mergeGeometries(this.all.cloth);
    g.computeVertexNormals();
    const m = solidMaterial({ side: THREE.DoubleSide, roughness: 0.95, metalness: 0 });
    const time = { value: 0 };
    m.onBeforeCompile = (s) => {
      s.uniforms.uTime = time;
      s.vertexShader = `uniform float uTime; attribute float sway;\n${s.vertexShader}`.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        transformed.xz += sway * vec2(sin(uTime * 1.1 + position.y * 1.4 + position.x), cos(uTime * .9 + position.y * 1.7 + position.z)) * .16;`,
      );
    };
    const mesh = new THREE.Mesh(g, m);
    mesh.castShadow = true;
    this.add(mesh);
    this.tick((t) => (time.value = t));
  }

  finish(finishStone) {
    const ground = this.ground.geometry();
    ground.computeVertexNormals();
    const floor = new THREE.Mesh(ground, masonry(solidMaterial({ roughness: this.gloss ?? 0.9, metalness: 0.04 })));
    finishStone?.(floor.material);
    floor.receiveShadow = true;
    this.add(floor);
    if (this.cliffs) {
      const g = mergeGeometries(this.cliffs);
      g.computeVertexNormals();
      this.add(new THREE.Mesh(g, solidMaterial({ side: THREE.DoubleSide, roughness: 1 })));
    }
    if (this.all.solid.length) {
      const m = new THREE.Mesh(clad(bake(this.all.solid), this.all.solid), this.solidMat());
      m.castShadow = m.receiveShadow = true;
      this.add(m);
    }
    if (this.glowGround) this.all.glow.push(this.glowGround.geometry());
    if (this.all.glow.length) this.add(new THREE.Mesh(bake(this.all.glow), this.glowMat()));
    this.#flames();
    this.#cloth();
    const { object, background, fog, ticks } = this;
    const clear = [fog.near, fog.far];
    this.all = this.ground = this.glowGround = null;
    return {
      object, background, fog, viewer: this.viewer,
      /** The fog starts beyond the players however far back the camera stands. */
      update: (time, camera) => {
        for (const fn of ticks) fn(time, camera);
        const back = camera ? Math.max(0, camera.position.y - 10.5) : 0;
        fog.near = clear[0] + back * 1.3;
        fog.far = clear[1] + back * 1.6;
      },
      dispose: () => disposeScene(object),
    };
  }
}

// ---- prop library
const P = () => new Prop();

export function column(s, { h = 5, r = 0.55, tint, sides = 8, broken = false, base = true, cap = true, band }) {
  const p = P();
  if (base) {
    p.add(box(r * 3, 0.32, r * 3), shade(tint, 0.85), { p: [0, 0.16, 0] });
    p.add(cyl(r * 1.15, r * 1.35, 0.26, sides), tint, { p: [0, 0.45, 0] });
  }
  const drums = Math.max(2, Math.round(h / 1.5));
  const dh = (h - 0.5) / drums;
  for (let i = 0; i < drums; i++) {
    const last = broken && i === drums - 1;
    const k = lerp(1.04, 0.86, i / drums);
    p.add(last ? rough(cyl(r * k * 0.7, r * k, dh, sides), r * 0.22, i + 5) : cyl(r * (k - 0.03), r * k, dh * 0.97, sides), shade(tint, s.range(0.9, 1.1)), {
      p: [last ? s.range(-0.06, 0.06) : 0, 0.55 + dh * (i + 0.5), 0], r: [0, s.range(-0.1, 0.1), last ? s.range(-0.1, 0.1) : 0], ao: 0.12,
    });
  }
  if (band) p.add(cyl(r * 1.06, r * 1.06, 0.2, sides), band, { p: [0, h * 0.62, 0] });
  if (!broken && cap) {
    p.add(cyl(r * 1.4, r * 0.9, 0.36, sides), tint, { p: [0, h + 0.2, 0] });
    p.add(box(r * 3, 0.3, r * 3), shade(tint, 1.08), { p: [0, h + 0.52, 0] });
  }
  return p;
}

export function fallenColumn(s, { l = 5, r = 0.5, tint, sides = 8 }) {
  const p = P();
  const n = Math.round(l / 1.3);
  for (let i = 0; i < n; i++) p.add(cyl(r * 0.95, r, (l / n) * 0.93, sides), shade(tint, s.range(0.85, 1.1)), { p: [(i - n / 2 + 0.5) * (l / n), r * 0.82, s.range(-0.12, 0.12)], r: [s.rand(), s.range(-0.07, 0.07), Math.PI / 2], ao: 0.3 });
  return p;
}

/** Masonry gateway. style: round, pointed or flat. keep trims the arch into a ruin. */
export function arch(s, { w = 5.6, h = 5.4, depth = 1.5, pier = 1.2, tint, style = 'round', keep = [0, 1], trim, course = 0.7 }) {
  const p = P();
  const rows = Math.round(h / course);
  for (const side of [-1, 1]) {
    for (let j = 0; j < rows; j++) {
      const wide = pier * (j % 2 ? 1 : 1.12);
      p.add(box(wide * s.range(0.96, 1.03), course * 0.96, depth * s.range(0.94, 1.05)), shade(tint, s.range(0.84, 1.12)), { p: [side * (w / 2 + pier / 2), (j + 0.5) * course, 0], ao: 0.18 });
    }
    p.add(box(pier * 1.4, 0.32, depth * 1.22), trim ?? shade(tint, 1.12), { p: [side * (w / 2 + pier / 2), h + 0.1, 0] });
  }
  if (style === 'flat') {
    p.add(box(w + pier * 2.6, 1, depth * 1.1), tint, { p: [0, h + 0.75, 0] });
    p.add(box(w + pier * 3, 0.35, depth * 1.3), trim ?? shade(tint, 1.1), { p: [0, h + 1.4, 0] });
    return p;
  }
  const n = 13;
  const rad = w / 2 + pier / 2;
  const rise = style === 'pointed' ? 1.35 : 1;
  for (let i = 0; i < n; i++) {
    const k = (i + 0.5) / n;
    if (k < keep[0] || k > keep[1]) continue;
    const a = Math.PI * (1 - k);
    const y = Math.sin(a) ** (style === 'pointed' ? 1.25 : 1) * rad * rise;
    p.add(box(pier * s.range(0.92, 1.05), ((Math.PI * rad) / n) * 1.12 * (style === 'pointed' ? 1.15 : 1), depth * s.range(0.92, 1.04)), i === 6 && trim ? trim : shade(tint, s.range(0.86, 1.12)), { p: [Math.cos(a) * rad, h + 0.25 + y, 0], r: [0, 0, a], ao: 0.08 });
  }
  return p;
}

export function stairs(s, { w = 6, n = 8, rise = 0.32, run = 0.62, tint, taperTo = 1 }) {
  const p = P();
  for (let i = 0; i < n; i++) {
    const ww = w * lerp(1, taperTo, i / n);
    const cuts = Math.max(2, Math.round(ww / 1.8));
    for (let k = 0; k < cuts; k++) p.add(box(ww / cuts - 0.04, rise * (i + 1), run + 0.06), shade(tint, s.range(0.88, 1.1)), { p: [(k - cuts / 2 + 0.5) * (ww / cuts), (rise * (i + 1)) / 2, -i * run], ao: 0.25 });
  }
  return p;
}

export function brazier(s, { h = 1.1, tint = '#4b4258', size = 1 }) {
  const p = P();
  p.add(cyl(0.12, 0.3, h, 6), tint, { p: [0, h / 2, 0] });
  p.add(cyl(0.46, 0.2, 0.36, 7), shade(tint, 1.2), { p: [0, h + 0.1, 0] });
  for (let i = 0; i < 3; i++) p.add(box(0.07, 0.5, 0.07), shade(tint, 0.8), { p: [Math.cos(i * 2.1) * 0.42, h + 0.28, Math.sin(i * 2.1) * 0.42] });
  return p.flame([0, h + 0.2, 0], size);
}

/** Hanging cloth, swallow-tailed, with a simple emblem. Top edge at y = 0. */
export function banner(s, { w = 1.4, h = 4, tint, emblem, bar = '#6a5a48' }) {
  const p = P();
  const rows = 7;
  const pieces = [];
  for (let i = 0; i < rows; i++) {
    const g = box(w, h / rows, 0.05);
    const end = i === rows - 1;
    if (end) {
      const pos = g.attributes.position;
      for (let v = 0; v < pos.count; v++) if (pos.getY(v) < 0) pos.setY(v, pos.getY(v) + (Math.abs(pos.getX(v)) > w * 0.4 ? -0.25 : 0.2));
    }
    pieces.push(part(g, shade(tint, 1 - (i % 2) * 0.13), { p: [0, -(i + 0.5) * (h / rows), Math.sin(i * 1.25) * 0.09], r: [Math.cos(i * 1.25) * 0.14, 0, 0], ao: 0 }));
  }
  if (emblem) {
    pieces.push(part(torus(w * 0.24, w * 0.045, 8), emblem, { p: [0, -h * 0.42, 0.12], ao: 0 }));
    pieces.push(part(octa(w * 0.13), emblem, { p: [0, -h * 0.42, 0.12], s: [1, 1.6, 0.4], ao: 0 }));
    pieces.push(part(box(w * 0.98, 0.1, 0.07), emblem, { p: [0, -h * 0.14, 0.05], ao: 0 }));
  }
  for (const g of pieces) {
    const n = g.attributes.position.count;
    const sway = new Float32Array(n);
    for (let i = 0; i < n; i++) sway[i] = clamp(-g.attributes.position.getY(i) / h, 0, 1) ** 1.5;
    g.setAttribute('sway', new THREE.BufferAttribute(sway, 1));
    p.cloth.push(g);
  }
  p.add(cyl(0.06, 0.06, w * 1.25, 5), bar, { r: [0, 0, Math.PI / 2] });
  return p;
}

export function crystal(s, { n = 5, h = 2.4, r = 0.4, tint, tip, glow = 0, spread = 0.7 }) {
  const p = P();
  const [a, b] = [color(tint), color(tip ?? tint)];
  for (let i = 0; i < n; i++) {
    const k = i ? s.range(0.35, 0.8) : 1;
    const [hh, rr] = [h * k, r * (0.55 + k * 0.5)];
    const lean = i ? s.range(0.2, 0.6) : s.range(0, 0.12);
    const dir = (i / n) * TAU + s.rand();
    const o = { p: [Math.cos(dir) * spread * (i ? 0.6 : 0), 0, Math.sin(dir) * spread * (i ? 0.6 : 0)], r: [Math.sin(dir) * lean, s.rand() * 6, -Math.cos(dir) * lean], ao: 0.3, vary: 0.13 };
    const g = mergeGeometries([cyl(rr * 0.86, rr * 0.7, hh * 0.72, 6).translate(0, hh * 0.36 - 0.1, 0).toNonIndexed(), cone(rr * 0.86, hh * 0.3, 6).translate(0, hh * 0.87 - 0.1, 0).toNonIndexed()]);
    p.add(g, (x, y) => a.clone().lerp(b, clamp(y / hh, 0, 1)), o);
    if (glow && i < 2) p.lit(octa(rr * 0.4), tip ?? tint, glow, { p: [o.p[0] + Math.cos(dir) * lean * hh * 0.4, hh * 0.45, o.p[2] + Math.sin(dir) * lean * hh * 0.4], s: [1, 2.2, 1] });
  }
  return p;
}

/** Robed or armoured stone figure, about 4.4 high with its plinth. */
export function statue(s, { tint, sword = true, crown = false, headless = false, plinth = 0.9, wings = false, eyes, accent }) {
  const p = P();
  if (plinth) {
    p.add(box(1.9, plinth * 0.75, 1.7), shade(tint, 0.8), { p: [0, plinth * 0.38, 0] });
    p.add(box(1.6, plinth * 0.25, 1.4), shade(tint, 1.05), { p: [0, plinth * 0.87, 0] });
  }
  const y = plinth;
  const metal = accent ?? shade(tint, 1.15);
  p.add(taper(0.78, 1.25, 1.7, 0.6, 1.05), tint, { p: [0, y + 0.85, 0] });
  for (const x of [-0.38, 0, 0.38]) p.add(taper(0.12, 0.24, 1.6, 0.1, 0.14), shade(tint, 0.86), { p: [x, y + 0.82, 0.46], r: [-0.13, 0, 0] });
  p.add(taper(1.15, 0.74, 1.05, 0.62, 0.52), shade(tint, 1.06), { p: [0, y + 2.1, 0] });
  for (const side of [-1, 1]) {
    p.add(rough(ico(0.36), 0.05, 4), metal, { p: [side * 0.66, y + 2.5, 0], s: [1.1, 0.85, 1] });
    p.add(taper(0.3, 0.24, 1, 0.3, 0.24), tint, { p: [side * 0.62, y + 1.98, 0.22], r: [-0.55, 0, side * 0.12] });
    p.add(taper(0.24, 0.2, 0.7, 0.24, 0.2), shade(tint, 1.05), { p: [side * 0.34, y + 1.55, 0.62], r: [-0.9, 0, -side * 0.75] });
    if (wings) for (let k = 0; k < 4; k++) p.add(taper(0.12, 0.5, 2.3 - k * 0.36, 0.06, 0.14), shade(tint, 1.1 - k * 0.07), { p: [side * (0.75 + k * 0.34), y + 2.9 - k * 0.36, -0.42], r: [0, side * 0.25, -side * (0.35 + k * 0.3)] });
  }
  if (!headless) {
    p.add(taper(0.42, 0.5, 0.62, 0.46, 0.46), tint, { p: [0, y + 3.02, 0.03] });
    p.add(taper(0.16, 0.3, 0.3, 0.1, 0.3), shade(tint, 0.55), { p: [0, y + 2.97, 0.2] });
    if (crown) for (let k = 0; k < 7; k++) p.add(cone(0.1, 0.4, 4), metal, { p: [Math.cos((k / 7) * TAU) * 0.28, y + 3.46, Math.sin((k / 7) * TAU) * 0.28 + 0.03] });
    else p.add(cone(0.36, 0.42, 6), metal, { p: [0, y + 3.5, 0] });
    if (eyes) for (const x of [-0.1, 0.1]) p.lit(box(0.09, 0.045, 0.04), eyes, 2, { p: [x, y + 3.03, 0.3] });
  }
  if (sword) p.merge(greatsword(s, { tint: metal, l: 2.6 }), { at: [0, y + 0.08, 0.78] });
  return p;
}

/** Point-down blade standing on its tip. */
export function greatsword(s, { tint, l = 6, edge, glow }) {
  const p = P();
  const w = l * 0.085;
  p.add(taper(w * 1.5, w * 1.2, l * 0.68, w * 0.36, w * 0.3), tint, { p: [0, l * 0.4, 0], ao: 0 });
  p.add(taper(w * 1.2, 0.02, l * 0.1, w * 0.3, 0.02), shade(tint, 0.9), { p: [0, l * 0.03, 0], ao: 0 });
  p.add(taper(w * 0.4, w * 0.3, l * 0.64, w * 0.5, w * 0.42), edge ?? shade(tint, 0.65), { p: [0, l * 0.42, 0], ao: 0 });
  p.add(box(l * 0.34, w * 0.7, w * 0.9), shade(tint, 0.8), { p: [0, l * 0.76, 0] });
  for (const x of [-1, 1]) p.add(octa(w * 0.75), shade(tint, 0.95), { p: [x * l * 0.17, l * 0.76, 0] });
  p.add(cyl(w * 0.36, w * 0.36, l * 0.18, 6), shade(tint, 0.5), { p: [0, l * 0.87, 0] });
  p.add(octa(w * 0.8), shade(tint, 1), { p: [0, l * 0.98, 0] });
  if (glow) p.lit(octa(w * 0.45), glow, 1.8, { p: [0, l * 0.76, w * 0.5] });
  return p;
}

export function obelisk(s, { h = 6, w = 1.1, tint, glow, power = 1.4, lean = 0 }) {
  const p = P();
  p.add(box(w * 1.7, 0.4, w * 1.7), shade(tint, 0.8), { p: [0, 0.2, 0] });
  p.add(taper(w * 0.7, w, h, w * 0.7, w), tint, { p: [0, 0.4 + h / 2, 0], r: [0, 0, lean] });
  p.add(cone(w * 0.5, w * 0.8, 4), shade(tint, 1.15), { p: [-lean * h, 0.4 + h + w * 0.38, 0], r: [0, Math.PI / 4, lean] });
  if (glow) {
    for (let i = 0; i < 5; i++) {
      const y = 1.2 + i * (h / 6.4);
      const z = lerp(w, w * 0.7, y / h) / 2 + 0.03;
      p.lit(box(s.range(0.2, 0.46) * w, 0.09, 0.05), glow, power, { p: [-lean * y + s.range(-0.1, 0.1), y, z] });
      if (i % 2) p.lit(box(0.09, 0.4, 0.05), glow, power, { p: [-lean * y + s.range(-0.14, 0.14), y + 0.22, z] });
    }
  }
  return p;
}

/** Gnarled tree made of one trunk, roots and branches; leaves are faceted clumps. */
export function tree(s, { h = 7, r = 0.6, bark, leaf, clump = 1.5, lean = 0.12, branches = 5, roots = 5, moss }) {
  const p = P();
  const seed = Math.floor(s.rand() * 9999);
  const dir = s.rand() * TAU;
  const top = [Math.cos(dir) * lean * h, h, Math.sin(dir) * lean * h];
  const spine = curve([[0, -0.2, 0], [top[0] * 0.2 + s.range(-0.3, 0.3), h * 0.35, top[2] * 0.2], [top[0] * 0.55, h * 0.7, top[2] * 0.6 + s.range(-0.4, 0.4)], top], 7);
  const wood = moss ? ((m, b) => (x, y) => (y < h * 0.3 && Math.sin(x * 9 + y * 5) > 0.1 ? m : b))(color(moss), color(bark)) : bark;
  p.add(limb(spine, taperRadii(7, r * 1.25, r * 0.35, 0.8), { knots: 0.18, seed, seg: 7, twist: 0.2 }), wood, { ao: 0.3 });
  for (let i = 0; i < roots; i++) {
    const a = (i / roots) * TAU + s.range(-0.3, 0.3);
    const l = r * s.range(2.4, 4);
    p.add(limb(curve([[Math.cos(a) * r * 0.4, r * 1.3, Math.sin(a) * r * 0.4], [Math.cos(a) * l * 0.5, r * 0.4, Math.sin(a) * l * 0.5], [Math.cos(a + 0.2) * l, -0.12, Math.sin(a + 0.2) * l]], 4), taperRadii(4, r * 0.5, r * 0.12), { seg: 5, seed: seed + i }), wood, { ao: 0.2 });
  }
  const tips = [top];
  for (let i = 0; i < branches; i++) {
    const a = (i / branches) * TAU + s.range(-0.5, 0.5);
    const from = spine[4 + (i % 3)];
    const l = h * s.range(0.26, 0.42);
    const tip = [from[0] + Math.cos(a) * l, from[1] + l * s.range(0.25, 0.7), from[2] + Math.sin(a) * l];
    p.add(limb(curve([from, [from[0] + Math.cos(a) * l * 0.5, from[1] + l * 0.12, from[2] + Math.sin(a) * l * 0.5], tip], 4), taperRadii(4, r * 0.36, r * 0.09), { seg: 5, knots: 0.15, seed: seed + 20 + i }), bark, { ao: 0 });
    tips.push(tip);
  }
  if (leaf) {
    const leaves = [].concat(leaf);
    tips.forEach((t, i) => {
      const k = clump * s.range(0.75, 1.2);
      p.add(rough(ico(1, 1), 0.2, seed + i * 3), shade(leaves[i % leaves.length], s.range(0.85, 1.15)), { p: [t[0], t[1] + k * 0.2, t[2]], s: [k * 1.15, k * 0.72, k * 1.1], r: [0, s.rand() * 6, 0], ao: 0.45, vary: 0.12 });
    });
  }
  p.tips = tips;
  return p;
}

/** Rib cage and spine lying along -Z..+Z, ribs arching over. */
export function ribs(s, { n = 6, w = 5, h = 5, step = 1.6, tint, r = 0.3, spine = true, broken = 0.15 }) {
  const p = P();
  for (let i = 0; i < n; i++) {
    const k = 1 - Math.abs(i / (n - 1) - 0.4) * 0.7;
    const z = (i - (n - 1) / 2) * step;
    for (const side of [-1, 1]) {
      const cutAt = s.rand() < broken ? 0.55 : 1;
      const pts = curve([[side * 0.15, h * k, z], [side * w * 0.36 * k, h * k * 0.98, z + 0.1], [side * w * 0.5 * k, h * k * 0.5, z + 0.25], [side * w * 0.34 * k, -0.2, z + 0.45]], 8);
      const keep = pts.slice(0, Math.max(3, Math.round(9 * cutAt)));
      p.add(limb(keep, taperRadii(keep.length - 1, r, r * 0.42), { seg: 5, knots: 0.08, seed: i * 2 + side + 3 }), shade(tint, s.range(0.9, 1.06)), { ao: 0.2 });
    }
    if (spine) p.add(rough(ico(r * 1.8), r * 0.3, i + 2), tint, { p: [0, h * k + r * 0.4, z], s: [1.1, 0.9, 1.5] }).add(cone(r * 0.9, r * 2.6, 4), tint, { p: [0, h * k + r * 2, z], r: [-0.35, 0, 0] });
  }
  return p;
}

/** Horned skull facing +Z, jaw on the ground, about 1 unit wide per k. */
export function skull(s, { tint, eyes, power = 1.6, horns = true, jaw = true, dark = '#120d18' }) {
  const p = P();
  p.add(rough(ico(1, 1), 0.07, 9), tint, { p: [0, 1.35, -0.4], s: [1.08, 0.88, 1.2] });
  p.add(taper(1.3, 1, 0.8, 1, 0.8), shade(tint, 0.96), { p: [0, 0.95, 0.62] });
  p.add(taper(0.8, 1.02, 0.42, 0.8, 0.5, -0.1), shade(tint, 1.06), { p: [0, 1.52, 0.72], r: [0.25, 0, 0] });
  for (const x of [-1, 1]) {
    p.add(octa(0.34), dark, { p: [x * 0.44, 1.38, 0.86], s: [1, 0.85, 0.7] });
    p.add(box(0.5, 0.16, 0.34), tint, { p: [x * 0.46, 1.7, 0.86], r: [0.2, x * 0.25, -x * 0.28] });
    if (eyes) p.lit(octa(0.13), eyes, power, { p: [x * 0.44, 1.36, 1.05] });
    if (horns) p.add(limb(curve([[x * 0.8, 1.8, -0.4], [x * 1.6, 2.2, -0.5], [x * 2.1, 2.9, 0], [x * 1.9, 3.5, 0.6]], 6), taperRadii(6, 0.32, 0.04), { seg: 6, knots: 0.06, seed: 3 }), shade(tint, 0.8), { ao: 0 });
    for (let k = 0; k < 4; k++) p.add(cone(0.1, 0.36, 4), shade(tint, 1.1), { p: [x * (0.12 + k * 0.13), 0.44, 1.02 - k * 0.1], r: [Math.PI, 0, 0] });
  }
  p.add(cone(0.16, 0.26, 3), dark, { p: [0, 1.06, 1.08], r: [0, 0, 0] });
  if (jaw) {
    p.add(taper(1.2, 0.9, 0.26, 1.5, 1.2), shade(tint, 0.88), { p: [0, 0.05, 0.42] });
    for (const x of [-0.42, -0.24, 0.24, 0.42]) p.add(cone(0.09, 0.34, 4), shade(tint, 1.1), { p: [x, 0.3, 1.04] });
  }
  return p;
}

export function tentacle(s, { h = 6, r = 0.7, tint, sucker, curl = 1, glow }) {
  const p = P();
  const n = 13;
  const pts = Array.from({ length: n + 1 }, (_, i) => {
    const k = i / n;
    const a = curl * k ** 1.6 * 4.4;
    return [Math.sin(a) * h * 0.24 * k, h * (k * 0.95 - 0.35 * k ** 4) - 0.4, Math.cos(a) * h * 0.22 * k];
  });
  p.add(limb(pts, taperRadii(n, r, r * 0.08, 0.85), { seg: 7, seed: 5, knots: 0.03 }), tint, { ao: 0.35 });
  for (let i = 1; i < n - 1; i++) {
    const k = 1 - i / n;
    const rr = r * lerp(0.08, 1, k ** 0.85);
    const [x, y, z] = pts[i];
    if (glow) p.lit(ico(rr * 0.22), glow, 1.3, { p: [x, y, z + rr * 0.98] });
    else p.add(cyl(rr * 0.3, rr * 0.36, 0.1, 6), sucker, { p: [x, y, z + rr], r: [Math.PI / 2, 0, 0] });
  }
  return p;
}

/** Rock that hangs in the air, flat on top. */
export function island(s, { r = 2, depth = 3, tint, top }) {
  const p = P();
  p.add(rough(cone(r, depth, 8), r * 0.13, Math.floor(s.rand() * 99)), tint, { p: [0, -depth / 2 - 0.2, 0], r: [Math.PI, 0, 0], ao: 0 });
  p.add(rough(cyl(r * 1.02, r * 0.98, 0.42, 8), r * 0.05, 4), top ?? shade(tint, 1.25), { p: [0, -0.12, 0] });
  return p;
}

export function throne(s, { tint, seat = '#3a2a48', accent, h = 6 }) {
  const p = P();
  const k = h / 6;
  p.add(box(3.6 * k, 0.5 * k, 3 * k), shade(tint, 0.8), { p: [0, 0.25 * k, 0] });
  p.add(box(2.8 * k, 1.2 * k, 2 * k), tint, { p: [0, 1.1 * k, -0.2 * k] });
  p.add(box(2 * k, 0.16 * k, 1.7 * k), seat, { p: [0, 1.76 * k, 0] });
  p.add(taper(2 * k, 2.6 * k, 4 * k, 0.4 * k, 0.6 * k), tint, { p: [0, 3.6 * k, -1.1 * k] });
  p.add(taper(1.3 * k, 1.7 * k, 2.8 * k, 0.1, 0.1), seat, { p: [0, 3.3 * k, -0.82 * k] });
  for (const x of [-1, 1]) {
    p.add(box(0.45 * k, 0.9 * k, 2 * k), shade(tint, 1.08), { p: [x * 1.28 * k, 2.1 * k, -0.1 * k] });
    p.add(octa(0.34 * k), accent, { p: [x * 1.28 * k, 2.75 * k, 0.85 * k] });
    p.add(taper(0.16 * k, 0.5 * k, 3.6 * k, 0.16 * k, 0.5 * k), shade(tint, 0.9), { p: [x * 1.35 * k, 4.4 * k, -1.2 * k], r: [0, 0, -x * 0.1] });
    p.add(octa(0.26 * k), accent, { p: [x * 1.56 * k, 6.35 * k, -1.2 * k], s: [1, 1.7, 1] });
  }
  for (let i = -2; i <= 2; i++) p.add(cone(0.2 * k, (1.7 - Math.abs(i) * 0.45) * k, 4), accent, { p: [i * 0.42 * k, (6.1 - Math.abs(i) * 0.15) * k, -1.1 * k] });
  return p;
}

/** Ring standing upright in XY, made of blocks; faces +Z. */
export function gateRing(s, { r = 3.4, w = 0.7, depth = 0.9, tint, n = 18, gap = 0.1, glow, power = 1.6, missing = 0 }) {
  const p = P();
  for (let i = 0; i < n; i++) {
    if (s.rand() < missing) continue;
    const a = (i / n) * TAU;
    p.add(taper(((TAU * r) / n) * 1.12 - gap, ((TAU * r) / n) * 0.94 - gap, w, depth * s.range(0.9, 1.1), depth), shade(tint, s.range(0.85, 1.12)), { p: [Math.cos(a) * r, Math.sin(a) * r, 0], r: [0, 0, a - Math.PI / 2], ao: 0 });
    if (glow && i % 2 === 0) p.lit(box(0.14, w * 0.5, 0.05), glow, power, { p: [Math.cos(a) * r, Math.sin(a) * r, depth * 0.52 + 0.02], r: [0, 0, a - Math.PI / 2] });
  }
  return p;
}
