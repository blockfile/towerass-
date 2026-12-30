/**
 * Carpentry and masonry for the town: roofs, timbers, windows, doors and signs shared by its buildings and street furniture.
 * Everything faces +Z and is added to a Prop, so a whole building still bakes into one solid and one glowing mesh.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Prop, TAU, color, mix, shade } from './arenaKit.js';
import { box, clamp, cone, cyl, lerp, octa, part, plate, rough, taper, torus } from './kit.js';

export const WOOD = '#573d3c';
export const DARK = '#3a2a31';
export const IRON = '#3b364a';
export const BRASS = '#d0a056';
export const STONE = '#81778a';
export const WARM = '#ffa648';
export const TEAL = '#5fe0c0';

const P = () => new Prop();
const UP = new THREE.Vector3(0, 1, 0);

/** Move every point of a prop: this is how whole buildings lean and bend together. */
export function warp(p, fn) {
  for (const g of [...p.solid, ...p.glow, ...p.cloth]) {
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setXYZ(i, ...fn(pos.getX(i), pos.getY(i), pos.getZ(i)));
  }
  for (const f of p.flames) f.p = fn(...f.p);
  return p;
}

// A hand-planed beam has four narrow bevels that catch the sun at
// different angles from the broad faces. Small trim stays inexpensive.
function timber(w, l, d) {
  const x = w/2, z = d/2, cut = Math.min(x,z)*.29;
  const corners = [[x-cut,z],[-x+cut,z],[-x,z-cut],[-x,-z+cut],[-x+cut,-z],[x-cut,-z],[x,-z+cut],[x,z-cut]];
  const pos = [];
  for (let i=0; i<8; i++) {
    const a = corners[i], b = corners[(i+1)%8];
    const p = (v,y) => [v[0],y*l/2,v[1]];
    pos.push(...p(a,-1),...p(a,1),...p(b,1), ...p(a,-1),...p(b,1),...p(b,-1));
    if (i>0 && i<7) pos.push(...p(corners[0],1),...p(b,1),...p(a,1),
      ...p(corners[0],-1),...p(a,-1),...p(b,-1));
  }
  return mesh(pos);
}

/** Straight piece from a to b, w wide and d deep. */
export function beam(p, a, b, w, tint, { d = w, end = w, ...o } = {}) {
  const [from, to] = [new THREE.Vector3(...a), new THREE.Vector3(...b)];
  const dir = to.clone().sub(from);
  const l = dir.length();
  const g = end !== w ? taper(end, w, l, (d * end) / w, d)
    : w >= .19 && l > 1.35 ? timber(w,l,d) : box(w,l,d);
  g.applyMatrix4(new THREE.Matrix4().compose(from.add(to).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize()), new THREE.Vector3(1, 1, 1)));
  p.add(g, tint, { finish: Math.abs(dir.y) > .68 ? 'timber' : 'beam', ao: 0.12, ...o });
  return p;
}
/** Beams through a list of points. */
export function rail(p, points, w, tint, o) {
  for (let i = 1; i < points.length; i++) beam(p, points[i - 1], points[i], w, tint, o);
  return p;
}

const mesh = (pos) => new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
const v = (p) => new THREE.Vector3(...p);
/** Which side of the corner a, b, c does d lie on? */
const above = (a, b, c, d) => v(b).sub(v(a)).cross(v(c).sub(v(a))).dot(v(d).sub(v(a))) > 0;

/** Box-like solid from eight corners: four below and the four above them, in the same order around. `hidden`: a side nobody sees. */
export function hexa(low, high, hidden = -1) {
  const up = above(low[0], low[1], low[3], high[0]);
  const [b, t] = up ? [low, high] : [[...low].reverse(), [...high].reverse()];
  const skip = hidden < 0 || up ? hidden : (6 - hidden) % 4;
  const pos = [];
  const quad = (q, r, m, n) => pos.push(...q, ...r, ...m, ...q, ...m, ...n);
  quad(b[3], b[2], b[1], b[0]);
  quad(...t);
  for (let i = 0; i < 4; i++) if (i !== skip) quad(b[i], b[(i + 1) % 4], t[(i + 1) % 4], t[i]);
  return mesh(pos);
}

/** Box without its back, for anything set into a wall. */
function facade(w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.setIndex([...g.index.array].slice(0, 30));
  return g;
}

/** Box whose front is cut into squares of about 1.5, so that lamp light worked out per corner has corners to fall on. */
export function wall(w, h, d) {
  const back = new THREE.BoxGeometry(w, h, d);
  back.setIndex([...back.index.array].filter((_, i) => i < 24 || i >= 30));
  return mergeGeometries([back, new THREE.PlaneGeometry(w, h, Math.max(1, Math.round(w / 1.5)), Math.max(1, Math.round(h / 1.5))).translate(0, 0, d / 2)]);
}

