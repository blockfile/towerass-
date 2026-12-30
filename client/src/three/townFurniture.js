/** Street furniture of the town. Each maker is (s, options) => Prop, facing +Z with its feet at y = 0. */
import * as THREE from 'three';
import { Prop, TAU, shade } from './arenaKit.js';
import { box, cone, cyl, dodeca, ico, lerp, octa, plate, rough, taper, torus } from './kit.js';
import { curve, limb } from './sky.js';
import { BRASS, DARK, IRON, STONE, WARM, WOOD, beam, canopy, hat, lantern, papers, rail, symbol } from './townKit.js';

const P = () => new Prop();
const FRUIT = ['#c8463c', '#d98a34', '#8fa04a', '#b8506a', '#e0b04a'];

/** Barrel, 1.1 high. `open` shows what is in it: a colour, or 'water'. */
export function barrel(s, { tint = '#7a5342', h = 1.1, r = 0.42, open } = {}) {
  const p = P();
  const tube = (top, bottom, height) => new THREE.CylinderGeometry(top, bottom, height, 14, 1, true);
  p.add(tube(r * 1.12, r * 0.9, h / 2), shade(tint, s.range(0.9, 1.1)), { p: [0, h * 0.25, 0], finish:'timber', ao: 0.25 }).add(tube(r * 0.9, r * 1.12, h / 2), tint, { p: [0, h * 0.75, 0], finish:'timber', ao: 0 });
  for (const [y, k] of [[0.18, 1.05], [0.5, 1.15], [0.82, 1.05]]) p.add(tube(r * k, r * k, 0.08), IRON, { p: [0, y * h, 0], ao: 0 });
  const inside = open === 'water' ? '#4a6a86' : open ? shade(open, 0.6) : shade(tint, 1.25);
  p.add(new THREE.CircleGeometry(r * 0.9, 14), inside, { p: [0, h - 0.03, 0], r: [-Math.PI / 2, 0, 0], ao: 0 }).add(new THREE.CircleGeometry(r * 0.9, 9), tint, { p: [0, 0.01, 0], r: [Math.PI / 2, 0, 0], ao: 0 });
  if (open && open !== 'water') for (let i = 0; i < 6; i++) p.add(octa(0.15), shade(open, s.range(0.85, 1.2)), { p: [Math.cos(i) * r * 0.45, h + 0.06, Math.sin(i * 1.4) * r * 0.45], r: [i, i, 0], ao: 0.2 });
  return p;
}

/** Slatted crate, k wide. `goods` fills it with fruit of that colour (or a mix with true). */
export function crate(s, { k = 0.8, h = 0.7, tint = '#8a6248', goods } = {}) {
  const p = P().add(box(k * 0.92, h * 0.94, k * 0.92), shade(tint, 0.6), { p: [0, h * 0.47, 0] });
  for (const x of [-1, 1]) {
    for (const y of [0.17, 0.5, 0.83]) p.add(box(k, h * 0.26, 0.05), shade(tint, s.range(0.88, 1.15)), { p: [0, y * h, x * k * 0.48], ao: 0.1 }).add(box(0.05, h * 0.26, k), shade(tint, s.range(0.84, 1.1)), { p: [x * k * 0.48, y * h, 0], ao: 0.1 });
    p.add(box(0.09, h * 1.02, 0.09), shade(tint, 0.76), { p: [x * k * 0.48, h * 0.5, k * 0.48] });
  }
  if (goods) for (let i = 0; i < 7; i++) p.add(ico(k * 0.17), goods === true ? s.pick(FRUIT) : shade(goods, s.range(0.86, 1.16)), { p: [((i % 3) - 1) * k * 0.28, h + s.range(-0.02, 0.05), (Math.floor(i / 3) - 1) * k * 0.28], r: [i, i * 2, 0], ao: 0.35 });
  return p;
}

export function sack(s, { tint = '#b09876', k = 1 } = {}) {
  return P().add(rough(dodeca(0.4 * k), 0.05, 3 + Math.floor(s.rand() * 9)), shade(tint, s.range(0.88, 1.1)), { p: [0, 0.32 * k, 0], s: [1, 1.05, 0.86], ao: 0.4 }).add(cone(0.2 * k, 0.3 * k, 6), tint, { p: [0.03, 0.8 * k, 0], r: [Math.PI, 0, 0.12] }).add(torus(0.1 * k, 0.03, 6), WOOD, { p: [0.03, 0.72 * k, 0], r: [Math.PI / 2, 0, 0] });
}

