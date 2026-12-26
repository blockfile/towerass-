/** The ground of the town: paving, streets, lawns and flower beds, and the hills outside the wall. */
import * as THREE from 'three';
import { BRIDGE, BROOK, FOUNTAIN, POND, SQUARE, TOWN_BOUNDS, TOWN_SOLIDS } from '@ascension/shared';
import { Prop, TAU, Tris, color, mix, shade } from './arenaKit.js';
import { box, clamp, cone, ico, lerp, part, rough, smoothstep, taper } from './kit.js';
import { curve } from './sky.js';
import { patch } from './townYard.js';

const wave = (x, z) => 0.5 + 0.3 * Math.sin(x * 0.31 + 2 + Math.sin(z * 0.27 + 1) * 1.6) + 0.2 * Math.sin(z * 0.63 + 4 + Math.sin(x * 0.52) * 1.2);

/** 0..1: how much of a lawn there is: the park, the garden of swords, and what grows between the streets. */
function lawn(x, z) {
  const [u, v] = [x + Math.sin(z * 0.6) * 0.7 + Math.sin(z * 0.23 + 2) * 0.8, z + Math.sin(x * 0.5) * 0.7];
  return Math.max(
    patch(u, v, { x0: -70, x1: -5.2, z0: 10, z1: 70.6, round: 4 }),
    patch(u, v, { x0: 5.2, x1: 70, z0: 10, z1: 69, round: 4 }),
    smoothstep(wave(x * 0.8 + 40, z * 0.8 + 17), 0.34, 0.5) * smoothstep(Math.hypot(x - SQUARE.x, z - SQUARE.z), SQUARE.r + 0.6, SQUARE.r + 2.6) * smoothstep(z, 62, 68),
    ...[[-37.6, 82, 3], [38.4, 105, 3.2], [-38.4, 103.6, 3.2], [37.8, 66.4, 2.6]].map(([a, b, r]) => 1 - smoothstep(Math.hypot(u - a, v - b), r - 1, r + 0.6)),
  );
}

/** Distance from the middle of the brook. */
function brookAt(x, z) {
  let best = Infinity;
  for (let i = 1; i < BROOK.pts.length; i++) {
    const [[ax, az], [bx, bz]] = [BROOK.pts[i - 1], BROOK.pts[i]];
    const k = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2), 0, 1);
    best = Math.min(best, Math.hypot(x - ax - (bx - ax) * k, z - az - (bz - az) * k));
  }
  return best;
}
/** Height of the bare ground: just under the paving, and down into the pond and the brook. */
function bed(x, z) {
  const pond = 1 - smoothstep(Math.hypot(x - POND.x, z - POND.z), POND.r - 2.2, POND.r + 0.5);
  const brook = (1 - smoothstep(brookAt(x, z), BROOK.w / 2 - 0.8, BROOK.w / 2 + 0.3)) * 0.75;
  return -0.05 - 1.1 * Math.max(pond, brook);
}

// ---- what stands on the ground, sorted into cells so that each stone only asks its neighbours

const CELL = 4;
const cell = (x, z) => Math.floor(x / CELL) * 1024 + Math.floor(z / CELL);
const water = (s) => s.x === POND.x || (s.r > 0.95 && s.x < -40.9 && s.z < 52);
const standing = new Map();
for (const s of TOWN_SOLIDS) {
  const r = 2 + (s.r ?? Math.hypot(s.w, s.d) / 2);
  for (let x = Math.floor((s.x - r) / CELL); x <= (s.x + r) / CELL; x++) for (let z = Math.floor((s.z - r) / CELL); z <= (s.z + r) / CELL; z++) {
    const key = x * 1024 + z;
    if (!standing.has(key)) standing.set(key, []);
    standing.get(key).push(s);
  }
}
/** Distance from a solid, 0 inside it. */
const apart = (s, x, z) => {
  const [dx, dz] = [x - s.x, z - s.z];
  if (s.r !== undefined) return Math.max(0, Math.hypot(dx, dz) - s.r);
  return Math.hypot(Math.max(Math.abs(dx * s.cos - dz * s.sin) - s.w / 2, 0), Math.max(Math.abs(dx * s.sin + dz * s.cos) - s.d / 2, 0));
};