/** Cloth: a flat polygon with two faces, the second one moved by `by`. */
export function sheet(points, by) {
  const under = points.map((p) => p.map((n, i) => n + by[i]));
  const [a, b] = above(points[0], points[1], points[2], under[0]) ? [[...points].reverse(), under] : [points, [...under].reverse()];
  const pos = [];
  for (const face of [a, b]) for (let i = 2; i < face.length; i++) pos.push(...face[0], ...face[i - 1], ...face[i]);
  return mesh(pos);
}

/** Cut a length into pieces of uneven size: [[from, to], ...]. */
function cuts(s, from, to, size) {
  const n = Math.max(1, Math.round((to - from) / size));
  const at = Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * (i + (i && i < n ? s.range(-0.22, 0.22) : 0))) / n);
  return at.slice(1).map((b, i) => [at[i], b]);
}

/** Height of a roof made by roof() at distance x from its ridge. */
export const slope = ({ w, h, flare = 1.25 }, x) => h * clamp(1 - Math.abs(x) / (w / 2), 0, 1) ** flare;

/**
 * Shingled gable roof with its ridge along Z and its eaves at y = 0.
 *   flare   above 1 the slopes sweep out at the eaves
 *   sag     how far the ridge hangs in the middle
 *   front   half width and drop of the -X side when it differs: [half, drop]; a catslide when the roof is turned
 *   only    1 or -1 for a lean-to with a single slope
 */
export function roof(s, { w, h, l, tint, courses = 6, size = 1.5, flare = 1.25, sag = 0.18, thick = 0.15, trim = DARK, ridge, patch, front, only, edge = 0.3 }) {
  const p = P();
  const dip = (z, k) => -sag * k * (1 - ((2 * z) / l) ** 2)
    + Math.min(.38,w*.042) * (2*z/l)**6 * (1-k)**2;
  const sides = { 1: [w / 2, 0], '-1': front ?? [w / 2, 0] };
  const on = (side, k, z, lift = 0) => {
    const [half, drop] = sides[side];
    const y = (q) => -drop + (h + drop) * Math.max(0, q) ** flare;
    const from = clamp(k, 0.04, 0.98);
    const [dx, dy] = [half * 0.02, y(from + 0.02) - y(from)];
    const len = Math.hypot(dx, dy) || 1;
    return [side * (half * (1 - k) + (dy / len) * lift), y(k) + (dx / len) * lift + dip(z, k), z];
  };
  for (const side of only ? [only] : [-1, 1]) {
    for (let c = 0; c < courses; c++) {
      const k1 = Math.min(1, (c + 1.12) / courses);
      for (const [z0, z1] of cuts(s, -l / 2, l / 2, size)) {
        const k0 = (c - s.range(0, 0.16)) / courses;
        const old = patch && s.rand() < 0.1;
        const t = old ? patch : shade(tint, s.range(0.84, 1.13) * lerp(0.92, 1.06, c / courses));
        const lip = thick * s.range(0.95, 1.35);
        const low = [on(side, k0, z0, 0.03), on(side, k0, z1, 0.03), on(side, k1, z1, -0.05), on(side, k1, z0, -0.05)];
        const high = [on(side, k0, z0, lip), on(side, k0, z1, lip), on(side, k1, z1, thick * 0.45), on(side, k1, z0, thick * 0.45)];
        p.add(hexa(low, high, 2), t, { finish: 'slate', ao: 0.23, vary: 0.02 });
      }
    }
    // An under-eave and gold fillet trace a continuous curve even at a
    // distance. Wooden knee braces are tucked up under the gable ends.
    if (w >= 4 && l >= 3) {
      for (const z of [-l/2,l/2]) {
        const lip = on(side,0,z);
        const [x,y] = lip;
        beam(p,[x-side*.14,y-.18,z],[x-side*.78,y-.78,z],.125,trim);
        p.add(cyl(.085,.032,.38,7),BRASS,{p:[x-side*.15,y-.25,z]});
      }
    }
    // Barge boards along both gables.
    for (const end of [-1, 1]) {
      const z = (end * l) / 2;
      const n = w > 7 ? 4 : 3;
      for (let i = 0; i < n; i++) {
        const [a, b] = [on(side, i / n - (i ? 0 : 0.03), z, 0.02), on(side, (i + 1) / n, z, 0.02)];
        const drop = ([x, y, q]) => [x, y - edge, q];
        const out = ([x, y, q]) => [x, y, q + end * 0.12];
        p.add(hexa([drop(a), drop(b), drop(out(b)), drop(out(a))], [a, b, out(b), out(a)]), trim, { finish: 'beam', ao: 0.1 });
        if (w >= 3.8) {
          const edgePoint = ([x,y]) => [x,y-edge*.61,z+end*.127];
          beam(p,edgePoint(a),edgePoint(b),.044,'#e2b374',{d:.052});
        }
      }
    }
  }
  if (!only && w >= 4) for (const side of [-1,1]) {
    const z = side*(l/2+.05);
    p.add(cyl(.06,.14,.62,8), trim, {p:[0,h+.29,z]})
      .add(cyl(.145,.135,.05,8), BRASS, {p:[0,h+.55,z]})
      .add(octa(.12), BRASS, {p:[0,h+.75,z],s:[.89,1.62,.89]});
  }
  for (const [z0, z1] of cuts(s, -l / 2 - 0.08, l / 2 + 0.08, 0.8)) p.add(taper(0.16, 0.5, 0.26, z1 - z0 - 0.03, z1 - z0 - 0.03), shade(ridge ?? shade(tint, 1.25), s.range(0.88, 1.1)), { p: [0, h + 0.1 + dip((z0 + z1) / 2, 1), (z0 + z1) / 2], ao: 0.15 });
  return p;
}