/** A loose group of barrels, about 2.4 wide. */
export function barrels(s, { n = 3 } = {}) {
  const p = P();
  const spots = [[-0.55, 0.05], [0.45, -0.15], [0.05, 0.75], [1.3, 0.3]];
  for (let i = 0; i < Math.min(n, 4); i++) p.merge(barrel(s, { h: s.range(1, 1.2), open: i === 1 ? 'water' : undefined }), { at: [spots[i][0], 0, spots[i][1]], ry: s.rand() * 3 });
  if (n > 3) p.merge(barrel(s), { at: [-0.05, 1.5, -0.1], rz: Math.PI / 2, ry: 0.3 });
  return p;
}

/** A stack of crates with a sack beside it, about 2.4 wide. */
export function crates(s, { goods = true } = {}) {
  return P()
    .merge(crate(s, { k: 1, h: 0.8 }), { at: [-0.5, 0, -0.1], ry: 0.12 })
    .merge(crate(s, { k: 0.9, h: 0.66, goods }), { at: [0.56, 0, 0.05], ry: -0.2 })
    .merge(crate(s, { k: 0.8, h: 0.62 }), { at: [-0.44, 0.8, -0.1], ry: -0.28 })
    .merge(sack(s), { at: [0.05, 0, 0.86], ry: 1 });
}

/** Street lamp, 3.9 high. `arms` 1 or 2; `light` null leaves it dark. */
export function lampPost(s, { h = 3.4, arms = 2, light = WARM, tint = IRON, stone = STONE } = {}) {
  const p = P();
  p.add(cyl(0.4, 0.5, 0.28, 6), shade(stone, 0.9), { p: [0, 0.14, 0] }).add(cyl(0.26, 0.38, 0.3, 6), stone, { p: [0, 0.42, 0] });
  p.add(cyl(0.08, 0.14, h - 0.5, 6), tint, { p: [0, 0.5 + (h - 0.5) / 2, 0] });
  for (const [y, r] of [[0.75, 0.2], [h * 0.55, 0.15], [h - 0.25, 0.17]]) p.add(cyl(r * 0.8, r, 0.12, 6), shade(tint, 1.35), { p: [0, y, 0] });
  p.add(octa(0.15), BRASS, { p: [0, h + 0.22, 0], s: [1, 2, 1], ao: 0 });
  for (const side of arms > 1 ? [-1, 1] : [1]) {
    rail(p, curve([[0, h - 0.5, 0], [side * 0.3, h - 0.1, 0], [side * 0.62, h + 0.05, 0], [side * 0.86, h - 0.12, 0]], 5), 0.07, tint);
    lantern(p, [side * 0.8, h - 0.06, 0], 1.25, { metal: tint, light: light ?? '#3c3654', power: light ? 1.45 : 1, drop: 0.12 });
  }
  return p;
}