/** Darker towards walls and trunks, as if the sky could not reach there. */
function shelter(x, z) {
  let k = 1;
  for (const s of standing.get(cell(x, z)) ?? []) {
    if (water(s)) continue;
    const reach = s.r !== undefined ? Math.min(1.8, 0.7 + s.r * 0.3) : 1.8;
    const d = apart(s, x, z);
    if (d < reach) k = Math.min(k, lerp(0.42, 1, smoothstep(d, -0.2, reach)));
  }
  return k;
}

const MORTAR = '#4b4348';

export function layGround(yard) {
  const t = new Tris();
  /** Everything paved so far: a stone is left out where an earlier street already lies. */
  const paved = [];
  const covered = (x, z) => paved.some((f) => f(x, z));

  /** One bevelled stone. poly runs either way round. */
  const stone = (poly, tint, { gap = 0.03, drop = 0.03, y = 0, tone = 0.13 } = {}) => {
    const cx = poly.reduce((a, p) => a + p[0], 0) / poly.length;
    const cz = poly.reduce((a, p) => a + p[1], 0) / poly.length;
    const turn = poly.reduce((a, [x, z], i) => { const [u, v] = poly[(i + 1) % poly.length]; return a + x * v - u * z; }, 0);
    const p = turn > 0 ? [...poly].reverse() : poly;
    const size = Math.sqrt(Math.abs(turn / 2));
    const [kOut, kTop] = [1 - gap / size, 1 - (gap + 0.07) / size];
    const c = color(tint).offsetHSL((yard.rand() - 0.5) * 0.03, (yard.rand() - 0.5) * 0.05, 0).multiplyScalar(1 + (yard.rand() - 0.5) * 2 * tone);
    const top = y - yard.rand() * 0.018;
    const at = (k, h) => p.map(([x, z]) => [cx + (x - cx) * k, h, cz + (z - cz) * k]);
    const [hi, lo] = [at(kTop, top), at(kOut, top - drop)];
    const lit = p.map(([x, z]) => c.clone().multiplyScalar(shelter(x, z) * (0.84 + 0.24 * wave(x, z))));
    const edge = lit.map((v) => v.clone().multiplyScalar(0.72));
    for (let i = 1; i < p.length - 1; i++) t.tri(hi[0], hi[i], hi[i + 1], lit[0], lit[i], lit[i + 1]);
    for (let i = 0; i < p.length; i++) {
      const j = (i + 1) % p.length;
      t.tri(lo[i], lo[j], hi[j], edge[i], edge[j], lit[j]);
      t.tri(lo[i], hi[j], hi[i], edge[i], lit[j], lit[i]);
    }
  };

  /** Rings of stones around a point. tint(x, z, r, a) or null to leave one out. */
  const rings = (x, z, r0, r1, width, size, tint, o) => {
    const n = Math.round((r1 - r0) / width);
    for (let k = 0; k < n; k++) {
      const [a, b] = [lerp(r0, r1, k / n), lerp(r0, r1, (k + 1) / n)];
      const m = Math.max(8, Math.round((TAU * (a + b)) / 2 / size / 8) * 8);
      for (let i = 0; i < m; i++) {
        const [u, v] = [((i + (k % 2) / 2) / m) * TAU, ((i + 1 + (k % 2) / 2) / m) * TAU];
        const mid = (u + v) / 2;
        const at = (r, q) => [x + Math.sin(q) * r, z + Math.cos(q) * r];
        const c = tint(...at((a + b) / 2, mid), (a + b) / 2, mid);
        if (c) stone([at(a, u), at(b, u), at(b, v), at(a, v)], c, o);
      }
    }
  };

  /**
   * A street along a line of points.
   *   size   [along, across] of one stone
   *   keep   share of the stones that are still there; `under` is the colour that shows where one is gone
   */
  const street = (points, w, { tint, size = [0.8, 0.78], keep = 1, under = MORTAR, border, closed = false, y = 0 } = {}) => {
    const dense = closed ? points : curve(points.map(([x, z]) => [x, 0, z]), points.length * 12).map((p) => [p[0], p[2]]);
    const length = [0];
    for (let i = 1; i < dense.length; i++) length.push(length[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
    const total = length.at(-1);
    const n = Math.round(total / size[0]);
    let i = 1;
    const line = Array.from({ length: n + 1 }, (_, k) => {
      const at = (k / n) * total;
      while (i < dense.length - 1 && length[i] < at) i++;
      const q = (at - length[i - 1]) / (length[i] - length[i - 1] || 1);
      const [a, b] = [dense[i - 1], dense[i]];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return { p: [lerp(a[0], b[0], q), lerp(a[1], b[1], q)], s: [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] };
    });
    const off = (e, u) => [e.p[0] + e.s[0] * u, e.p[1] + e.s[1] * u];
    const across = Math.max(2, Math.round(w / size[1]));
    for (let k = 0; k < n; k++) {
      const [a, b] = [line[k], line[k + 1]];
      // Joints are staggered from row to row; the outer edge wanders a little.
      const cuts = [-w / 2 - yard.rand() * 0.2];
      for (let c = 1; c < across; c++) cuts.push((c / across - 0.5) * w + (k % 2 ? 0.25 : -0.25) * size[1] + yard.range(-0.1, 0.1));
      cuts.push(w / 2 + yard.rand() * 0.2);
      for (let c = 0; c < across; c++) {
        const rim = c === 0 || c === across - 1;
        if (yard.rand() > (rim ? keep * keep : keep)) continue;
        const poly = [off(a, cuts[c]), off(a, cuts[c + 1]), off(b, cuts[c + 1]), off(b, cuts[c])];
        const [x, z] = [(poly[0][0] + poly[2][0]) / 2, (poly[0][1] + poly[2][1]) / 2];
        if (covered(x, z)) continue;
        stone(poly, rim && border ? border : mix(tint[0], tint[1], wave(x * 1.7, z * 1.7)), { y });
      }
    }
    const reach = (w / 2 + 0.1) ** 2;
    const [xs, zs] = [0, 1].map((e) => line.map(({ p }) => p[e]));
    const [x0, x1, z0, z1] = [Math.min(...xs) - w, Math.max(...xs) + w, Math.min(...zs) - w, Math.max(...zs) + w];
    const lies = (x, z) => {
      if (x < x0 || x > x1 || z < z0 || z > z1) return false;
      for (let k = 0; k < line.length; k++) if ((line[k].p[0] - x) ** 2 + (line[k].p[1] - z) ** 2 < reach) return true;
      return false;
    };
    lies.under = under;
    paved.push(lies);
  };

  // ---- the square: a compass rose in pale and red stone, its longest ray towards the gate
  const [pale, plain, dark, clay] = ['#cbbdaa', '#8f847f', '#5b525c', '#94705c'];
  rings(SQUARE.x, SQUARE.z, FOUNTAIN.r + 0.1, SQUARE.r, 0.84, 1.02, (x, z, r, a) => {
    if (r > SQUARE.r - 0.9) return pale;
    if (r > SQUARE.r - 1.8) return clay;
    if (r > SQUARE.r - 2.6) return dark;
    const k = (a / TAU) * 8;
    const from = Math.abs(k - Math.round(k)) * 2; // 0 along a ray, 1 between two
    const tip = lerp(Math.round(k) % 2 ? 8.8 : 11.6, 5, Math.min(1, from * 1.25));
    if (r < tip) return k > Math.round(k) ? pale : clay;
    return r < tip + 0.9 ? dark : mix(plain, dark, 0.12 + 0.45 * wave(x, z));
  });
  paved.push((x, z) => Math.hypot(x - SQUARE.x, z - SQUARE.z) < SQUARE.r - 0.1);

  // ---- the forecourt of the gate, and the avenue
  rings(0, 25, 7.4, 20.6, 0.88, 1.15, (x, z, r) => {
    if (z < 32.2 && Math.abs(x) < 12.4) return null;
    if (z < 26 || Math.hypot(x, z) < 25.6) return null;
    if (r > 19.7 || Math.abs(x) < 0.9) return pale;
    return r > 18.8 || Math.round(r / 0.88) % 5 === 0 ? clay : mix(plain, dark, 0.4 * wave(x, z));
  });
  paved.push((x, z) => z > 25.5 && Math.hypot(x, z - 25) < 20.5);
  const cols = [-5.4, -4.8, -4, -3.2, -2.4, -1.6, -0.9, 0, 0.9, 1.6, 2.4, 3.2, 4, 4.8, 5.4];
  for (let z = 45, k = 0; z < 67.6; z += 0.86, k++) {
    for (let c = 0; c < cols.length - 1; c++) {
      const shift = (i) => ([0, 1, 6, 7, 8, 13, 14].includes(i) ? 0 : k % 2 ? 0.2 : -0.2);
      const [a, b] = [cols[c] + shift(c), cols[c + 1] + shift(c + 1)];
      const mid = [(a + b) / 2, z + 0.43];
      if (covered(...mid)) continue;
      const runner = Math.abs(mid[0]) < 0.9;
      const tint = runner && k % 6 < 2 ? clay : runner || Math.abs(mid[0]) > 4.8 ? pale : mix(plain, dark, 0.55 * wave(mid[0] * 2, mid[1]));
      stone([[a, z], [b, z], [b, z + 0.86], [a, z + 0.86]], tint);
    }
  }
  paved.push((x, z) => Math.abs(x) < 5.4 && z > 44 && z < 68);

  // ---- streets
  const cobble = ['#8d817a', '#6a605f'];
  const main = { tint: cobble, border: '#ab9d8e' };
  for (const s of [-1, 1]) {
    street([[s * 16, 84], [s * 22.4, 84]], 8.6, main);
    street([[s * 9, 99], [s * 19.4, 109.4]], 6.4, main);
  }
  street([[4, 57], [14, 57], [24, 57]], 6.6, main);
  street([[0, 100], [0, 113], [0, 127]], 8, main);
  const lane = { tint: ['#7f726a', '#625857'], size: [0.8, 0.74], keep: 0.92, under: '#5a5244' };
  street([[-12, 73.4], [-22, 73.9], [-35, 74.4], [-41.4, 80], [-41.6, 92], [-41.4, 104], [-37.4, 113.4]], 4.4, lane);
  street([[12, 73.4], [22, 75.2], [35, 75.7], [40.6, 81], [40.8, 92], [40.6, 104], [37.2, 113.4]], 4.2, lane);
  street([[40.6, 78], [40.8, 68], [40.6, 58], [39.6, 48.6]], 4, lane);
  for (const s of [-1, 1]) street([[s * 15.4, 91.4], [s * 25, 92.2], [s * 40.6, 92.4]], 3.5, lane);
  street([[-30.6, 118.6], [-22, 121.6], [-10, 118.4], [0, 117]], 2.6, { ...lane, keep: 0.75 });
  street([[30.6, 118.6], [22, 121.6], [10, 118.4], [0, 117]], 2.6, { ...lane, keep: 0.75 });

  // Up to the Still, off the ring of the square.
  street([[12.6, 92], [18.4, 95.7]], 4.2, main);

  // ---- garden paths; the boards of the deck are laid in townPark.js
  paved.push((x, z) => {
    const l = Math.hypot(POND.x, POND.z);
    const [u, v] = [((x - POND.x) * POND.x + (z - POND.z) * POND.z) / l, ((x - POND.x) * POND.z - (z - POND.z) * POND.x) / l];
    return u > 7 && u < 11.3 && Math.abs(v) < 2.8;
  });
  const path = { tint: ['#b5a284', '#8f8371'], size: [0.78, 0.72], keep: 0.9, under: '#5c6446' };
  street([[-4.6, 51.6], [-12, 51.4], [-20.6, 52]], 3, path);
  street([[-15.6, 73.8], [-20.6, 69.4], [-25.4, 62]], 2.4, path);
  street(Array.from({ length: 73 }, (_, i) => [POND.x + Math.sin((i / 72) * TAU) * 12.3, POND.z + Math.cos((i / 72) * TAU) * 12.3]).filter(([x, z]) => !onBridge(x, z)), 2.3, { ...path, closed: true });
  street([[4.6, 43.6], [13, 41.6], [22.6, 40]], 2.8, path);
  rings(29, 39, 2, 4.1, 0.7, 0.9, (x, z, r) => (r > 3.3 ? pale : r > 2.7 ? clay : plain));
  paved.push((x, z) => Math.hypot(x - 29, z - 39) < 4.1);

  // ---- bare earth and lawns under and between all that
  const step = 1.25;
  const [x0, x1, z0, z1] = [-61, 61, 16, 133];
  const [cols2, rows] = [Math.round((x1 - x0) / step), Math.round((z1 - z0) / step)];
  const [earth, dust, grass, moss, teal] = ['#6b5d54', '#8a7460', '#5c7f4c', '#44694c', '#7d9a58'].map(color);
  const pts = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols2; i++) {
    const x = x0 + (i + (yard.rand() - 0.5) * 0.5) * step;
    const z = z0 + (j + (yard.rand() - 0.5) * 0.5) * step;
    const g = lawn(x, z);
    const w = wave(x, z);
    const c = earth.clone().lerp(dust, w * 0.7).lerp(moss.clone().lerp(grass, smoothstep(w, 0.2, 0.7)).lerp(teal, smoothstep(w, 0.75, 1) * 0.7), g);
    const street = paved.find((f) => f(x, z));
    if (street) c.lerp(color(street.under ?? MORTAR), 0.85);
    const y = bed(x, z);
    if (y < -0.12) c.lerp(color('#2c4a54'), smoothstep(-y, 0.12, 0.5));
    c.multiplyScalar(shelter(x, z));
    pts.push({ p: [x, y - yard.rand() * 0.02, z], c });
  }
  const put = (a, b, c) => {
    const k = 0.94 + yard.rand() * 0.12;
    t.tri(a.p, b.p, c.p, a.c.clone().multiplyScalar(k), b.c.clone().multiplyScalar(k), c.c.clone().multiplyScalar(k));
  };
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols2; i++) {
    const [a, b, c, d] = [0, 1, cols2 + 1, cols2 + 2].map((o) => pts[j * (cols2 + 1) + i + o]);
    if ((i + j) % 2) {
      put(a, c, b);
      put(b, c, d);
    } else {
      put(a, c, d);
      put(a, d, b);
    }
  }
  yard.floor.push({ g: t.geometry() });
  return { covered };
}