/** Wall that fills the gable of a roof() of the given shape standing at `at`; `wide` is the width of the wall below it. */
export function gable(p, shape, { at = [0, 0, 0], ry = 0, wide, tint, depth = 0.3, foot = 0.4 }) {
  const n = 4;
  const side = Array.from({ length: n }, (_, i) => { const x = (wide / 2) * (1 - i / n); return [x, slope(shape, x) - 0.03]; });
  const pts = [[-wide / 2, -foot], [wide / 2, -foot], ...side, [0, shape.h - 0.05], ...side.map(([x, y]) => [-x, y]).reverse()];
  p.add(plate(pts, depth), tint, { p: at, r: [0, ry, 0], ao: 0.16 });
  return p;
}

/** Pointed hat in shingled rings. `lean` moves its tip sideways: [x, z]. */
export function hat(s, { r, h, sides = 8, courses = 6, tint, flare = 1.35, lean = [0, 0], tip = BRASS }) {
  const p = P();
  const rad = (k) => r * (1 - k) ** flare + 0.04;
  const at = (k) => [lean[0] * k * k, h * k, lean[1] * k * k];
  for (let i = 0; i < courses; i++) {
    const [a, b] = [i / courses, (i + 1.1) / courses];
    const [m, n] = [at(a), at(Math.min(1, b))];
    const g = cyl(rad(Math.min(1, b)), rad(a) * 1.07, n[1] - m[1], sides);
    const pos = g.attributes.position;
    for (let v = 0; v < pos.count; v++) if (pos.getY(v) > 0) pos.setXYZ(v, pos.getX(v) + n[0] - m[0], pos.getY(v), pos.getZ(v) + n[2] - m[2]);
    p.add(g, shade(tint, s.range(0.9, 1.1)), { p: [m[0], (m[1] + n[1]) / 2, m[2]], finish: 'slate', ao: 0.28, vary: 0.045 });
  }
  if (tip) p.add(octa(0.2), tip, { p: [lean[0], h + 0.22, lean[1]], s: [1, 2, 1], ao: 0 });
  return p;
}

/**
 * Striped canvas or boards between two rectangles, one above the other: awnings and tent roofs.
 *   low, high   { w, d, y, z }
 *   flare       above 1 the cloth hangs in a curve
 *   valance     length of the scalloped edge
 */
export function canopy(s, { low, high, tints, stripe = 0.95, rows = 3, flare = 1.2, thick = 0.07, valance = 0, faces = [0, 1, 2, 3] }) {
  const p = P();
  const corner = (r, i) => [[-r.w / 2, r.y, (r.z ?? 0) + r.d / 2], [r.w / 2, r.y, (r.z ?? 0) + r.d / 2], [r.w / 2, r.y, (r.z ?? 0) - r.d / 2], [-r.w / 2, r.y, (r.z ?? 0) - r.d / 2]][i % 4];
  for (const f of faces) {
    const [a, b, c, d] = [corner(low, f), corner(low, f + 1), corner(high, f), corner(high, f + 1)];
    const n = Math.max(3, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / stripe / 2) * 2 + 1);
    const on = (u, k) => {
      const [x0, x1] = [lerp(a[0], b[0], u), lerp(c[0], d[0], u)];
      const [z0, z1] = [lerp(a[2], b[2], u), lerp(c[2], d[2], u)];
      return [lerp(x0, x1, k), lerp(low.y, high.y, k ** flare), lerp(z0, z1, k)];
    };
    const out = [[0, 0.05, 0.05], [0.05, 0.05, 0], [0, 0.05, -0.05], [-0.05, 0.05, 0]][f];
    for (let i = 0; i < n; i++) {
      const [u, w] = [i / n, (i + 1) / n];
      const tint = shade(tints[i % tints.length], s.range(0.95, 1.05));
      for (let j = 0; j < rows; j++) p.add(sheet([on(u, j / rows), on(w, j / rows), on(w, (j + 1) / rows), on(u, (j + 1) / rows)], [0, -thick, 0]), tint, { ao: 0.06, vary: 0.04 });
      if (!valance) continue;
      const [m, o] = [on(u, 0), on(w, 0)].map((e) => e.map((q, x) => q + (x === 1 ? 0 : out[x])));
      const hang = ([x, y, z], q) => [x, y - valance * q, z];
      const hem = Array.from({length:9},(_,j) => {
        const t = j*Math.PI/8;
        return hang(m.map((v,axis) => lerp(v,o[axis],.5-.5*Math.cos(t))), .43+.57*Math.sin(t));
      });
      p.add(sheet([m,...hem,o], [-out[0],0,-out[2]]), tint, { ao:.27, vary:.015 });
      const piping = [];
      for (let j=1; j<hem.length; j++) {
        const a=hem[j-1], b=hem[j], up=v=>[v[0],v[1]+.039,v[2]];
        piping.push(...a,...b,...up(b),...a,...up(b),...up(a));
      }
      p.add(mesh(piping).translate(out[0]*.1,0,out[2]*.1), '#ffdb8c',{vary:0});
    }
  }
  return p;
}