/** Roofed well, 3.5 high. Footprint radius 1.35. */
export function well(s, { tint = STONE, tiles = '#5c4660' } = {}) {
  const p = P();
  p.add(cyl(1.42, 1.5, 0.16, 10), shade(tint, 0.8), { p: [0, 0.08, 0] });
  for (let j = 0; j < 2; j++) for (let i = 0; i < 9; i++) {
    const a = ((i + j / 2) / 9) * TAU;
    p.add(box(0.76, 0.4, 0.36), shade(tint, s.range(0.84, 1.16)), { p: [Math.sin(a) * 1.04, 0.36 + j * 0.41, Math.cos(a) * 1.04], r: [0, a, 0], ao: 0.16 });
  }
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; p.add(box(0.74, 0.14, 0.5), shade(tint, s.range(1.05, 1.25)), { p: [Math.sin(a) * 1.05, 1.05, Math.cos(a) * 1.05], r: [0, a, 0] }); }
  p.add(cyl(0.86, 0.86, 0.05, 10), '#33506a', { p: [0, 0.62, 0], ao: 0 });
  for (const x of [-1, 1]) {
    beam(p, [x * 1.08, 0.9, 0], [x * 1.02, 2.75, 0], 0.18, WOOD);
    beam(p, [x * 1.04, 2.2, 0], [x * 0.5, 2.72, 0], 0.11, WOOD);
  }
  beam(p, [-1.35, 2.75, 0], [1.35, 2.75, 0], 0.18, DARK);
  p.add(cyl(0.14, 0.14, 1.9, 7), '#7a5a48', { p: [0, 1.85, 0], r: [0, 0, Math.PI / 2] }).add(cyl(0.2, 0.2, 0.5, 7), '#a89272', { p: [0, 1.85, 0], r: [0, 0, Math.PI / 2] });
  rail(p, [[1, 1.85, 0], [1.34, 1.85, 0], [1.34, 1.5, 0], [1.56, 1.5, 0]], 0.07, IRON);
  p.add(box(0.035, 0.5, 0.035), '#a89272', { p: [0, 1.5, 0.18] }).add(cyl(0.22, 0.17, 0.34, 8), '#7a5342', { p: [0, 1.1, 0.18] }).add(torus(0.21, 0.025, 8, Math.PI), IRON, { p: [0, 1.25, 0.18] });
  p.merge(hat(s, { r: 1.75, h: 1.5, sides: 4, courses: 4, tint: tiles, flare: 1.25, lean: [0.14, 0] }), { at: [0, 2.8, 0], ry: Math.PI / 4 });
  return p;
}

export function chair() {
  const p = P();
  for (const x of [-0.36, 0.36]) {
    for (const z of [-0.26, 0.26]) p.add(taper(0.12, 0.09, 0.47, 0.12, 0.09), IRON, { p: [x, 0.235, z] });
    beam(p, [x, 0.42, -0.28], [x, 1.34, -0.42], 0.1, IRON);
    p.add(octa(0.095), BRASS, { p: [x, 1.36, -0.42] });
  }
  p.add(box(0.95, 0.11, 0.72), '#905436', { p: [0, 0.5, 0] });
  for (const y of [0.85, 1.1]) p.add(box(0.87, 0.21, 0.08), '#ac6742', { p: [0, y, -0.36], r: [-0.15, 0, 0] });
  p.add(octa(0.12), BRASS, { p: [0, 1.1, -0.31], s: [1, 1.5, 0.4] });
  return p;
}

/** Bench, 2.2 wide, seat at 0.55: long enough for two. */
export function bench(s, { tint = '#7a5645', back = true, stone = STONE } = {}) {
  const p = P();
  for (const x of [-0.8, 0.8]) p.add(taper(0.3, 0.38, 0.46, 0.62, 0.72), shade(stone, s.range(0.88, 1.08)), { p: [x, 0.23, 0] });
  for (const z of [-0.2, 0.02, 0.24]) p.add(box(2.2, 0.09, 0.2), shade(tint, s.range(0.86, 1.14)), { p: [0, 0.51, z], r: [0, s.range(-0.012, 0.012), 0] });
  if (!back) return p;
  for (const x of [-0.8, 0.8]) beam(p, [x, 0.4, -0.3], [x, 1.28, -0.5], 0.13, IRON);
  for (const [y, z] of [[0.82, -0.36], [1.08, -0.42]]) p.add(box(2.2, 0.2, 0.08), shade(tint, s.range(0.88, 1.12)), { p: [0, y, z], r: [-0.22, 0, 0] });
  return p;
}

/**
 * Signpost with one board per direction, 3.6 high. Boards carry emblems, not words.
 *   arms  [{ to: yaw the board points along (0 is +Z), symbol }]
 */
export function signpost(s, { arms = [{ to: Math.PI, symbol: 'tower' }, { to: -Math.PI / 2, symbol: 'anvil' }, { to: Math.PI / 2, symbol: 'scales' }] } = {}) {
  const p = P();
  p.add(rough(cyl(0.45, 0.62, 0.36, 7), 0.05, 4), STONE, { p: [0, 0.18, 0] });
  beam(p, [0, 0.2, 0], [0.07, 3.5, 0], 0.2, WOOD);
  p.add(cone(0.2, 0.34, 4), IRON, { p: [0.07, 3.66, 0], r: [0, Math.PI / 4, 0] });
  arms.forEach(({ to, symbol: id }, i) => {
    const q = P();
    q.add(plate([[0.12, -0.26], [1.3, -0.26], [1.66, 0], [1.3, 0.26], [0.12, 0.26], [0.02, 0]], 0.09), shade('#8a6450', s.range(0.88, 1.12)), { ao: 0.15 });
    for (const face of [0, Math.PI]) symbol(q, id, { at: [0.8, 0, face ? -0.07 : 0.07], ry: face, k: 0.27, power: 0.85 });
    p.merge(q, { at: [0.05, 3 - i * 0.62, 0], ry: to - Math.PI / 2, rz: s.range(-0.05, 0.05) });
  });
  return p;
}