function onBridge(x, z) {
  return Math.hypot(x - BRIDGE.x, z - BRIDGE.z) < BRIDGE.l / 2 - 0.2;
}

/** Tufts of grass and wild flowers on every lawn. They bend in the wind and are lit like the ground they grow on. */
export function growGrass(yard, { covered }, { tufts = 4800, flowers = 700 } = {}) {
  const pos = [];
  const col = [];
  const sway = [];
  const open = (x, z, room) => bed(x, z) > -0.09 && !covered(x, z) && (standing.get(cell(x, z)) ?? []).every((s) => apart(s, x, z) > (water(s) ? 0 : room));
  const free = (x, z, room) => lawn(x, z) > 0.6 && open(x, z, room);
  const spot = (room) => {
    for (let i = 0; i < 40; i++) {
      const k = yard.rand();
      const [x, z] = k < 0.46 ? [yard.range(-55, -5), yard.range(21, 71)] : k < 0.72 ? [yard.range(5, 55), yard.range(21, 70)] : [yard.range(-55, 55), yard.range(62, 127)];
      if (free(x, z, room)) return [x, z];
    }
    return null;
  };
  const tints = ['#6b9150', '#557f4e', '#87a356', '#4f7a58'].map(color);
  const blade = (x, z, h, a, lean, c) => {
    const [dx, dz] = [Math.cos(a) * 0.055, Math.sin(a) * 0.055];
    const tip = [x + Math.sin(a) * lean, h - 0.05, z - Math.cos(a) * lean];
    pos.push(x - dx, -0.06, z - dz, x + dx, -0.06, z + dz, ...tip);
    col.push(c.r * 0.7, c.g * 0.7, c.b * 0.7, c.r * 0.7, c.g * 0.7, c.b * 0.7, c.r * 1.5, c.g * 1.45, c.b * 1.2);
    sway.push(0, 0, h * 0.9);
  };
  const tuft = ([x, z], tall, n) => {
    const c = shade(yard.pick(tints), yard.range(0.8, 1.15));
    for (let k = 0; k < n; k++) blade(x + yard.range(-0.2, 0.2), z + yard.range(-0.2, 0.2), yard.range(0.2, 0.42) * tall, yard.rand() * TAU, yard.range(0.02, 0.16) * tall, c);
  };
  for (let i = 0; i < tufts; i++) {
    const at = spot(0.1);
    if (at) tuft(at, yard.rand() < 0.1 ? 1.6 : 1, 6);
  }
  // Weeds along the walls of the streets, and pebbles on the bare earth.
  const pebbles = new Prop();
  for (let i = 0; i < 2600; i++) {
    const [x, z] = [yard.range(-55, 55), yard.range(50, 126)];
    if (lawn(x, z) > 0.5 || !open(x, z, 0.05)) continue;
    if (shelter(x, z) < 0.86) tuft([x, z], yard.range(0.8, 1.3), 4);
    else if (i % 4 === 0) pebbles.add(rough(ico(yard.range(0.06, 0.17)), 0.03, i), shade('#8a7c74', yard.range(0.75, 1.2)), { p: [x, -0.04, z], s: [1.2, 0.7, 1] });
  }
  yard.put(pebbles, { part: 'middle south' });
  const g = new THREE.BufferGeometry();
  for (const [name, list, n] of [['position', pos, 3], ['color', col, 3], ['sway', sway, 1]]) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(list), n));
  g.userData.upright = true;
  const p = new Prop();
  p.cloth.push(g);
  yard.put(p, { part: 'north' });

  // Wild flowers stand in drifts of one colour.
  const heads = new Prop();
  let drift = null;
  for (let i = 0; i < flowers; i++) {
    if (i % 14 === 0) drift = { at: spot(0.4), c: yard.pick(['#e8b0c8', '#e9d4a0', '#b9a4ec', '#f0e4e4', '#e88a86']) };
    if (!drift.at) continue;
    const [x, z] = [drift.at[0] + yard.range(-1, 1) * yard.rand() * 1.8, drift.at[1] + yard.range(-1, 1) * yard.rand() * 1.8];
    if (!free(x, z, 0)) continue;
    const h = yard.range(0.16, 0.42);
    heads.add(cone(0.1, 0.1, 4), shade(drift.c, yard.range(0.8, 1.1)), { p: [x, h, z], r: [Math.PI + yard.range(-0.4, 0.4), yard.rand() * 3, 0], ao: 0.5 });
    heads.add(cone(0.025, h, 3), '#4a7052', { p: [x, h / 2 - 0.05, z], ao: 0.3 });
  }
  yard.put(heads, { part: 'middle north' });
}