/** Protruding blocks on the four faces of a w x h x d wall standing on `y`. */
export function stones(p, s, { w, h, d, at = [0, 0, 0], tint, n = 24, faces = [0, 1, 2, 3] }) {
  for (let i = 0; i < n; i++) {
    const f = faces[i % faces.length];
    const [span, out] = f % 2 ? [d, w / 2] : [w, d / 2];
    const [bw, bh] = [s.range(0.5, 1), s.range(0.26, 0.42)];
    const u = s.range(-0.5, 0.5) * (span - bw);
    const ry = [0, Math.PI / 2, Math.PI, -Math.PI / 2][f];
    p.add(facade(bw, bh, 0.16), shade(tint, s.range(0.82, 1.2)), { p: [at[0] + Math.cos(ry) * u + Math.sin(ry) * out, at[1] + bh / 2 + s.rand() * (h - bh), at[2] - Math.sin(ry) * u + Math.cos(ry) * out], r: [0, ry, 0] });
  }
  return p;
}

/** Alternating corner stones. */
export function quoins(p, s, { w, h, d, at = [0, 0, 0], tint, size = 0.46, corners = [0, 1, 2, 3] }) {
  const n = Math.max(1, Math.round(h / size));
  for (const c of corners) {
    const [x, z] = [[1, 1], [1, -1], [-1, -1], [-1, 1]][c];
    for (let i = 0; i < n; i++) {
      const [a, b] = i % 2 ? [0.72, 0.44] : [0.44, 0.72];
      p.add(box(a, (h / n) * 0.94, b), shade(tint, s.range(0.86, 1.14)), { p: [at[0] + x * (w / 2 - a / 2 + 0.07), at[1] + ((i + 0.5) * h) / n, at[2] + z * (d / 2 - b / 2 + 0.07)], ao: 0.14 });
    }
  }
  return p;
}

const facing = (tint, power, h) => (x, y) => mix(tint, '#c2401c', clamp(0.35 + (y / h) * 0.75, 0, 0.7)).multiplyScalar(power * lerp(1.15, 0.8, clamp(y / h + 0.5, 0, 1)));

/**
 * Window with a frame, bars and a sill. Its centre is at `at`.
 *   light     null for a dark one
 *   pointed   gothic top
 *   shutters  colour of open shutters; flowers: list of blossom colours; hood: colour of a small roof
 */