const wheel = (s, r, tint = WOOD) => {
  const p = P().add(torus(r, 0.09, 12), tint, { ao: 0.1 }).add(torus(r + 0.07, 0.035, 12), IRON, { ao: 0 }).add(cyl(0.13, 0.13, 0.26, 7), IRON, { r: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 4; i++) p.add(box(r * 1.96, 0.075, 0.07), shade(tint, 1.15), { r: [0, 0, (i / 4) * Math.PI], ao: 0 });
  return p;
};

/** Hand cart with its load, 3.6 long with the shafts resting on the ground towards +X. */
export function cart(s, { load = 'hay' } = {}) {
  const p = P();
  const bed = P();
  for (let i = 0; i < 5; i++) bed.add(box(2.3, 0.1, 0.27), shade('#7d5a48', s.range(0.86, 1.12)), { p: [0, 0, (i - 2) * 0.28] });
  for (const z of [-1, 1]) {
    for (const y of [0.24, 0.52]) bed.add(box(2.4, 0.2, 0.07), shade('#7d5a48', s.range(0.8, 1.05)), { p: [0, y, z * 0.72], r: [z * 0.14, 0, 0] });
    for (const x of [-1, 0, 1]) bed.add(box(0.09, 0.74, 0.09), DARK, { p: [x, 0.3, z * 0.77], r: [z * 0.14, 0, 0] });
    beam(bed, [0.9, -0.05, z * 0.52], [2.7, -0.12, z * 0.42], 0.1, WOOD);
  }
  for (const x of [-1.16, 1.16]) bed.add(box(0.07, 0.42, 1.44), '#6c4c3e', { p: [x, 0.26, 0] });
  if (load === 'hay') for (let i = 0; i < 7; i++) bed.add(rough(ico(0.5), 0.12, i + 3), shade('#c49a4e', s.range(0.8, 1.15)), { p: [s.range(-0.8, 0.8), 0.42 + (i % 2) * 0.28, s.range(-0.34, 0.34)], s: [1.1, 0.7, 0.9], ao: 0.4 });
  else {
    bed.merge(barrel(s), { at: [-0.6, 0.05, 0.05] }).merge(crate(s, { k: 0.8, goods: true }), { at: [0.35, 0.05, 0.1], ry: 0.2 }).merge(sack(s), { at: [0.95, 0.05, -0.2] });
  }
  p.merge(bed, { at: [0, 0.86, 0], rz: -0.26 });
  for (const z of [-1, 1]) p.merge(wheel(s, 0.68), { at: [-0.2, 0.75, z * 0.98], rz: s.rand() });
  p.add(cyl(0.06, 0.06, 2.1, 6), IRON, { p: [-0.2, 0.75, 0], r: [Math.PI / 2, 0, 0] });
  return p;
}

/** Stone planter with flowers. Footprint radius 0.85. */
export function planter(s, { tint = STONE, blossoms = ['#e07a8a', '#e8c070', '#b88ae0'] } = {}) {
  const p = P();
  const profile = [[.63,0],[.68,.07],[.57,.17],[.59,.29],[.72,.49],[.83,.58],[.84,.68],[.9,.7],[.9,.78],[.79,.81],[.74,.7]];
  p.add(new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),18),tint,{ao:.4,vary:.025});
  p.add(cyl(.78,.78,.04,16),'#392735',{p:[0,.69,0]});
  p.add(new THREE.CylinderGeometry(.86,.86,.036,18,1,true),BRASS,{p:[0,.65,0]});
  // Folded leaves and cups of five petals instead of a solid canopy.
  const spray = (a,r,y,w,reach,drop) => {
    const v = (u,h,offset) => [Math.sin(a)*u+Math.cos(a)*offset,h,Math.cos(a)*u-Math.sin(a)*offset];
    const base=v(r,y,0), left=v(r+reach*.44,y+.11,-w), right=v(r+reach*.44,y+.11,w);
    const mid=v(r+reach*.5,y+.19,0), tip=v(r+reach,y+drop,0);
    const points = [base,left,mid,base,mid,right,tip,mid,left,tip,right,mid];
    return new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(points.flat(),3));
  };
  for (let i=0;i<68;i++) {
    const u=i/68, a=i*2.4;
    p.add(spray(a,.5*u,.74+.24*(1-u),.11+.04*Math.sin(a),.49+.15*Math.cos(a),.36-u*.6),
      i%2 ? '#40815b' : '#70a447',{ao:.48});
  }
  for (let i=0;i<14;i++) {
    const a=i*2.4, r=.68*Math.sqrt(i/14), y=1.38-r*.4+s.range(-.07,.08);
    const pos = [];
    for (let j=0;j<5;j++) {
      const t = j*TAU/5;
      const at = (q,u,v) => [Math.cos(q)*u,v,Math.sin(q)*u];
      const l=at(t-.58,.086,.04), b=at(t,.132,.088), right=at(t+.58,.086,.04);
      pos.push(0,0,0,...right,...b,0,0,0,...b,...l);
    }
    const center=[Math.cos(a)*r,y,Math.sin(a)*r];
    p.add(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(pos,3)),
      s.pick(blossoms),{p:center,r:[Math.sin(a)*.54,0,-Math.cos(a)*.54],ao:.48});
    p.add(octa(.048),'#ffe096',{p:[center[0],y+.033,center[2]]});
  }
  return p;
}