/** The hill that carries the town: roofs and pines on its slopes, seen over the wall and from the air. */
export function layHills(yard) {
  const b = TOWN_BOUNDS;
  /** Distance outside the town and the foot of the Tower. */
  const away = (x, z) => {
    const [dx, dz] = [Math.max(Math.abs(x) - (b.x1 - b.corner), 0), Math.max(b.z0 + b.corner - z, z - (b.z1 - b.corner), 0)];
    return Math.max(0, Math.min(Math.hypot(dx, dz) - b.corner, Math.hypot(x, z) - 26));
  };
  const height = (x, z) => {
    const d = away(x, z);
    return -0.45 - smoothstep(d, 7, 70) * 11 + Math.sin(x * 0.045 + 1) * Math.cos(z * 0.05) * 3.6 * smoothstep(d, 12, 70) - smoothstep(Math.hypot(x, z), 170, 420) * 16;
  };
  const rings = [];
  for (let r = 30; r < 640; r += r < 130 ? 8 : r < 200 ? 16 : 48) {
    rings.push(Array.from({ length: 60 }, (_, k) => {
      const a = ((k + (rings.length % 2) / 2) / 60) * TAU;
      const q = r + yard.range(-0.2, 0.2) * (r < 130 ? 8 : 16);
      const [x, z] = [Math.sin(a) * q, 60 + Math.cos(a) * q];
      return [x, height(x, z), z];
    }));
  }
  const pos = [];
  rings.slice(0, -1).forEach((a, j) => {
    const c = rings[j + 1];
    for (let k = 0; k < a.length; k++) {
      const m = (k + 1) % a.length;
      if (j % 2) pos.push(...a[k], ...c[m], ...a[m], ...a[k], ...c[k], ...c[m]);
      else pos.push(...a[k], ...c[k], ...a[m], ...a[m], ...c[k], ...c[m]);
    }
  });
  const p = new Prop();
  p.solid.push(part(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)), (x, y, z) => mix('#77805a', '#5a7a58', 0.5 + 0.5 * Math.sin(x * 0.07) * Math.cos(z * 0.06)), { ao: 0, vary: 0.1 }));

  const roofs = ['#7a4a4c', '#5f5468', '#8a5f4a', '#56605c'];
  const taken = [];
  for (let k = 0, tries = 0; k < 70 && tries < 2400; tries++) {
    const a = yard.range(-2.3, 2.3);
    const r = yard.range(50, 112);
    const [x, z] = [Math.sin(a) * r, 62 + Math.cos(a) * r];
    if (away(x, z) < 8 || taken.some(([u, v]) => Math.hypot(u - x, v - z) < 6.2)) continue;
    taken.push([x, z]);
    k++;
    const q = yard.range(0.9, 1.25);
    const [w, h, d] = [3.4 * q * yard.range(0.85, 1.2), 3.4 * q * yard.range(0.85, 1.5), 4 * q * yard.range(0.85, 1.2)];
    const house = new Prop().add(box(w, h + 3, d), yard.pick(['#8a7c84', '#7c7488', '#94837c']), { p: [0, h / 2 - 1.5, 0], ao: 0.3 });
    house.add(taper(0.08, w * 1.2, w * 0.95, d * 1.14, d * 1.14), yard.pick(roofs), { p: [0, h + w * 0.47, 0], ao: 0.1 }).add(box(0.5 * q, 1.5 * q, 0.5 * q), '#5c5464', { p: [w * 0.28, h + w * 0.7, d * 0.2] });
    for (const [u, v] of [[-0.25, 0.4], [0.25, 0.4], [-0.25, 0.78], [0.25, 0.78]]) for (const side of [-1, 1]) if (yard.rand() < 0.6) house.lit(box(0.46 * q, 0.6 * q, 0.1), yard.pick(['#ff983c', '#ffb058']), yard.range(0.8, 1.4), { p: [u * w, h * v, (d / 2 + 0.03) * side] });
    // Along the slope, one gable or the other towards the town.
    p.merge(house, { at: [x, height(x, z), z], ry: a + yard.pick([0, 1]) * (Math.PI / 2) + yard.range(-0.2, 0.2) });
  }
  for (let k = 0, tries = 0; k < 300 && tries < 2600; tries++) {
    // A third of them stand close to the wall and look over it.
    const near = k % 3 === 0;
    const a = yard.rand() * TAU;
    const r = yard.range(38, near ? 96 : 190);
    const [x, z] = [Math.sin(a) * r, 62 + Math.cos(a) * r];
    const d = away(x, z);
    if (d < 5 || (near && d > 14) || Math.hypot(x + 35, z + 7) < 16 || taken.some(([u, v]) => Math.hypot(u - x, v - z) < 4.5)) continue;
    k++;
    const h = yard.range(6, 11.5);
    const y = height(x, z);
    p.add(cone(h * 0.26, h * 0.62, 6), yard.pick(['#3f5a48', '#46584a', '#4c6448']), { p: [x, y + h * 0.36, z], r: [0, yard.rand() * 6, 0], ao: 0.45 });
    p.add(cone(h * 0.19, h * 0.5, 6), '#4e6a50', { p: [x, y + h * 0.66, z], ao: 0.35 }).add(cone(h * 0.11, h * 0.34, 5), '#5a7856', { p: [x, y + h * 0.88, z], ao: 0.3 });
  }
  yard.put(p, { part: 'far' });
}