export function pane(p, s, { at, ry = 0, w = 0.8, h = 1.2, frame = DARK, light = WARM, power = s.range(0.95, 1.4), bars = [1, 1], sill = true, pointed = false, shutters, flowers, hood }) {
  const q = P();
  const rounded = !pointed && !hood && w > .55;
  const tip = rounded ? Math.min(.48,w*.37) : w * 0.8;
  const top = pointed ? [[w / 2, h / 2], [w * 0.36, h / 2 + tip * 0.52], [0, h / 2 + tip], [-w * 0.36, h / 2 + tip * 0.52], [-w / 2, h / 2]] : null;
  const fan = Array.from({length:11},(_,i) => [w/2*Math.cos(i*Math.PI/10),h/2+tip*Math.sin(i*Math.PI/10)]);
  const glass = rounded ? new THREE.ShapeGeometry(new THREE.Shape([[-w/2,-h/2],[w/2,-h/2],...fan].map(v=>new THREE.Vector2(...v))))
    : pointed ? new THREE.ShapeGeometry(new THREE.Shape([[-w / 2, -h / 2], [w / 2, -h / 2], ...top].map(([x, y]) => new THREE.Vector2(x, y)))) : new THREE.PlaneGeometry(w, h, 1, 2);
  if (light) q.glow.push(part(glass, facing(color(light), power, h), { p: [0, 0, 0.1], ao: 0, vary: 0.05 }));
  else q.add(glass, '#454468', { p: [0, 0, 0.1], ao: 0.5 });
  const t = Math.min(0.13, w * 0.16);
  for (const x of [-1, 1]) q.add(facade(t, h + t, 0.26), frame, { p: [x * (w / 2 + t * 0.4), 0, 0.07], ao: 0.1 });
  if (rounded) {
    // Recessed semicircular fanlight with a warm metal inner reveal.
    const rim = (offset,z) => fan.map(([x,y],i) => [x+offset*Math.cos(Math.PI*i/10),y+offset*Math.sin(Math.PI*i/10),z]);
    for (const [inside,outside,tint] of [[rim(0,.19),rim(t,.18),frame],[rim(-.014,.195),rim(.019,.195),BRASS],[rim(0,.1),rim(0,.19),DARK]]) {
      const pos=[];
      for (let i=1;i<fan.length;i++) pos.push(...inside[i-1],...outside[i-1],...outside[i],
        ...inside[i-1],...outside[i],...inside[i]);
      q.add(mesh(pos),tint,{ao:.12,vary:.02});
    }
    for (const i of [2,5,8]) {
      const [x,y]=fan[i];
      const l=Math.hypot(x,y-h/2);
      q.add(new THREE.PlaneGeometry(.032,l),frame,{p:[x/2,(y+h/2)/2,.129],r:[0,0,-Math.atan2(x,y-h/2)]});
    }
    q.add(facade(w+.12,.084,.22),frame,{p:[0,h/2,.07]});
  } else if (pointed) rail(q, top.map(([x, y]) => [x * 1.08, y + 0.02, 0.07]), t, frame, { d: 0.26 });
  else q.add(facade(w + t * 2.4, t * 1.2, 0.3), frame, { p: [0, h / 2 + t * 0.5, 0.07] });
  const strip = (sx, sy, x, y) => q.add(new THREE.PlaneGeometry(sx, sy), frame, { p: [x, y, 0.13], ao: 0 });
  for (let i = 1; i <= bars[0]; i++) {
    const tall = pointed && i === (bars[0] + 1) / 2 ? tip * 0.9 : 0;
    strip(0.06, h + tall, (i / (bars[0] + 1) - 0.5) * w, tall / 2);
  }
  for (let i = 1; i <= bars[1]; i++) strip(w, 0.06, 0, (i / (bars[1] + 1) - 0.5) * h);
  if (sill) q.add(facade(w + 0.32, 0.12, 0.4), shade(frame, 1.3), { p: [0, -h / 2 - 0.05, 0.1] });
  if (shutters) for (const x of [-1, 1]) {
    const leaf = P().add(box(w * 0.52, h * 1.02, 0.07), shutters, { finish: 'timber', p: [x * w * 0.27, 0, 0], ao: 0.2 });
    for (const y of [-0.3, 0.3]) leaf.add(facade(w * 0.46, 0.09, 0.05), shade(shutters, 0.66), { p: [x * w * 0.27, y * h, 0.05] });
    q.merge(leaf, { at: [x * (w / 2 + t), 0, 0.1], ry: -x * s.range(0.18, 0.5) });
  }
  if (flowers) {
    q.add(taper(w + 0.3, w + 0.12, 0.26, 0.34, 0.26), WOOD, { p: [0, -h / 2 - 0.06, 0.27] });
    q.add(rough(new THREE.BoxGeometry(w + 0.26, 0.2, 0.36, Math.max(2, Math.round(w * 2.4)), 1, 1), 0.06, Math.round(w * 9)), '#5c7a4e', { p: [0, -h / 2 + 0.12, 0.28], ao: 0.35, vary: 0.16 });
    const n = Math.max(3, Math.round((w + 0.2) / 0.26));
    for (let i = 0; i < n; i++) q.add(octa(s.range(0.09, 0.13)), flowers[i % flowers.length], { p: [((i + 0.5) / n - 0.5) * (w + 0.16), -h / 2 + 0.22 + s.range(-0.06, 0.05), 0.32 + s.range(-0.08, 0.1)], r: [s.rand(), s.rand() * 3, 0], ao: 0.15 });
  }
  if (hood) q.add(taper(w + 0.3, w + 0.6, 0.28, 0.1, 0.55, -0.2), hood, { p: [0, h / 2 + 0.24, 0.22] });
  p.merge(q, { at, ry });
  return p;
}