/** Roofed board with pinned papers, 2.6 wide and 3 high. */
export function noticeBoard(s, { w = 2.4, n = 9, tiles = '#7a3a44' } = {}) {
  const p = P();
  for (const x of [-1, 1]) {
    beam(p, [x * (w / 2 + 0.05), 0, 0], [x * (w / 2), 2.5, 0], 0.19, WOOD);
    p.add(rough(ico(0.28), 0.06, 5), STONE, { p: [x * (w / 2 + 0.05), 0.08, 0], s: [1.2, 0.7, 1.1] });
  }
  p.add(box(w, 1.5, 0.1), '#8a6852', { p: [0, 1.6, 0] });
  for (const y of [0.82, 2.38]) p.add(box(w + 0.1, 0.14, 0.2), DARK, { p: [0, y, 0] });
  papers(p, s, { at: [0, 1.6, 0.07], w: w - 0.3, h: 1.3, n });
  for (const side of [-1, 1]) for (let i = 0; i < 4; i++) p.add(box((w + 0.7) / 4 - 0.02, 0.1, 0.62), shade(tiles, s.range(0.85, 1.15)), { p: [((i + 0.5) / 4 - 0.5) * (w + 0.7), 2.66, side * 0.24], r: [side * 0.62, 0, 0] });
  p.add(box(w + 0.8, 0.12, 0.16), DARK, { p: [0, 2.86, 0] });
  return p;
}

/** String of pennants between two points, hanging `dip` low. Ends are given in world or local space alike: [x, y, z]. */
export function bunting(s, { from = [-4, 4, 0], to = [4, 4, 0], dip = 0.8, tints = ['#c44a50', '#e0a83e', '#4fa28e', '#7a5cab', '#e4d3b2'], lamps = false } = {}) {
  const p = P();
  const l = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  const n = Math.max(3, Math.round(l / 0.62));
  const on = (k) => [lerp(from[0], to[0], k), lerp(from[1], to[1], k) - dip * 4 * k * (1 - k), lerp(from[2], to[2], k)];
  const m = Math.max(4, Math.round(l / 1.6));
  rail(p, Array.from({ length: m + 1 }, (_, i) => on(i / m)), 0.035, DARK, { ao: 0 });
  const ry = -Math.atan2(to[2] - from[2], to[0] - from[0]);
  for (let i = 0; i < n; i++) {
    const at = on((i + 0.5) / n);
    if (lamps && i % 4 === 2) lantern(p, at, 0.8, { drop: 0.1 });
    else p.add(plate([[-0.21, 0], [0.21, 0], [0, -0.5]], 0.025), shade(tints[i % tints.length], s.range(0.92, 1.08)), { p: at, r: [s.range(-0.3, 0.3), ry, 0], ao: 0.1 });
  }
  return p;
}
/**
 * Market stall with a striped awning: 3.2 wide, 2.2 deep, 3.1 high.
 *   sells  'fruit', 'potions', 'cloth' or 'bread'
 */
