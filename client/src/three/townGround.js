/** Flagstones, worn trails, meadows and the slopes behind Lastlight. */
import * as THREE from 'three';
import { BRIDGE, BROOK, FOUNTAIN, POND, TOWN_SOLIDS } from '@ascension/shared';
import { Prop, TAU, Tris, color, mix, shade } from './arenaKit.js';
import { clamp, cone, ico, lerp, rough, smoothstep } from './kit.js';

const wave = (x, z) => 0.5 + 0.3 * Math.sin(x * 0.31 + 2 + Math.sin(z * 0.27 + 1) * 1.6) + 0.2 * Math.sin(z * 0.63 + 4 + Math.sin(x * 0.52) * 1.2);

// Segment widths include the feathered verge. Grass placement and ground
// colour sample the same distance field so even the side paths stay legible.
const paths = [
  [0,23,1.25,49,2.65], [1.25,49,-.8,64,2.2], [-.8,64,0,84,2.3],
  [-24,84,24,84,2.25], [0,84,0,125,2.15],
  [1,57,24,57,1.73], [20,57,10,84,1.48], [20,57,27,37,1.33],
  [0,61,-21,61,1.56], [-21,61,-28,64,1.42], [-28,64,-42,59,1.44],
  [-42,59,-44.4,47,1.5], [-44.4,47,-44,39,1.54], [-44,39,-28,39,1.25],
  [-18,61,-12,84,1.73], [-20,84,-23,94,1.72], [-23,94,-40,91,1.65],
  [-40,91,-52,87,1.46], [-40,91,-43,107,1.19],
  [0,93,16,96,1.83], [16,96,27,98,1.43], [24,98,22,84,1.45],
  ...[-1,1].flatMap(s=>[[0,101,s*19,107,1.94],[s*19,107,s*23,94,1.62]]),
].map(([x,z,b,c,w]) => ({x,z,dx:b-x,dz:c-z,w,inv:1/((b-x)**2+(c-z)**2)}));

function lawn(x, z) {
  if (Math.abs(x)>54 || z<21 || z>128) return 1;
  let d = Math.hypot(x-FOUNTAIN.x,z-FOUNTAIN.z)-7.4;
  for (const p of paths) {
    const u=x-p.x, v=z-p.z, k=clamp((u*p.dx+v*p.dz)*p.inv,0,1);
    d=Math.min(d, Math.sqrt((u-p.dx*k)**2+(v-p.dz*k)**2)-p.w);
  }
  return smoothstep(d+(wave(x,z)-.5)*1.6,-.65,.77);
}

// A level walkable plateau. Rise in successive folds beyond the town
// boundary, except along the west beach where the ground meets the sea.
export function bank(x,z) {
  const outside = Math.max(Math.abs(x)-54,Math.abs(z-74)-52,0);
  const bay = smoothstep(-x,54,60)*(1-smoothstep(Math.abs(z-74),41,74));
  // Leave the full gate tunnel and its luminous veil clear.
  const clearGate = smoothstep(Math.hypot(x,z),21,33);
  const hill = clearGate*smoothstep(outside,0,28)*(10+4*Math.sin(x*.135)+3.7*Math.cos(z*.193));
  return -.05+lerp(hill,-3,bay);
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
  if (x>-22 || z<37 || z>62 || x<-56) return bank(x,z);
  const pond = 1 - smoothstep(Math.hypot(x - POND.x, z - POND.z), POND.r - 2.2, POND.r + 0.5);
  const brook = (1 - smoothstep(brookAt(x, z), BROOK.w / 2 - 0.8, BROOK.w / 2 + 0.3)) * 0.75;
  return bank(x,z) - 1.1 * Math.max(pond, brook);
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

export function layGround(yard) {
  const t = new Tris();
  const covered = (x,z) => lawn(x,z)<.57 || x<-48;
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


  rings(FOUNTAIN.x, FOUNTAIN.z, FOUNTAIN.r, 6.94, .83, 1.25, (x,z,r) =>
    r>6.1 ? '#cb9364' : mix('#c8b598','#ead3ad',wave(x,z)));
  // Broken limestone steps here and there, especially near the gate.
  for (let i=0; i<500; i++) {
    const x=yard.range(-27,27), z=yard.range(29,123);
    if (lawn(x,z)>.16 || Math.hypot(x,z-84)<7.7 || bed(x,z)<-.1) continue;
    const r=yard.range(.2,.57);
    stone(Array.from({length:6},(_,j)=>[x+r*Math.cos(j*TAU/6),z+r*.72*Math.sin(j*TAU/6)]),
      '#e4cba0',{drop:.02,y:-.019});
  }

  // Keep the beach and paths smooth, then widen grid spacing into the distance.
  const inner = yard.compact ? 44 : 56;
  const outer = yard.compact ? 15 : 20;
  const axis = (i) => Math.sign(i)*(Math.min(inner,Math.abs(i))*56/inner+Math.max(0,Math.abs(i)-inner)*68/outer);
  const cols2=2*(inner+outer), rows=cols2;
  const [earth,dust,grass,moss,teal,sand] = ['#b28a54','#f8d896','#88b745','#57913f','#b4cc56','#fae3ac'].map(color);
  const pts = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols2; i++) {
    const x=axis(i-cols2/2)+yard.range(-.14,.14);
    const z=74+axis(j-rows/2)+yard.range(-.14,.14);
    const w=wave(x,z);
    const c=earth.clone().lerp(dust,w*.9)
      .lerp(moss.clone().lerp(grass,smoothstep(w,.14,.69)).lerp(teal,smoothstep(w,.67,1)*.76),lawn(x,z));
    const y=bed(x,z);
    c.lerp(sand,smoothstep(-x+2*w,47,54)*(1-smoothstep(Math.abs(z-74),40,58)));
    if (y<-.12) c.lerp(color('#398f8c'),smoothstep(-y,.12,1.7));
    c.multiplyScalar(shelter(x,z));
    pts.push({p:[x,y-yard.rand()*.012,z],c});
  }
  const put = (a, b, c) => {
    const k = 0.975 + yard.rand() * 0.05;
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
  const tints = ['#89b94a', '#729d32', '#a8c846', '#6f9d45'].map(color);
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