/** Plank door with its foot at `at`, set in a surround of stone blocks (or timber when `stone` is null). */
export function door(p, s, { at, ry = 0, w = 1.6, h = 2.6, tint = '#6b4438', stone = STONE, leaves = 1, metal = IRON, glow }) {
  const q = P();
  const top = (x) => (stone ? h - w * 0.36 * ((2 * x) / w) ** 2 : h);
  const n = Math.round(w / 0.36);
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n - 0.5) * w, ((i + 1) / n - 0.5) * w];
    const row = (y) => [[a, y(a), 0.13], [b, y(b), 0.13], [b, y(b), -0.05], [a, y(a), -0.05]];
    q.add(hexa(row(() => 0), row(top)), shade(tint, s.range(0.8, 1.2)), { p: [0, 0, s.range(-0.015, 0.015)], finish: 'timber', ao: 0.25 });
  }
  for (const y of [0.55, h * 0.66]) for (const x of leaves > 1 ? [-1, 1] : [0]) q.add(facade(leaves > 1 ? w * 0.42 : w * 0.86, 0.12, 0.06), metal, { p: [x * w * 0.25, y, 0.16] });
  for (const x of leaves > 1 ? [-1, 1] : [1]) q.add(w > 1.4 ? torus(0.12, 0.03, 6) : octa(0.08), BRASS, { p: [x * w * (leaves > 1 ? 0.09 : 0.32), h * 0.42, 0.2], ao: 0 });
  if (glow) q.lit(octa(0.17), glow, 1.5, { p: [0, h * 0.8, 0.13], s: [1, 1.2, 0.3] });
  const side = w / 2 + 0.17;
  if (stone) {
    const rows = w > 1.4 ? 5 : 4;
    const spring = h - w * 0.36;
    for (const x of [-1, 1]) for (let i = 0; i < rows; i++) q.add(facade(i % 2 ? 0.34 : 0.48, (spring / rows) * 0.95, 0.42), shade(stone, s.range(0.86, 1.14)), { p: [x * (side + (i % 2 ? 0 : 0.06)), ((i + 0.5) * spring) / rows, 0.08] });
    const m = w > 1.4 ? 7 : 5;
    for (let i = 0; i < m; i++) {
      const a = Math.PI * ((i + 0.5) / m);
      const key = i === (m - 1) / 2;
      q.add(taper(w * (3.2 / m) * 0.62, w * (3.2 / m) * 0.48, key ? 0.52 : 0.36, 0.44, 0.44), shade(stone, key ? 1.3 : s.range(0.9, 1.15)), { p: [Math.cos(a) * side, spring + 0.05 + Math.sin(a) * w * 0.44, key ? 0.13 : 0.08], r: [0, 0, a - Math.PI / 2], ao: 0.08 });
    }
  } else {
    for (const x of [-1, 1]) q.add(box(0.26, h + 0.1, 0.36), DARK, { p: [x * (side - 0.02), (h + 0.1) / 2, 0.08] });
    q.add(box(w + 0.9, 0.3, 0.42), DARK, { p: [0, h + 0.16, 0.08] });
  }
  p.merge(q, { at, ry });
  return p;
}

/** Brick stack that narrows, with a cap and pots. Foot at `at`. */
export function chimney(p, s, { at, w = 0.9, h = 3, tint = '#7a5550', pots = 2, d = w, ry = 0 }) {
  const q = P();
  const n = Math.max(2, Math.round(h / 0.8));
  for (let i = 0; i < n; i++) {
    const k = lerp(1, 0.8, i / n);
    q.add(taper(w * (k - 0.02), w * k, h / n, d * (k - 0.02), d * k), shade(tint, s.range(0.88, 1.12)), { p: [s.range(-0.03, 0.03), (i + 0.5) * (h / n), s.range(-0.03, 0.03)], r: [0, s.range(-0.05, 0.05), 0], ao: 0.12 });
  }
  q.add(box(w * 1.02, 0.16, d * 1.02), shade(tint, 1.25), { p: [0, h - 0.34, 0] });
  q.add(taper(w * 1.16, w * 0.94, 0.22, d * 1.16, d * 0.94), shade(tint, 0.8), { p: [0, h + 0.1, 0] });
  for (let i = 0; i < pots; i++) q.add(cyl(0.12, 0.17, 0.42, 6), '#8f5a46', { p: [((i + 0.5) / pots - 0.5) * w * 0.8, h + 0.4, 0] });
  p.merge(q, { at, ry });
  return p;
}

/** Glass lantern hanging from `at`. */
export function lantern(p, at, k = 1, { light = WARM, power = 1.55, metal = IRON, drop = 0.3 } = {}) {
  const [x, y, z] = at;
  const q = P();
  q.add(box(0.04, drop, 0.04), metal, { p: [0, -drop / 2, 0] });
  const spun = rows => new THREE.LatheGeometry(rows.map(([r,y])=>new THREE.Vector2(r,y-drop)),10);
  q.add(spun([[.3,-.24],[.28,-.21],[.14,-.14],[.066,-.04],[.045,0]]),metal,{ao:.15});
  q.add(spun([[.282,-.25],[.3,-.235],[.28,-.211]]),BRASS);
  q.lit(spun([[.092,-.64],[.176,-.56],[.209,-.41],[.183,-.23]]),light,power);
  for (let i=0;i<4;i++) {
    const a=i*TAU/4;
    const at=(r,y)=>[Math.cos(a)*r,y-drop,Math.sin(a)*r];
    rail(q,[at(.17,-.23),at(.211,-.42),at(.15,-.58),at(.094,-.65)],.023,metal);
  }
  q.add(spun([[.038,-.78],[.08,-.68],[.158,-.6],[.16,-.573]]),BRASS);
  p.merge(q, { at: [x, y, z], k });
  return p;
}