export function stall(s, { tints = ['#4f8f86', '#e4d3b2'], sells = 'fruit' } = {}) {
  const p = P();
  const wood = '#80604c';
  for (const x of [-1.45, 1.45]) {
    beam(p, [x, 0, 0.8], [x, 2.35, 0.86], 0.13, WOOD);
    beam(p, [x, 0, -0.85], [x, 2.95, -0.85], 0.13, WOOD);
  }
  for (let i = 0; i < 8; i++) p.add(box(0.36, 0.84, 0.07), shade(wood, s.range(0.84, 1.14)), { p: [(i - 3.5) * 0.375, 0.5, 0.74], ao: 0.25 });
  p.add(box(3.2, 0.1, 1.15), shade(wood, 1.2), { p: [0, 0.96, 0.34] });
  p.merge(canopy(s, { low: { w: 3.5, d: 2.5, y: 2.36, z: 0.12 }, high: { w: 3.1, d: 0.12, y: 3.05, z: -0.75 }, tints, stripe: 0.5, rows: 2, valance: 0.3, faces: [0] }));
  if (sells === 'fruit') for (let i = 0; i < 3; i++) p.merge(crate(s, { k: 0.86, h: 0.3, goods: FRUIT[(i * 2) % 5] }), { at: [(i - 1) * 0.98, 1.08, 0.3], rx: 0.3, ry: s.range(-0.08, 0.08) });
  if (sells === 'potions') for (let i = 0; i < 9; i++) {
    const [x, z] = [(i - 4) * 0.33, i % 2 ? 0.55 : 0.2];
    p.lit(cyl(0.06, 0.13, 0.26, 6), ['#ff5a5a', '#5ab4ff', '#7ee08a', '#ffb648', '#c58aff'][(i * 3) % 5], 0.9, { p: [x, 1.14, z] }).add(cyl(0.05, 0.05, 0.16, 5), '#cbbfd0', { p: [x, 1.34, z] });
  }
  if (sells === 'cloth') for (let i = 0; i < 6; i++) p.add(cyl(0.14, 0.14, 0.95, 7), ['#a8424e', '#4d6fa0', '#c89a44', '#6d5496', '#58806a'][i % 5], { p: [(i % 3 - 1) * 0.95, 1.16 + Math.floor(i / 3) * 0.24, 0.3 + (i % 2) * 0.12], r: [Math.PI / 2, 0, s.range(-0.2, 0.2)], ao: 0.15 });
  if (sells === 'bread') for (let i = 0; i < 10; i++) p.add(rough(ico(0.2), 0.03, i + 1), shade('#c58a4c', s.range(0.84, 1.12)), { p: [(i % 5 - 2) * 0.56, 1.13 + Math.floor(i / 5) * 0.02, 0.12 + Math.floor(i / 5) * 0.44], s: [1.3, 0.72, 0.9], r: [0, s.rand(), 0], ao: 0.3 });
  p.merge(crate(s, { k: 0.7 }), { at: [-1, 0, -0.3], ry: 0.2 }).merge(sack(s), { at: [0.9, 0, -0.35] });
  lantern(p, [1.2, 2.42, 0.62], 0.9);
  return p;
}

/** Monument to those who climb: a figure hauling itself up a broken spire of the Tower, lamp raised. About 6.4 high, footprint radius 1.7. */
export function climber(s, { tint = '#8f8a9e', bronze = '#6f8f86', light = WARM } = {}) {
  const p = P();
  p.add(cyl(1.6, 1.75, 0.3, 8), shade(tint, 0.78), { p: [0, 0.15, 0] }).add(cyl(1.3, 1.45, 0.3, 8), shade(tint, 0.95), { p: [0, 0.45, 0] });
  p.add(taper(1.36, 1.6, 1.1, 1.2, 1.44), shade(tint, 0.86), { p: [0, 1.15, 0], ao: 0.3 }).add(box(1.62, 0.18, 1.46), shade(tint, 1.12), { p: [0, 1.76, 0] });
  p.add(box(0.96, 0.52, 0.06), BRASS, { p: [0, 1.18, 0.7], r: [-0.07, 0, 0] });
  symbol(p, 'tower', { at: [0, 1.18, 0.77], k: 0.27, tint: '#3a2a31', power: 1 });
  // The crag.
  p.add(rough(taper(0.7, 1.3, 1.9, 0.55, 1), 0.12, 6), shade(tint, 0.9), { p: [-0.12, 2.75, -0.12], r: [0, 0.2, 0.05], ao: 0.3 });
  p.add(rough(taper(0.32, 0.72, 1.6, 0.3, 0.6), 0.09, 9), shade(tint, 1.04), { p: [-0.28, 4.35, -0.2], r: [0, 0.5, 0.08], ao: 0.15 });
  // The climber: one knee up, one arm reaching, a pack and a rope.
  const j = { hip: [0.2, 3.5, 0.42], chest: [0.14, 4.25, 0.36], neck: [0.14, 4.52, 0.38] };
  const lit = shade(bronze, 1.12);
  p.add(limb([j.hip, [0.17, 3.9, 0.44], j.chest], [0.24, 0.25, 0.33], { seg: 6 }), bronze, { ao: 0.2 });
  p.add(taper(0.52, 0.46, 0.56, 0.3, 0.34), shade(bronze, 0.72), { p: [0.2, 4.1, 0.78], r: [-0.1, 0.1, 0] }).add(cyl(0.12, 0.12, 0.62, 6), shade(bronze, 0.85), { p: [0.2, 4.46, 0.78], r: [0, 0, Math.PI / 2] });
  p.add(limb([j.hip, [-0.18, 3.42, 0.66], [-0.22, 2.86, 0.42]], [0.2, 0.17, 0.12], { seg: 6 }), lit, { ao: 0.1 }).add(box(0.24, 0.16, 0.42), shade(bronze, 0.7), { p: [-0.22, 2.78, 0.46] });
  p.add(limb([[0.3, 3.45, 0.42], [0.56, 2.9, 0.42], [0.5, 2.25, 0.26]], [0.21, 0.16, 0.12], { seg: 6 }), bronze, { ao: 0.1 }).add(box(0.24, 0.16, 0.42), shade(bronze, 0.7), { p: [0.5, 2.18, 0.32] });
  p.add(limb([[-0.12, 4.36, 0.34], [-0.36, 4.62, 0.3], [-0.3, 5.0, 0.06]], [0.15, 0.12, 0.09], { seg: 6 }), lit, { ao: 0 });
  p.add(limb([[0.4, 4.36, 0.36], [0.66, 4.8, 0.36], [0.6, 5.42, 0.3]], [0.15, 0.12, 0.09], { seg: 6 }), lit, { ao: 0 });
  p.add(rough(ico(0.23, 1), 0.02, 3), lit, { p: [0.12, 4.78, 0.34], s: [0.92, 1.1, 1], ao: 0.1 }).add(cyl(0.36, 0.38, 0.05, 8), shade(bronze, 0.7), { p: [0.12, 4.88, 0.36], r: [0.12, 0, 0.06], ao: 0 }).add(cyl(0.15, 0.23, 0.22, 8), shade(bronze, 0.8), { p: [0.12, 5, 0.36], r: [0.12, 0, 0.06], ao: 0 });
  p.add(plate([[-0.3, 0.1], [0.34, 0.1], [0.5, -1.15], [0.1, -0.95], [-0.2, -1.2]], 0.06), '#8a4650', { p: [0.16, 4.3, 0.66], r: [0.16, 0.1, 0], ao: 0.25 });
  p.lit(octa(0.24), light, 2.2, { p: [0.6, 5.84, 0.3], s: [0.85, 1.2, 0.85] }).add(torus(0.2, 0.03, 6), BRASS, { p: [0.6, 5.6, 0.3], r: [Math.PI / 2, 0, 0], ao: 0 }).add(cone(0.24, 0.2, 6), BRASS, { p: [0.6, 6.2, 0.3], ao: 0 });
  return p;
}