// ---- signs

/** Flat emblems about 1.6 wide, centred on the origin. draw(geometry, options) adds one piece. */
const SYMBOLS = {
  anvil(draw) {
    draw(plate([[-0.82, 0.3], [-0.36, 0.08], [-0.2, 0.02], [-0.16, -0.16], [-0.4, -0.3], [-0.4, -0.48], [0.46, -0.48], [0.46, -0.3], [0.22, -0.16], [0.26, 0.02], [0.62, 0.1], [0.62, 0.34], [-0.4, 0.34]], 0.1));
    draw(box(0.5, 0.2, 0.12), { p: [0.2, 0.64, 0], r: [0, 0, 0.5] });
    draw(box(0.09, 0.62, 0.08), { p: [0.02, 0.56, 0], r: [0, 0, 1.75] });
  },
  scales(draw) {
    draw(box(0.09, 1.1, 0.1), { p: [0, 0, 0] });
    draw(box(1.36, 0.09, 0.1), { p: [0, 0.42, 0], r: [0, 0, 0.1] });
    draw(box(0.62, 0.1, 0.12), { p: [0, -0.56, 0] });
    draw(octa(0.13), { p: [0, 0.6, 0], s: [1, 1, 0.5] });
    for (const x of [-1, 1]) {
      const y = 0.42 + x * 0.068;
      for (const e of [-1, 1]) draw(box(0.035, 0.52, 0.05), { p: [x * 0.64 + e * 0.12, y - 0.25, 0], r: [0, 0, e * 0.48] });
      draw(plate([[-0.3, 0], [0.3, 0], [0.16, -0.16], [-0.16, -0.16]], 0.12), { p: [x * 0.64, y - 0.47, 0] });
    }
  },
  banner(draw) {
    draw(box(0.09, 1.5, 0.1), { p: [-0.5, -0.02, 0] });
    draw(octa(0.13), { p: [-0.5, 0.8, 0], s: [1, 1.3, 0.6] });
    draw(plate([[-0.44, 0.6], [0.72, 0.5], [0.42, 0.2], [0.72, -0.12], [-0.44, -0.2]], 0.09));
  },
  key(draw) {
    draw(torus(0.27, 0.085, 10), { p: [0, 0.46, 0], s: [1, 1, 0.7] });
    draw(box(0.13, 0.98, 0.1), { p: [0, -0.24, 0] });
    draw(box(0.34, 0.12, 0.1), { p: [0.2, -0.66, 0] });
    draw(box(0.26, 0.12, 0.1), { p: [0.17, -0.42, 0] });
    draw(box(0.3, 0.09, 0.12), { p: [0, 0.14, 0] });
  },
  bed(draw) {
    draw(box(0.1, 0.74, 0.1), { p: [-0.68, -0.2, 0] });
    draw(box(0.1, 0.46, 0.1), { p: [0.7, -0.34, 0] });
    draw(box(1.36, 0.2, 0.1), { p: [0, -0.32, 0] });
    draw(plate([[-0.6, -0.2], [-0.6, 0], [-0.32, 0.03], [-0.24, -0.2]], 0.1));
    draw(plate([[-0.18, -0.2], [-0.1, 0.02], [0.3, 0.08], [0.64, -0.06], [0.64, -0.2]], 0.1));
    draw(plate([[0.2, 0.86], [0.02, 0.74], [-0.04, 0.54], [0.04, 0.34], [0.24, 0.24], [0.44, 0.28], [0.24, 0.4], [0.18, 0.56], [0.24, 0.72], [0.4, 0.8]], 0.08));
  },
  flask(draw) {
    draw(plate([[-0.16, 0.72], [0.16, 0.72], [0.16, 0.22], [0.62, -0.34], [0.5, -0.72], [-0.5, -0.72], [-0.62, -0.34], [-0.16, 0.22]], 0.1));
    draw(box(0.5, 0.13, 0.13), { p: [0, 0.74, 0] });
  },
  tower(draw) {
    draw(plate([[-0.42, -0.7], [0.42, -0.7], [0.3, 0.3], [0.42, 0.36], [0.42, 0.62], [0.2, 0.62], [0.2, 0.48], [0.1, 0.48], [0.1, 0.72], [-0.1, 0.72], [-0.1, 0.48], [-0.2, 0.48], [-0.2, 0.62], [-0.42, 0.62], [-0.42, 0.36], [-0.3, 0.3]], 0.1));
  },
};

/** An emblem in self-lit metal, so that it still reads in the shade. */
export function symbol(p, id, { at = [0, 0, 0], ry = 0, k = 1, tint = '#ffcf8a', power = 0.86 } = {}) {
  const q = P();
  SYMBOLS[id]((g, o) => q.lit(g, tint, power, o));
  p.merge(q, { at, ry, k });
  return p;
}

const BOARDS = {
  shield: [[-0.92, 0.86], [0, 1], [0.92, 0.86], [0.88, -0.1], [0.55, -0.72], [0, -1.08], [-0.55, -0.72], [-0.88, -0.1]],
  round: Array.from({ length: 10 }, (_, i) => [Math.sin(((i + 0.5) / 10) * TAU), Math.cos(((i + 0.5) / 10) * TAU)]),
  pennon: [[-0.95, 1], [0.95, 1], [0.95, -1.05], [0, -0.72], [-0.95, -1.05]],
  plaque: [[-0.7, 1.02], [0.7, 1.02], [0.98, 0.72], [0.98, -0.72], [0.7, -1.02], [-0.7, -1.02], [-0.98, -0.72], [-0.98, 0.72]],
  arched: [[-0.98, 0.5], [-0.62, 0.92], [0, 1.1], [0.62, 0.92], [0.98, 0.5], [0.98, -0.8], [-0.98, -0.8]],
};

/** Hanging sign: two chains, a rimmed board, a raised emblem on both faces. Hangs from `at`. */
export function sign(p, id, { at, ry = 0, k = 1, shape = 'round', board = '#3d2a34', rim = BRASS, tint, drop = 0.4 }) {
  const q = P();
  const pts = BOARDS[shape];
  const top = Math.max(...pts.map((e) => e[1]));
  const y = -drop - top;
  q.add(plate(pts.map(([a, b]) => [a * 1.1, b * 1.1]), 0.1), rim, { p: [0, y, 0], ao: 0.3 });
  q.add(plate(pts, 0.18), board, { p: [0, y, 0], ao: 0.2 });
  for (const x of [-0.55, 0.55]) q.add(box(0.05, drop + 0.3, 0.05), IRON, { p: [x, -drop / 2, 0], ao: 0 });
  for (const face of [0, Math.PI]) symbol(q, id, { at: [0, y, face ? -0.12 : 0.12], ry: face, tint });
  p.merge(q, { at, ry, k });
  return p;
}

/** Scroll-work arm that carries a sign, reaching along +Z from the wall at `at`. */
export function bracket(p, at, l, k = 1) {
  const [x, y, z] = at;
  beam(p, [x, y, z], [x, y, z + l], 0.12 * k, IRON);
  beam(p, [x, y - 0.8 * k, z], [x, y - 0.05, z + l * 0.62], 0.08 * k, IRON);
  p.add(torus(0.17 * k, 0.04 * k, 8), IRON, { p: [x, y - 0.24 * k, z + 0.26 * k], r: [0, Math.PI / 2, 0], ao: 0 });
  p.add(octa(0.13 * k), BRASS, { p: [x, y, z + l + 0.05], ao: 0 });
  return p;
}

/** Pinned papers on a board of w x h in the XY plane: notes, a drawing, wax seals. Lines, not letters. */
export function papers(p, s, { at, w, h, n = 7 }) {
  const cols = Math.ceil(Math.sqrt((n * w) / h));
  const rows = Math.ceil(n / cols);
  for (let i = 0; i < n; i++) {
    const [pw, ph] = [Math.min(0.62, (w / cols) * s.range(0.72, 0.95)), Math.min(0.8, (h / rows) * s.range(0.74, 0.98))];
    const q = P();
    q.add(box(pw, ph, 0.02), shade(s.pick(['#e8d8b8', '#dcc7a0', '#efe4cc']), s.range(0.9, 1.05)), { ao: 0.08 });
    const lines = 2 + Math.floor(s.rand() * 3);
    if (i % 4 === 1) q.add(cone(pw * 0.26, ph * 0.42, 4), '#6a5560', { p: [0, ph * 0.08, 0.012], s: [1, 1, 0.02], ao: 0 });
    else for (let k = 0; k < lines; k++) q.add(box(pw * s.range(0.4, 0.74), 0.028, 0.01), '#6a5560', { p: [-pw * 0.05, ph * (0.28 - k * 0.15), 0.012], ao: 0 });
    q.add(octa(0.045), i % 3 ? '#a5333f' : BRASS, { p: i % 3 ? [pw * 0.26, -ph * 0.34, 0.02] : [0, ph * 0.43, 0.02], s: [1, 1, 0.5], ao: 0 });
    p.merge(q, { at: [at[0] + ((i % cols) + 0.5 - cols / 2) * (w / cols) + s.range(-0.04, 0.04), at[1] + (rows / 2 - Math.floor(i / cols) - 0.5) * (h / rows) + s.range(-0.04, 0.04), at[2] + (i % 2) * 0.012], rz: s.range(-0.12, 0.12) });
  }
  return p;
}
