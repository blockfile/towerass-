/**
 * The Tower: one hundred floors through eight regions, with its town, mountains and sky.
 * Every storey is four units high and a hero is about two, so the whole thing stands four hundred units tall.
 * Each region is baked into two meshes (stone and light), which are culled separately while the camera climbs.
 */
import * as THREE from 'three';
import { Prop, TAU, arch, banner, color, column, crystal, hot, island, mix, shade, skull, stairs, statue } from './arenaKit.js';
import { bake, box, clamp, cone, cyl, ico, lerp, octa, part, plate, rough, seeded, smoothstep, solidMaterial, taper, torus } from './kit.js';
import { cloudGeometry, curve, disposeScene, limb, motes, skyDome, starField, taperRadii } from './sky.js';
import { terraces } from './terraces.js';
import { groveLayer, treeShape, meadowShape } from './grove.js';
import { masonry } from './surfaces.js';
import { softDot } from './textures.js';

export const STOREY = 4;
export const FLOORS = 100;
export const TOP = STOREY * FLOORS;
/** Height of the middle of a floor. */
export const floorY = (floor) => (floor - 0.5) * STOREY;
/** Where the ring around a floor sits. The last floor is the open platform on top. */
export function ringAt(floor) {
  if (floor >= FLOORS) return { y: TOP + 0.6, r: 8.4 };
  const id = regionAt(floor).id;
  return { y: floorY(floor), r: radiusAt(floor) + (id === 'celestial' ? 2.6 : id === 'unknown' ? 1.3 : 0.75) };
}
export const floorAt = (y) => clamp(Math.floor(y / STOREY) + 1, 1, FLOORS);

const REGION = [
  { id: 'entrance', from: 1, to: 5, r: [21, 19.4], sides: 16, stone: '#6a5f74', trim: '#8f8092', light: '#ff983c' },
  { id: 'forest', from: 6, to: 10, r: [17.8, 17], sides: 16, stone: '#5c6260', trim: '#6f8068', light: '#a0e070' },
  { id: 'wastes', from: 11, to: 20, r: [16.6, 14.8], sides: 12, stone: '#8a5650', trim: '#a8705e', light: '#ff9450' },
  { id: 'abyss', from: 21, to: 30, r: [14.2, 13.2], sides: 14, stone: '#3c4a5c', trim: '#56707c', light: '#3fe0c8' },
  { id: 'frost', from: 31, to: 40, r: [12.8, 11.4], sides: 12, stone: '#7c93b0', trim: '#c0d0e2', light: '#74d0ff' },
  { id: 'celestial', from: 41, to: 50, r: [9.6, 9], sides: 16, stone: '#9a94b4', trim: '#d0c8dc', light: '#bca8ff' },
  { id: 'kings', from: 51, to: 75, r: [11.4, 8.6], sides: 16, stone: '#6c5a78', trim: '#b89c80', light: '#ffb058' },
  { id: 'unknown', from: 76, to: 100, r: [7.8, 3.4], sides: 6, stone: '#3e3660', trim: '#6a58a0', light: '#8e66ff' },
];
const regionAt = (floor) => REGION.find((g) => floor <= g.to);
/** Radius of the tower at a floor, not counting ledges and ornaments. */
export function radiusAt(floor) {
  const g = regionAt(clamp(floor, 1, FLOORS));
  return lerp(g.r[0], g.r[1], (clamp(floor, 1, FLOORS) - g.from) / Math.max(1, g.to - g.from));
}

function dice(seed) {
  const rand = seeded(seed);
  return { rand, range: (a, b) => a + (b - a) * rand(), pick: (l) => l[Math.floor(rand() * l.length)] };
}
const P = () => new Prop();
/** Point on a circle; angle 0 faces +Z, where the gate is. */
const on = (a, r) => [Math.sin(a) * r, Math.cos(a) * r];

// Reuse the profile during the build. part() copies and transforms its vertices.
const panes = new Map();
/** A window: dark reveal, lit pane, sill. */
function pane(p, a, r, y, { w = 0.7, h = 1.5, light, power = 1.5, frame, pointed = true }) {
  const [x, z] = on(a, r);
  const [u, v] = on(a, r + 0.06);
  // A recessed lancet, with the silhouette continuing through the glass.
  const archPane = (width, height, depth) => {
    const key = [width,height,depth,pointed].join('/');
    if (panes.has(key)) return panes.get(key);
    const half = width * .5, crown = height * .5, spring = crown - half * .63;
    const peak = pointed ? crown + half * .8 : crown + half * .37;
    const shape = plate([[-half,-crown],[half,-crown],[half,spring],[half*.82,crown],
      [half*.48,(peak+crown)*.5],[0,peak],[-half*.48,(peak+crown)*.5],[-half*.82,crown],[-half,spring]],depth);
    panes.set(key,shape);
    return shape;
  };
  p.add(archPane(w+.36,h+.36,.3),frame,{p:[x,y,z],r:[0,a,0],ao:.12});
  const pane = archPane(w,h,.34);
  if (light) p.lit(pane,light,power,{p:[u,y,v],r:[0,a,0]});
  else p.add(pane,'#1c2432',{p:[u,y,v],r:[0,a,0]});
  if (w > .6) {
    const [cx,cz] = on(a,r+.25);
    p.add(box(.046,h+.08,.064), frame,{p:[cx,y,cz],r:[0,a,0]});
    p.add(box(w,.06,.07),frame,{p:[cx,y+h*.29,cz],r:[0,a,0]});
  }
}

/** Turned wall that leaves out the two facets in front, where the gate goes through. profile: [[radius, y], ...] from the bottom up. */
function openWall(profile, n) {
  return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), n - 2, TAU / n, TAU - (2 * TAU) / n);
}

/** One plain storey: wall, cornice, corner piers, windows. `open` storeys have the gate in front. */
function storey(p, s, g, floor, { lit = 0.62, piers = true, each = 2, window = {}, turn = 0, wide = 0.4, open = false } = {}) {
  const y = (floor - 1) * STOREY;
  const r = radiusAt(floor);
  const n = g.sides;
  const stone = shade(g.stone, s.range(0.92, 1.08));
  const tenth = floor % 10 === 0;
  const trim = shade(g.trim, tenth ? 1.1 : s.range(0.9, 1));
  if (open) {
    p.add(openWall([[r, 0], [r * 0.985, STOREY]], n), stone, { p: [0, y, 0], ao: 0.16, vary: 0.05 });
    p.add(openWall([[r - 0.4, -0.4], [r + wide * 0.4, -0.4], [r + wide, 0], [r - 0.6, 0]], n), trim, { p: [0, y + STOREY, 0], ao: 0.3, vary: 0.04 });
  } else {
    p.add(cyl(r * 0.985, r, STOREY, n), stone, { p: [0, y + STOREY / 2, 0], r: [0, turn, 0], ao: 0.16, vary: 0.05 });
    p.add(cyl(r + wide + (tenth ? 0.9 : 0), r + wide * 0.4, tenth ? 0.7 : 0.4, n), trim, { p: [0, y + STOREY - 0.2, 0], r: [0, turn, 0], ao: 0.3, vary: 0.04 });
  }
  const flat = r * Math.cos(Math.PI / n);
  for (let k = 0; k < n; k++) {
    if (piers && !(open && k === 0)) {
      const [x, z] = on(turn + (k / n) * TAU, r - 0.05);
      p.add(box(0.62, STOREY - 0.3, 0.62), shade(g.trim, 0.86), { p: [x, y + STOREY / 2 - 0.1, z], r: [0, turn + (k / n) * TAU, 0], ao: 0.12 });
    }
    if ((k + floor) % each) continue;
    const a = turn + ((k + 0.5) / n) * TAU;
    if (open && Math.abs(Math.sin(a / 2)) < 0.3) continue;
    pane(p, a, flat - 0.02, y + STOREY * 0.48, { light: s.rand() < lit ? g.light : null, power: s.range(0.85, 1.35), frame: shade(g.trim, 0.8), ...window });
  }
}

/** The outer stair: one unbroken climb around the whole tower, with a lantern every few steps. */
function stairway(props) {
  const s = dice(77);
  let a = 0.62;
  const per = 14;
  for (let k = 0; k < FLOORS * per; k++) {
    const y = (k / per) * STOREY + 0.2;
    const floor = floorAt(y);
    const g = regionAt(floor);
    const p = props[REGION.indexOf(g)];
    const loose = g.id === 'unknown' || g.id === 'celestial';
    const r = radiusAt(floor) + (loose ? 2.2 : 1.05) + (g.id === 'entrance' ? 0.2 : 0);
    a += 0.78 / r;
    if (loose && s.rand() < 0.16) continue;
    const [x, z] = on(a, r);
    p.add(box(0.8, loose ? 0.24 : 0.5, 1.9), shade(g.trim, s.range(0.86, 1.06)), { p: [x, y + (loose ? Math.sin(k) * 0.1 : 0), z], r: [0, a - Math.PI / 2 + Math.PI / 2, 0], ao: 0.2 });
    if (!loose && k % 5 === 0) {
      const [u, v] = on(a, r - 0.35);
      p.add(taper(0.4, 0.2, 1.4, 1.2, 0.2), shade(g.stone, 0.85), { p: [u, y - 0.9, v], r: [0, a, 0] });
    }
    if (k % 7 === 3) {
      const [u, v] = on(a, r + 0.86);
      p.add(box(0.09, 1.1, 0.09), shade(g.stone, 0.6), { p: [u, y + 0.7, v] });
      p.lit(octa(0.17), g.light, 2.1, { p: [u, y + 1.36, v], s: [1, 1.4, 1] });
    }
  }
}

function hangingGarden(object, ledges, time) {
  const rng = seeded(131);
  const focus = { value: new THREE.Vector2() };
  const p = { shade:'#153c42', leaf:'#6caa65', grass:'#6eb186', bloom:'#ff91ab' };
  const flowers = [];
  for (const [x,y,z,r] of ledges) {
    const a = Math.atan2(x,z);
    for (let i=0; i<10; i++) {
      const u = a+(rng()-.5)*.19, d = Math.hypot(x,z)+r*2;
      flowers.push([d*Math.sin(u),y+.07,d*Math.cos(u),1+rng(),u]);
    }
  }
  groveLayer(object, treeShape(p,9,false), ledges, 50, time, focus)(0,0);
  groveLayer(object, meadowShape(p,'flowers',3), flowers, 50, time, focus)(0,0);
}

// ---- the gate

/** Where the way in lies: `floor` is the height of its threshold, `face` the front of the arch, `veil` the light at the end. */
export const GATE = { width: 8, floor: 1.6, spring: 10, rise: 5.9, face: 23.6, wall: 19.4, veil: 8.6 };

/** Outline of a pointed opening, from the left foot over the top to the right foot. */
function opening(w, spring, rise, foot, n = 16) {
  const top = Array.from({ length: n + 1 }, (_, i) => {
    const a = Math.PI * (1 - i / n);
    return [(Math.cos(a) * w) / 2, spring + Math.sin(a) ** 1.25 * rise];
  });
  return [[-w / 2, foot], ...top, [w / 2, foot]];
}
/** Inner faces of a passage with that outline between two depths. */
function passage(line, near, far) {
  const pos = [];
  for (let i = 0; i < line.length - 1; i++) {
    const [[ax, ay], [bx, by]] = [line[i], line[i + 1]];
    pos.push(ax, ay, near, bx, by, far, ax, ay, far, ax, ay, near, bx, by, near, bx, by, far);
  }
  return new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
}
/** Slab in XY with the outline cut out of it. */
function framed(outer, line, depth) {
  const shape = new THREE.Shape(outer.map(([x, y]) => new THREE.Vector2(x, y)));
  shape.holes.push(new THREE.Path(line.map(([x, y]) => new THREE.Vector2(x, y))));
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
}

/** Stair, arch and the lit hall behind it. A hero can walk up and in: nothing stands in the way. */
function gateway(p, s, g) {
  const { width: w, floor, spring, rise, wall, veil } = GATE;
  // Stair: the height of the ground in shared/town.js runs through the middle of every step.
  const run = 0.85;
  for (let i = 0; i < 9; i++) {
    const last = i === 8;
    const z = last ? (25.1 + wall) / 2 : 31.9 - (i + 0.5) * run;
    const top = last ? floor : 0.1 + i * 0.2;
    const deep = last ? 25.1 - wall : run + 0.05;
    for (let k = 0; k < 7; k++) p.add(box(13 / 7 - 0.04, top + 1.8, deep), shade(g.trim, s.range(0.88, 1.1)), { p: [(k - 3) * (13 / 7), (top - 1.8) / 2, z], ao: 0.12 });
  }
  for (const side of [-1, 1]) {
    p.add(box(1.1, 4, 3.4), shade(g.trim, 0.92), { p: [side * 7.1, 0.3, 26.9], ao: 0.3 }).add(box(1.3, 0.28, 3.6), g.trim, { p: [side * 7.1, 2.4, 26.9] });
    p.add(box(1.1, 3.2, 3.6), shade(g.trim, 0.86), { p: [side * 7.1, -0.2, 30.4], ao: 0.3 }).add(box(1.4, 0.28, 3.8), g.trim, { p: [side * 7.1, 1.5, 30.4] });
    p.add(cyl(0.26, 0.42, 1.1, 6), '#3a3448', { p: [side * 7.1, 2.1, 31.3] }).add(cyl(0.78, 0.34, 0.5, 7), '#4c445e', { p: [side * 7.1, 2.8, 31.3] }).lit(octa(0.55), '#ff9a48', 2.4, { p: [side * 7.1, 3.7, 31.3], s: [0.8, 1.6, 0.8] });
  }

  // The front of the first four storeys, and the arch before it.
  p.add(framed([[-8.2, 0], [8.2, 0], [8.2, 16.4], [-8.2, 16.4]], opening(w, spring, rise, 0.4), 0.9), shade(g.stone, 0.96), { p: [0, 0, wall - 0.4], ao: 0.1 });
  p.merge(arch(s, { w, h: 8.4, depth: 4.4, pier: 2.4, tint: shade(g.stone, 1.06), trim: g.trim, style: 'pointed', course: 1.05 }), { at: [0, 1.4, 21.4] });
  // The portal is a vaulted arch with nested bronze ribs and inlaid lights.
  for (const sign of [-1,1]) {
    for (const [dr,depth,size,tint] of [[0,23.74,.13,'#ae7851'],[.34,23.78,.046,'#ffcc74'],[.62,23.65,.18,'#634a54']]) {
      const x = (4.08+dr)*sign;
      const spine = new THREE.CatmullRomCurve3([
        [x,1.6], [x,6.2], [x,9.7], [x*.94,11.7], [x*.63,14.1+dr], [x*.29,15.34+dr], [0,16+dr],
      ].map(([px,y])=>new THREE.Vector3(px,y,depth)));
      p.add(new THREE.TubeGeometry(spine,36,size,7,false),tint,{vary:.025,ao:.08});
      if (dr === .34) for (let i=1;i<15;i++) {
        const pt = spine.getPointAt(i/15);
        p.lit(octa(.088), '#ffda83', 1.9, {p:pt.toArray(),s:[.92,1.85,1]});
      }
    }
    for (const y of [2.4,3,9.6,10.1]) p.add(cyl(.56,.54,.21,16),'#dbb57c',{p:[sign*4.39,y,23.68]});
  }
  for (const r of [.81,1.22]) p.add(torus(r,.065,40),'#e7c687',{p:[0,16.87,23.89]});
  p.lit(octa(.58),'#7bfff0',1.64,{p:[0,16.87,23.98],s:[.79,1.37,.52]});
  // Raised grille: its teeth hang into the light.
  for (let k = -4; k <= 4; k++) {
    const x = k * 0.86;
    const low = 12.1 + (k % 2 ? 0.35 : 0);
    const high = spring + Math.max(0, 1 - ((2 * x) / w) ** 2) ** 0.625 * rise + 0.4;
    p.add(box(0.2, high - low, 0.2), '#2c2638', { p: [x, (high + low) / 2, 20.4], ao: 0 }).add(cone(0.17, 0.6, 4), '#2c2638', { p: [x, low - 0.28, 20.4], r: [Math.PI, 0, 0], ao: 0 });
  }
  for (const y of [12.9, 14.3]) p.add(box(w * (y > 14 ? 0.74 : 0.96), 0.18, 0.26), '#352e42', { p: [0, y, 20.4], ao: 0 });

  // The hall: bays that narrow towards the light and catch more and more of it.
  const [dusk, ember, gold] = ['#4a2838', '#e8703a', '#ffd896'].map(color);
  const warm = (z, power) => {
    const k = clamp((wall - z) / (wall - veil), 0, 1);
    return (k < 0.55 ? dusk.clone().lerp(ember, k / 0.55) : ember.clone().lerp(gold, (k - 0.55) / 0.45)).multiplyScalar(power * lerp(0.32, 1.05, k));
  };
  const glow = (geo, power, o) => p.glow.push(part(geo, (x, y, z) => warm(z, power), { ao: 0, vary: 0.05, ...o }));
  const bays = 4;
  const size = (i) => 1 - i * 0.07;
  for (let i = 0; i < bays; i++) {
    const [near, far] = [lerp(wall, veil, i / bays), lerp(wall, veil, (i + 1) / bays)];
    const [k, q] = [size(i), size(i + 1)];
    const cut = opening(w * k, spring * (0.6 + k * 0.4), rise * k, floor);
    glow(passage(cut, near, far), 0.8);
    glow(framed([[-w, -1], [w, -1], [w, 18], [-w, 18]], opening(w * q, spring * (0.6 + q * 0.4), rise * q, floor), 0.5), 0.42, { p: [0, 0, far] });
    glow(passage(opening(w * q, spring * (0.6 + q * 0.4), rise * q, floor), far + 0.5, far), 1.25);
    // Floor in slabs, brightest down the middle.
    for (let c = -2; c <= 2; c++) for (let d = 0; d < 2; d++) glow(box((w * k) / 5 - 0.05, 0.2, (near - far) / 2 - 0.05), c ? 0.75 - Math.abs(c) * 0.1 : 1.1, { p: [(c * w * k) / 5, floor - 0.1, lerp(near, far, (d + 0.5) / 2)] });
  }
}

/** The light at the end of the hall, and a thin skin of it across the arch. */
function gateLight(time) {
  const { width: w, floor, spring, rise, wall, veil } = GATE;
  const flat = (k, z) => {
    const line = opening(w * k, spring * (0.6 + k * 0.4), rise * k, floor);
    return new THREE.ShapeGeometry(new THREE.Shape(line.map(([x, y]) => new THREE.Vector2(x, y)))).translate(0, 0, z);
  };
  const noise = `
    varying vec2 vAt; uniform float uTime;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
      return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
    float cloud(vec2 p){ return noise(p) * .55 + noise(p * 2.1 + 7.) * .3 + noise(p * 4.3 + 3.) * .15; }`;
  const make = (geometry, fragment, o) => new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    uniforms: { uTime: time },
    vertexShader: 'varying vec2 vAt; varying float vFar; void main(){ vAt = position.xy; vec4 mv = modelViewMatrix * vec4(position, 1.); vFar = -mv.z; gl_Position = projectionMatrix * mv; }',
    fragmentShader: `varying float vFar;${noise}\nvoid main(){ ${fragment} }`,
    ...o,
  }));
  const end = make(flat(0.74, veil + 0.1), `
    vec2 q = vec2(vAt.x / 3., (vAt.y - 5.6) / 6.4);
    float warp = cloud(q * 1.7 + vec2(uTime * .05, -uTime * .12));
    float n = cloud(q * vec2(3.2, 1.5) + warp * 1.6 + vec2(0., -uTime * .22));
    float core = 1. - length(q * vec2(1.05, .95)) + (n - .5) * .75;
    vec3 c = mix(vec3(.85, .2, .07), vec3(1.25, .52, .16), smoothstep(-.25, .3, core));
    c = mix(c, vec3(1.6, 1.12, .6), smoothstep(.25, .9, core));
    gl_FragColor = vec4(c * (.86 + n * .3) * mix(.62, 1., smoothstep(8., 30., vFar)), 1.);`);
  const skin = make(flat(1, wall + 1.8), `
    float side = pow(abs(vAt.x) / 4., 6.) + smoothstep(10., 16., vAt.y) * .35;
    float n = cloud(vec2(vAt.x * .4 + sin(vAt.y * .35 + uTime * .3) * .5, vAt.y * .16 - uTime * .2));
    float fold = pow(1. - abs(n - .5) * 2., 9.);
    float low = 1. - smoothstep(1.6, 6., vAt.y);
    gl_FragColor = vec4(vec3(1., .5, .2) * (side * .3 + fold * .16 + low * .14), 1.);`, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  return [end, skin];
}

// ---- the eight regions
const RAISE = {
  entrance(p, s, g) {
    for (let f = g.from; f <= g.to; f++) storey(p, s, g, f, { each: 1, lit: 0.5, open: f <= 4 });
    // Plinth and buttresses.
    p.add(cyl(23.4, 25.4, 2.7, 16), shade(g.stone, 0.8), { p: [0, 0.15, 0], ao: 0.4 });
    for (let k = 0; k < 8; k++) {
      const a = ((k + 0.5) / 8) * TAU;
      const put = (r, y, h, w, d, t) => { const [x, z] = on(a, r); p.add(taper(w * 0.86, w, h, d * 0.5, d, -d * 0.24), shade(g.stone, t), { p: [x, y, z], r: [0, a, 0], ao: 0.3 }); };
      put(24.4, 5, 10, 3.4, 7, 0.95);
      put(22.4, 13.4, 8.4, 2.6, 4.6, 1.02);
      const [x, z] = on(a, 22.6);
      p.add(cyl(1.5, 1.7, 5, 20), g.stone, { p: [x, 19.6, z] }).add(cyl(2, 1.6, 0.5, 20), g.trim, { p: [x, 22.2, z] });
      const roof = [[2.3,0],[2.34,.17],[1.83,.5],[1.4,1.08],[1.1,1.26],[1.25,1.31],[.74,2.1],[.39,3.1],[.12,4.7]];
      p.add(new THREE.LatheGeometry(roof.map(v => new THREE.Vector2(...v)), 24), '#245366', { p: [x,22.36,z], vary:.033 });
      for (const [r,y] of [roof[1],roof[5]]) p.add(torus(r,.069,24),'#d5a766',{ p:[x,22.36+y,z], r:[Math.PI/2,0,0] });
      for (const q of [-0.05, 0.05]) { const [u, v] = on(a + q, 24.2); p.lit(box(0.3, 1, 0.12), g.light, 1.7, { p: [u, 20, v], r: [0, a, 0] }); }
      p.add(octa(0.35), g.trim, { p: [x, 27.3, z], s: [1, 2, 1] });
    }
    for (let k = 0; k < 40; k++) { const [x, z] = on((k / 40) * TAU, 19.9); p.add(box(1.5, 1.2, 0.8), g.trim, { p: [x, 20.5, z], r: [0, (k / 40) * TAU, 0] }); }
    gateway(p, s, g);
    for (const side of [-1, 1]) {
      p.add(box(5.2, 2.6, 4.8), shade(g.stone, 0.86), { p: [side * 9.5, -0.9, 28.6], ao: 0.3 });
      p.merge(statue(s, { tint: shade(g.trim, 0.95), accent: g.trim, crown: true, eyes: g.light }), { at: [side * 9.6, 0.4, 28.6], ry: side * -0.15, k: 2.5 });
      p.merge(banner(s, { w: 2.4, h: 8, tint: '#7a2c48', emblem: '#d8b088' }), { at: [side * 7.6, 15.6, 23.2], ry: 0 });
    }
  },
  forest(p, s, g) {
    p.gardens = [];
    for (let f = g.from; f <= g.to; f++) storey(p, s, g, f, { each: 2, lit: 0.5, piers: f % 2 === 0, window: { w: 0.8, h: 1.5 } });
    // Hanging gardens: planted ledges on three levels.
    for (const [y, r, n] of [[20.4, 20.6, 22], [28.4, 19.6, 18], [36.6, 18.9, 16]]) {
      p.add(cyl(r, r - 1.6, 1.3, 16), '#54604e', { p: [0, y - 0.5, 0], ao: 0.45 });
      for (let k = 0; k < n; k++) {
        const a = ((k + s.rand() * 0.6) / n) * TAU;
        const [x, z] = on(a, r - s.range(0.7, 1.5));
        p.gardens.push([x, y+.1, z, s.range(.28,.53), a]);
        // Vines spilling over the lip.
        const [u, v] = on(a + 0.1, r + 0.1);
        const l = s.range(2, 6.5);
        p.add(limb(curve([[u, y, v], [u * 1.012, y - l * 0.5, v * 1.012], [u, y - l, v]], 4), taperRadii(4, 0.34, 0.06), { seg: 4, knots: 0.35, seed: k }), s.pick(['#466e50', '#5a7c4e', '#38605a']), { ao: 0 });
      }
    }
    // One oak has grown straight through the wall.
    p.add(limb(curve([[9, 24, 13], [15, 25, 17], [20, 30, 19], [21, 38, 17]], 9), taperRadii(9, 2, 0.5), { seg: 7, knots: 0.12, seed: 4 }), '#5c4a50', { ao: 0.1 });
    for (const [x, y, z, k] of [[21, 39.5, 17, 4.4], [24, 36.5, 20, 3], [17.5, 37, 20.5, 3.1], [23.5, 40, 13, 2.8]]) p.add(rough(ico(1, 1), 0.13, Math.round(k * 7)), s.pick(['#4c8a60', '#5f9a5c']), { p: [x, y, z], s: [k, k * 0.66, k], ao: 0.5, vary: 0.12 });
  },
  wastes(p, s, g) {
    for (let f = g.from; f <= g.to; f++) storey(p, s, { ...g, stone: mix(g.stone, f % 3 ? '#7a4a4c' : '#a87462', 0.4) }, f, { each: 3, lit: 0.55, piers: false, wide: 0.25 + (f % 3) * 0.3, window: { w: 0.8, h: 1.3 } });
    // Rib bones the size of ships, holding the drum like fingers.
    for (let k = 0; k < 9; k++) {
      const a = ((k + 0.5) / 9) * TAU + 0.12;
      const at = (r, y, da = 0) => { const [x, z] = on(a + da, r); return [x, y, z]; };
      p.add(limb(curve([at(15.6, 42), at(20.4, 50, 0.05), at(20.6, 62, 0.1), at(17, 74, 0.16), at(15, 78, 0.18)], 11), Array.from({ length: 12 }, (_, i) => 1.05 * (1 - i / 14)), { seg: 6, knots: 0.07, seed: k }), shade('#c8b49c', s.range(0.88, 1.06)), { ao: 0.15 });
    }
    p.merge(skull(s, { tint: '#cbb8a0', eyes: '#ffb060', power: 2.3 }), { at: [0, 54, 15.2], k: 3.3 });
    // Carved niches.
    for (let k = 0; k < 6; k++) { const a = ((k + 0.5) / 6) * TAU + 0.5; const [x, z] = on(a, 15.8); p.merge(arch(s, { w: 2.6, h: 5, pier: 0.8, depth: 1.2, tint: g.trim, course: 1 }).lit(box(2.6, 5.6, 0.1), g.light, 0.8, { p: [0, 2.8, -0.3] }), { at: [x, 68.2, z], ry: a }); }
  },
  abyss(p, s, g) {
    for (let f = g.from; f <= g.to; f++) storey(p, s, g, f, { each: 1, lit: 0.55, window: { w: 0.5, h: 2, pointed: false }, wide: 0.3 });
    // The basin the falls drop into.
    p.add(cyl(18.6, 14.6, 3.2, 18), shade(g.stone, 0.9), { p: [0, 81.2, 0], ao: 0.5 }).add(torus(18.2, 0.5, 26), g.trim, { p: [0, 82.9, 0], r: [Math.PI / 2, 0, 0] });
    p.lit(cyl(17.8, 17.8, 0.1, 18), '#2fb8b0', 0.75, { p: [0, 82.7, 0] });
    // Something wrapped itself around these floors and stayed.
    for (let q = 0; q < 3; q++) {
      const n = 26;
      const pts = Array.from({ length: n + 1 }, (_, k) => { const u = k / n; const [x, z] = on(q * 2.1 + u * 5.2, 14.4 + Math.sin(u * 9 + q) * 0.5 + (u > 0.85 ? (u - 0.85) * 22 : 0)); return [x, 84 + u * 34 + Math.sin(u * 7) * 1.2, z]; });
      p.add(limb(pts, taperRadii(n, 1.35, 0.16), { seg: 7, seed: q, knots: 0.03 }), '#46607a', { ao: 0 });
      for (let k = 2; k < n - 2; k++) { const [x, y, z] = pts[k]; const l = Math.hypot(x, z); const rr = lerp(1.35, 0.16, k / n); p.lit(ico(0.22 * rr + 0.08), g.light, 1.5, { p: [x + (x / l) * rr, y, z + (z / l) * rr] }); }
    }
  },
  frost(p, s, g) {
    for (let f = g.from; f <= g.to; f++) {
      storey(p, s, { ...g, stone: mix('#6f8aac', '#93a8c4', (f - g.from) / 9) }, f, { each: 2, lit: 0.6, window: { w: 0.8, h: 1.8 } });
      const y = f * STOREY - 0.4;
      const r = radiusAt(f) + 0.35;
      for (let k = 0; k < 26; k++) { const [x, z] = on(s.rand() * TAU, r); const h = s.range(0.5, f % 5 ? 1.7 : 3.2); p.add(cone(0.2, h, 4), '#d4e6f4', { p: [x, y - h / 2, z], r: [Math.PI, 0, 0], ao: 0 }); }
      p.add(cyl(r + 0.1, r + 0.3, 0.34, 12), '#e4ecf6', { p: [0, y + 0.45, 0], ao: 0 });
    }
    for (let k = 0; k < 15; k++) {
      const a = (k / 15) * TAU + s.rand() * 0.3;
      const y = 122 + ((k * 7) % 15) * 2.3;
      const [x, z] = on(a, 11.4);
      p.merge(crystal(s, { n: 5, h: s.range(5, 9.5), r: 0.95, tint: '#5a8ab4', tip: '#e0f2fc', spread: 1.2, glow: 1.4 }), { at: [x, y, z], ry: a, rx: s.range(0.7, 1.05) });
    }
  },
  celestial(p, s, g) {
    // The core still stands; the walls around it have come apart and stayed in the air.
    p.add(cyl(4.6, 5.6, 40, 10), shade(g.stone, 0.8), { p: [0, 180, 0] });
    p.lit(cyl(4.9, 4.9, 0.3, 10), g.light, 1.3, { p: [0, 162, 0] });
    for (let f = g.from; f <= g.to; f++) {
      const y = floorY(f);
      const r = radiusAt(f);
      const loose = Math.sin(((f - g.from) / 9) * Math.PI);
      for (let k = 0; k < 8; k++) {
        if (s.rand() < 0.16 * loose) continue;
        const a = ((k + 0.5) / 8) * TAU + f * 0.05;
        const out = r - 1.2 + loose * s.range(0, 3.4);
        const [x, z] = on(a, out);
        const tilt = loose * s.range(-0.16, 0.16);
        const w = ((TAU * r) / 8) * 0.88;
        const dy = loose * s.range(-0.7, 0.7);
        p.add(box(w, STOREY * 0.8, 1.7), shade(g.stone, s.range(0.9, 1.12)), { p: [x, y + dy, z], r: [tilt, a, tilt], ao: 0.2 });
        p.add(box(w * 1.05, 0.4, 2.1), g.trim, { p: [x, y + dy + STOREY * 0.42, z], r: [tilt, a, tilt] });
        const [u, v] = on(a, out + 0.8);
        if (s.rand() < 0.7) p.lit(box(0.7, 1.7, 0.2), g.light, 1.6, { p: [u, y + dy, v], r: [tilt, a, tilt] });
      }
      if (f % 3 === 0) p.lit(cyl(5.3, 5.3, 0.16, 10), g.light, 1.5, { p: [0, y, 0] });
    }
    for (let k = 0; k < 9; k++) {
      const [x, z] = on((k / 9) * TAU + 0.4, s.range(17, 24));
      const i = island(s, { r: 1.7, depth: 3, tint: shade(g.stone, 0.75), top: g.trim });
      i.merge(column(s, { h: s.range(3, 5), r: 0.36, tint: g.trim, broken: k % 2 === 0, cap: k % 2 === 1 }));
      p.merge(i, { at: [x, s.range(164, 198), z], k: s.range(0.8, 1.5) });
    }
  },
  kings(p, s, g) {
    for (let f = g.from; f <= g.to; f++) {
      const u = (f - 1) % 5;
      storey(p, s, g, f, { each: 1, lit: u === 2 ? 0.95 : 0.6, piers: true, wide: u === 4 ? 1.1 : 0.4, window: u === 2 ? { w: 1.1, h: 2.5 } : { w: 0.6, h: 1.6 } });
    }
    // The palace is wider than what carries it.
    p.add(cyl(14.6, 9.4, 5, 16), shade(g.stone, 0.85), { p: [0, 199, 0], ao: 0.5 }).add(cyl(15, 14.7, 0.7, 16), g.trim, { p: [0, 201.7, 0] });
    for (let k = 0; k < 16; k++) { const a = ((k + 0.5) / 16) * TAU; const [x, z] = on(a, 13.4); p.merge(column(s, { h: 7, r: 0.5, tint: g.trim }), { at: [x, 201.8, z], ry: a }); }
    p.add(cyl(14.4, 14.7, 0.9, 16), g.trim, { p: [0, 210, 0] });
    // Terraces with turrets, domes and very long banners.
    for (const [f, n, k] of [[55, 8, 1], [65, 8, 0.9], [75, 6, 0.85]]) {
      const y = f * STOREY;
      const r = radiusAt(f);
      p.add(cyl(r + 2.6, r + 0.6, 2.2, 16), shade(g.stone, 0.95), { p: [0, y - 0.9, 0], ao: 0.5 }).add(cyl(r + 2.9, r + 2.6, 0.5, 16), g.trim, { p: [0, y + 0.3, 0] });
      for (let q = 0; q < n; q++) {
        const a = ((q + 0.5) / n) * TAU;
        const [x, z] = on(a, r + 2);
        p.add(cyl(1.25 * k, 1.35 * k, 7 * k, 8), g.stone, { p: [x, y + 3.4 * k, z] }).add(cyl(1.75 * k, 1.4 * k, 0.5, 8), g.trim, { p: [x, y + 7 * k, z] });
        p.add(new THREE.SphereGeometry(1.6 * k, 8, 5, 0, TAU, 0, Math.PI / 2), '#c49a6a', { p: [x, y + 7.2 * k, z], s: [1, 1.35, 1], ao: 0.3 }).add(cone(0.16, 2.2 * k, 5), '#e0c090', { p: [x, y + 10 * k, z] });
        const [u, v] = on(a, r + 2 + 1.3 * k);
        p.lit(box(0.5, 1.7, 0.16), g.light, 1.8, { p: [u, y + 3.6 * k, v], r: [0, a, 0] });
        const b = (q / n) * TAU;
        const [bx, bz] = on(b, r + 2.9);
        p.merge(banner(s, { w: 2.1, h: 13, tint: s.pick(['#7a2c4c', '#4c3a80', '#2f5a68']), emblem: '#e0c090' }), { at: [bx, y - 0.6, bz], ry: b });
      }
    }
    // The council of stone kings.
    for (let k = 0; k < 8; k++) { const a = ((k + 0.5) / 8) * TAU; const [x, z] = on(a, radiusAt(61) + 1.3); p.add(box(3, 1, 3), g.trim, { p: [x, 239.4, z], r: [0, a, 0] }); p.merge(statue(s, { tint: mix(g.trim, '#d8c8c0', 0.3), accent: '#c8a478', crown: true, plinth: 0, eyes: g.light }), { at: [x, 239.9, z], ry: a, k: 2.3 }); }
  },
  unknown(p, s, g) {
    for (let f = g.from; f <= g.to; f++) {
      const y = (f - 1) * STOREY;
      const u = (f - g.from) / 24;
      const r = radiusAt(f);
      const turn = f * 0.13;
      const n = 6;
      const drift = u > 0.3 ? 0.28 * Math.sin(f * 1.7) * u : 0;
      p.add(cyl(r * 0.96, r * 1.03, STOREY * (0.94 - u * 0.2), n), mix(g.stone, '#5a4890', s.rand() * 0.4), { p: [drift, y + 2, drift * 0.6], r: [0, turn, 0], ao: 0.25 });
      if (u > 0.2) p.lit(cyl(r * 0.86, r * 0.86, 0.5, n), g.light, 0.95, { p: [0, y + STOREY, 0], r: [0, turn, 0] });
      for (let k = 0; k < n; k++) {
        const a = turn + ((k + 0.5) / n) * TAU;
        const [x, z] = on(a, r * 0.89);
        if (s.rand() < 0.66) p.lit(box(0.24, s.range(1.2, 2.7), 0.14), s.rand() < 0.75 ? g.light : '#5fc8ff', s.range(1, 1.5), { p: [x + drift, y + 2, z + drift * 0.6], r: [0, a, 0] });
        const [cx, cz] = on(turn + (k / n) * TAU, r * 1.02);
        if (f % 2) p.add(taper(0.12, 0.8, s.range(3.5, 6), 0.12, 0.7), shade(g.trim, s.range(0.75, 1.1)), { p: [cx * 1.06, y + 3, cz * 1.06], r: [0, turn + (k / n) * TAU, 0] });
      }
    }
    // The summit: a floor open to the sky inside a crown of eight shards, one for each region.
    p.add(cyl(7.4, 3.2, 3.4, 12), g.stone, { p: [0, TOP + 0.5, 0], ao: 0.5 }).add(cyl(7.6, 7.4, 0.5, 12), '#c8b8dc', { p: [0, TOP + 2.4, 0] });
    REGION.forEach((q, k) => {
      const a = ((k + 0.5) / 8) * TAU;
      const [x, z] = on(a, 6.7);
      p.add(taper(0.5, 2.9, 12, 0.24, 1.3), (px, py) => mix('#4c4270', q.light, clamp((py - TOP) / 16, 0.05, 0.6)), { p: [x * 1.12, TOP + 8, z * 1.12], r: [0.13, a, 0], ao: 0.1 });
      p.add(taper(0.2, 1.7, 7, 0.14, 0.9), '#6a5c94', { p: [on(a + 0.2, 7)[0], TOP + 5.6, on(a + 0.2, 7)[1]], r: [0.2, a + 0.2, 0] });
      p.lit(octa(0.42), q.light, 2, { p: [x * 1.3, TOP + 15.6, z * 1.3], s: [1, 1.9, 1] });
    });
    p.lit(octa(1.4), '#ffd8a8', 1.7, { p: [0, TOP + 9, 0], s: [0.8, 1.7, 0.8] });
  },
};

/** The land at its foot: the hill, the bridge, a small town that never sees the top. */
function height(x, z) {
  const r = Math.hypot(x, z);
  return -0.6 - smoothstep(r, 24, 62) * 7 + Math.sin(x * 0.045 + 1) * Math.cos(z * 0.05) * 3.4 * smoothstep(r, 34, 90) - smoothstep(r, 150, 420) * 14;
}

function land(s) {
  const p = P();
  const step = (r) => (r < 70 ? 7 : r < 160 ? 15 : 46);
  const rings = [];
  for (let r = 18; r < 620; r += step(r)) {
    const n = 48;
    rings.push(Array.from({ length: n }, (_, k) => { const a = ((k + (rings.length % 2) / 2) / n) * TAU; const [x, z] = on(a, r + s.range(-0.2, 0.2) * step(r)); return [x, height(x, z), z]; }));
  }
  const pos = [];
  rings.slice(0, -1).forEach((a, j) => {
    const b = rings[j + 1];
    const n = a.length;
    for (let k = 0; k < n; k++) {
      const m = (k + 1) % n;
      if (j % 2) pos.push(...a[k], ...b[m], ...a[m], ...a[k], ...b[k], ...b[m]);
      else pos.push(...a[k], ...b[k], ...a[m], ...a[m], ...b[k], ...b[m]);
    }
  });
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  p.solid.push(part(g, (x, y, z) => mix('#4c4a5c', '#3f4f52', 0.5 + 0.5 * Math.sin(x * 0.07) * Math.cos(z * 0.06)), { ao: 0, vary: 0.1 }));

  // Road and its lamps.
  for (let k = 0; k < 26; k++) {
    const z = 33 + k * 3;
    const x = Math.sin(k * 0.22) * 5 * smoothstep(k, 3, 16);
    p.add(rough(box(5.4 - k * 0.05, 0.5, 2.9), 0.1, k), shade('#7a6f82', s.range(0.88, 1.1)), { p: [x, height(x, z) + 0.12, z] });
    if (k % 3 === 1) for (const side of [-1, 1]) p.add(cyl(0.08, 0.13, 2.4, 5), '#3a3448', { p: [x + side * 3.4, height(x, z) + 1.2, z] }).lit(octa(0.24), '#ffb060', 2.1, { p: [x + side * 3.4, height(x, z) + 2.7, z], s: [1, 1.4, 1] });
  }
  const roofs = ['#6a3f54', '#54456e', '#7a4c4a', '#45506c'];
  const house = (x, z, ry, k) => {
    const y = height(x, z);
    const [w, h, d] = [3.4 * k * s.range(0.85, 1.2), 3 * k * s.range(0.85, 1.5), 4 * k * s.range(0.85, 1.2)];
    const q = P().add(box(w, h + 2, d), s.pick(['#8a7c84', '#7c7488', '#94837c']), { p: [0, h / 2 - 1, 0], ao: 0.3 });
    q.add(taper(0.08, w * 1.2, w * 0.75, d * 1.14, d * 1.14), s.pick(roofs), { p: [0, h + w * 0.37, 0], ao: 0.1 });
    q.add(box(0.5 * k, 1.5 * k, 0.5 * k), '#5c5464', { p: [w * 0.28, h + w * 0.6, d * 0.2] });
    for (const [u, v] of [[-0.25, 0.4], [0.25, 0.4], [-0.25, 0.75], [0.25, 0.75]]) for (const side of [-1, 1]) if (s.rand() < 0.62) q.lit(box(0.46 * k, 0.6 * k, 0.1), s.pick(['#ff983c', '#ffb058']), s.range(0.9, 1.5), { p: [u * w, h * v, (d / 2 + 0.03) * side] });
    if (s.rand() < 0.6) q.lit(box(0.1, 0.6 * k, 0.5 * k), '#ffb060', 1.5, { p: [w / 2 + 0.03, h * 0.5, 0] });
    p.merge(q, { at: [x, y, z], ry });
  };
  const taken = [];
  for (let k = 0, tries = 0; k < 74 && tries < 900; tries++) {
    const a = (s.rand() + s.rand() + s.rand() - 1.5) * 2.1;
    const [x, z] = on(a, s.range(40, 104));
    const road = Math.sin(((z - 33) / 3) * 0.22) * 5;
    if ((z > 28 && Math.abs(x - road) < 7.5) || taken.some(([u, v]) => Math.hypot(u - x, v - z) < 5.8)) continue;
    taken.push([x, z]);
    house(x, z, s.range(-0.35, 0.35) + (x > 0 ? -1.2 : 1.2), s.range(0.8, 1.15));
    k++;
  }
  // Chapel, so the town has a skyline of its own.
  p.merge(P().add(box(5, 7, 9), '#8a7c84', { p: [0, 2.5, 0] }).add(taper(0.1, 6, 4, 10, 10), '#54456e', { p: [0, 8, 0] }).add(box(3.4, 14, 3.4), '#94868c', { p: [0, 6, 5] }).add(cone(2.9, 6.5, 4), '#6a3f54', { p: [0, 16.2, 5], r: [0, Math.PI / 4, 0] }).lit(box(1, 2.2, 0.1), '#ffa850', 1.1, { p: [0, 10, 6.74] }).lit(box(1.2, 3, 0.1), '#ffa850', 0.9, { p: [0, 3, 6.74] }), { at: [-27, height(-27, 62), 62], ry: 0.5 });
  for (let k = 0; k < 90; k++) {
    const [x, z] = on(s.rand() * TAU, s.range(32, 150));
    if (z > 26 && Math.abs(x) < 9) continue;
    if (taken.some(([u, v]) => Math.hypot(u - x, v - z) < 4)) continue;
    const h = s.range(4, 9);
    const y = height(x, z);
    p.add(cone(h * 0.27, h * 0.75, 6), s.pick(['#34484c', '#3a4458', '#44504a']), { p: [x, y + h * 0.42, z], ao: 0.45 }).add(cone(h * 0.19, h * 0.5, 6), '#40565a', { p: [x, y + h * 0.75, z], ao: 0.3 });
  }
  return p;
}

/** Lesser towers joined to the great one by bridges. */
function satellites(s) {
  const p = P();
  const make = (x, z, h, r, light, linkY, roof) => {
    for (let y = -8; y < h; y += 4) {
      const rr = r * lerp(1, 0.78, clamp(y / h, 0, 1));
      p.add(cyl(rr * 0.98, rr, 4, 9), shade('#6c6078', s.range(0.9, 1.1)), { p: [x, y + 2, z], ao: 0.15 }).add(cyl(rr + 0.25, rr + 0.1, 0.3, 9), '#8a7a8c', { p: [x, y + 3.9, z] });
      for (let k = 0; k < 9; k++) if (y > 2 && s.rand() < 0.3) { const a = ((k + 0.5) / 9) * TAU; const [u, v] = on(a, rr * 0.955); p.lit(box(0.4, 1.2, 0.14), light, 1.6, { p: [x + u, y + 2, z + v], r: [0, a, 0] }); }
    }
    p.add(cyl(r * 1.15, r * 0.8, 1.2, 9), '#8a7a8c', { p: [x, h + 0.4, z] }).add(cone(r * 1.15, r * 2.6, 9), roof, { p: [x, h + 1 + r * 1.3, z], ao: 0.2 }).lit(octa(0.4), light, 2.2, { p: [x, h + 1.6 + r * 2.7, z], s: [1, 1.7, 1] });
    // Bridge: deck on slender arches.
    const l = Math.hypot(x, z);
    const inner = radiusAt(floorAt(linkY)) - 0.6;
    const a = Math.atan2(x, z);
    const span = l - inner - r * 0.7;
    const n = Math.round(span / 1.5);
    for (let k = 0; k < n; k++) {
      const d = inner + ((k + 0.5) / n) * span;
      const [u, v] = on(a, d);
      const bow = Math.sin(((k + 0.5) / n) * Math.PI);
      p.add(box(2.2, 0.5, span / n + 0.03), shade('#8a7a8c', s.range(0.9, 1.1)), { p: [u, linkY + bow * 1.2, v], r: [0, a, 0] });
      p.add(box(1.4, 3.2 * (1 - bow * 0.8), span / n), shade('#6c6078', 0.9), { p: [u, linkY + bow * 1.2 - 0.3 - 1.6 * (1 - bow * 0.8), v], r: [0, a, 0], ao: 0.4 });
      for (const side of [-1, 1]) if (k % 2 === 0) p.add(box(0.2, 0.9, 0.2), '#8a7a8c', { p: [u + Math.cos(a) * side, linkY + bow * 1.2 + 0.6, v - Math.sin(a) * side] });
      if (k % 5 === 2) p.lit(octa(0.2), light, 2, { p: [u + Math.cos(a), linkY + bow * 1.2 + 1.35, v - Math.sin(a)] });
    }
  };
  make(-37, 2, 52, 4.6, '#ffb060', 42, '#54456e');
  make(-33, -17, 70, 4, '#ff983c', 60, '#45506c');
  // Others were begun, far off, by people who had seen this one.
  for (const [a, r, h, w] of [[2.5, 165, 74, 8], [3.7, 210, 120, 9], [5.5, 190, 58, 9], [1.3, 240, 96, 10]]) {
    const [x, z] = on(a, r);
    for (let y = -12; y < h; y += 8) p.add(rough(cyl(w * (0.96 - y / h / 5), w * (1 - y / h / 5), 8, 9), y > h - 12 ? 1.1 : 0.12, y + 20), shade('#5c5070', s.range(0.88, 1.1)), { p: [x, y + 4, z], ao: 0.2 });
  }
  return p;
}

// Continuous folded ridgelines. All three ranges close at the seam, and
// their different depths make them move apart as the tower camera climbs.
function mountains() {
  const p = P(), steps = 256;
  for (let layer=0;layer<3;layer++) {
    const positions = [], hues = [], rows = 10;
    const summit = [101,168,257][layer];
    const low = color(['#31505c','#51677c','#917d92'][layer]);
    const high = color(['#749690','#9baeb6','#c5b7c0'][layer]);
    const snow = color('#ffe8df');
    const row = (i,j) => {
      const a = (i % steps) * TAU / steps;
      const f = j / rows, b = a + layer*1.87;
      const ridge = Math.sin(b*9+.8*Math.sin(b*6))*.18 + Math.sin(b*17)*.077
        + Math.cos(b*38)*.056 + Math.sin(b*61)*.024;
      const valley = .5+.5*Math.cos(27*b+1.4*Math.sin(b*7)+f);
      const h = summit * (.82 + ridge + .18*Math.sin(b*3));
      const r = 220 + 176*layer + summit*(f*.86 + ridge*.38 + valley*.24 + .014*Math.cos(i*51+j));
      const y = -36 + (h+36)*f**1.22;
      const tint = low.clone().lerp(high, f*.84).multiplyScalar(.7+.31*valley);
      tint.lerp(snow, smoothstep(y/summit+.06*valley+.046*Math.sin(b*75),.81,.91)*(.48+.18*layer));
      return [[Math.sin(a)*r,y,Math.cos(a)*r],tint.toArray()];
    };
    let lower = Array.from({length:steps},(_,i)=>row(i,0));
    for (let j=1;j<=rows;j++) {
      const upper = Array.from({length:steps},(_,i)=>row(i,j));
      for (let i=0;i<steps;i++) {
        const k=(i+1)%steps;
        for (const [xyz,rgb] of [lower[i],upper[i],lower[k],lower[k],upper[i],upper[k]]) {
          positions.push(...xyz); hues.push(...rgb);
        }
      }
      lower=upper;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(hues,3));
    p.solid.push(geo);
  }
  return p;
}

/** Materials that go dark above the highest floor the hero has opened. */
function lockable(material, limit, dim) {
  material.onBeforeCompile = (sh) => {
    sh.uniforms.uLimit = limit;
    sh.vertexShader = `varying float vRise;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRise = (modelMatrix * vec4(position, 1.)).y;');
    sh.fragmentShader = `varying float vRise; uniform float uLimit;\n${sh.fragmentShader}`.replace('#include <color_fragment>', `#include <color_fragment>
      { float shut = smoothstep(uLimit, uLimit + .5, vRise);
        vec3 grey = vec3(dot(diffuseColor.rgb, vec3(.3, .5, .2)));
        diffuseColor.rgb = mix(diffuseColor.rgb, ${dim}, shut); }`);
  };
  return material;
}

/** `inTown` leaves out the land, the lights and the embers: the town at its foot brings its own (town.js). */
export function buildTower({ inTown = false } = {}) {
  const object = new THREE.Group();
  const limit = { value: 1e6 };
  const time = { value: 0 };
  const stone = masonry(lockable(solidMaterial({ roughness: 0.86, metalness: 0.04 }), limit, 'grey * vec3(.4, .36, .5)'));
  // The town's light is softer than the Tower's own.
  if (inTown) stone.color.setScalar(1.3);
  const glow = lockable(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), limit, 'grey * vec3(.045, .04, .07)');
  const cloth = [];
  const place = (p, { cast = true } = {}) => {
    cloth.push(...p.cloth);
    const m = new THREE.Mesh(bake(p.solid), stone);
    m.castShadow = cast;
    m.receiveShadow = true;
    object.add(m);
    if (p.glow.length) object.add(new THREE.Mesh(bake(p.glow), glow));
  };
  const props = REGION.map(() => P());
  REGION.forEach((g, i) => RAISE[g.id](props[i], dice(i * 31 + 9), g));
  panes.clear();
  stairway(props);
  props.forEach(p => {
    place(p);
    if (p.gardens) hangingGarden(object,p.gardens,time);
  });
  place(satellites(dice(5)));
  if (!inTown) place(land(dice(21)));
  object.add(...gateLight(time));
  terraces(object, time, inTown, height);
  if (cloth.length) {
    const fabric = lockable(solidMaterial({ roughness: .96 }), limit, 'grey * vec3(.54, .44, .55)');
    const lock = fabric.onBeforeCompile;
    fabric.customProgramCacheKey = () => 'tower-silk';
    fabric.onBeforeCompile = shader => {
      lock(shader);
      shader.uniforms.clock = time;
      shader.vertexShader = 'uniform float clock; attribute float sway;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', `#include <begin_vertex>
        float flutter = clock * 2.4 + position.y*1.1 + position.x;
        transformed.x += sway * (.42 + .25*sin(flutter));
        transformed.z += sway * (.25+.36*cos(flutter)+.095*sin(3.*flutter));`);
    };
    object.add(new THREE.Mesh(bake(cloth),fabric));
  }

  const ridge = new THREE.Mesh(bake(mountains().solid), new THREE.MeshBasicMaterial({ vertexColors:true, side:THREE.DoubleSide }));
  object.add(ridge);

  // Falls pouring out of the drowned floors.
  const drops = P();
  const s = dice(3);
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * TAU + 0.35;
    for (let q = 0; q < 4; q++) {
      const top = s.range(112, 116);
      const [x, z] = on(a + (q - 1.5) * 0.055, s.range(15, 15.7));
      const fall = new THREE.PlaneGeometry(s.range(.5,.91),top-82.6,2,20);
      const points = fall.attributes.position;
      for (let n=0;n<points.count;n++) {
        const t = 1-fall.attributes.uv.getY(n);
        points.setZ(n,1.37*Math.sqrt(t)+Math.sin(t*9+q)*.09);
        points.setX(n,points.getX(n)*(1+t*.45)+Math.cos(t*7+k)*.14);
      }
      drops.add(fall,hot('#73eadd',s.range(.5,1)),{p:[x,(top+82.6)/2,z],r:[0,a,0],ao:0,vary:0});
    }
  }
  const pourMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, transparent: true,
    side: THREE.DoubleSide, forceSinglePass: true, depthWrite: false, opacity: .78 });
  pourMat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = time;
    sh.uniforms.uLimit = limit;
    sh.vertexShader = `varying vec3 vAt;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position;');
    sh.fragmentShader = `varying vec3 vAt; uniform float uTime, uLimit;\n${sh.fragmentShader}`.replace('#include <color_fragment>', `#include <color_fragment>
      float run = .55 + .45 * sin(vAt.y * 1.1 + uTime * 7. + sin(vAt.x * 5. + vAt.z * 3.) * 3.);
      float foam=1.-smoothstep(82.6,85.+run,vAt.y);
      diffuseColor.rgb = mix(diffuseColor.rgb * mix(.38,1.22,run),vec3(.83,1.,.96),foam*.75);
      diffuseColor.rgb *= mix(1., .12, step(uLimit, vAt.y));
      diffuseColor.a *= .75+.25*run;`);
  };
  object.add(new THREE.Mesh(bake(drops.solid), pourMat));

  // Slow rings around the broken floors and the last ones.
  const movers = [];
  const mover = (p, fn) => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(bake(p.solid), stone));
    if (p.glow.length) g.add(new THREE.Mesh(bake(p.glow), glow));
    g.traverse((o) => { o.frustumCulled = true; });
    object.add(g);
    movers.push((t) => fn(g, t));
  };
  [[15.6, 176, 0.32, 0.05], [18.6, 184, -0.24, -0.035]].forEach(([r, y, tilt, v], k) => {
    const ring = P();
    for (let q = 0; q < 34; q++) {
      const a = (q / 34) * TAU;
      if (q % 11 === 5) continue;
      const [x, z] = on(a, r);
      ring.add(box(((TAU * r) / 34) * 0.86, 0.9 - k * 0.25, 1.2), shade('#c0b8d0', s.range(0.85, 1.1)), { p: [x, 0, z], r: [0, a, 0], ao: 0.1 });
      if (q % 3 === 0) ring.lit(octa(0.2), '#e8dcff', 2, { p: [on(a, r + 0.7)[0], 0, on(a, r + 0.7)[1]] });
    }
    mover(ring, (g, t) => { g.position.y = y; g.rotation.set(tilt, t * v, tilt * 0.6); });
  });
  [[322, 10.5, 0.06, 26], [350, 11, -0.045, 26], [378, 9.5, 0.07, 22]].forEach(([y, r, v, n], k) => {
    const cloud = P();
    for (let q = 0; q < n; q++) {
      const a = (q / n) * TAU + s.range(-0.1, 0.1);
      const [x, z] = on(a, r + s.range(-2, 5));
      const h = s.range(-11, 11);
      const w = s.range(0.4, 1.5);
      cloud.add(s.pick([box(w, w, w), octa(w), box(w * 1.8, 0.3, w * 1.2), box(w * 0.4, w * 2.4, w * 0.4)]), mix('#4a4078', '#8070b8', s.rand()), { p: [x, h, z], r: [s.rand() * 3, s.rand() * 6, s.rand() * 3], ao: 0.2 });
      if (q % 5 === 0) cloud.lit(octa(0.2), '#c0a8ff', 2.2, { p: [x, h + w + 0.5, z] });
    }
    mover(cloud, (g, t) => { g.position.y = y + Math.sin(t * 0.3 + k) * 0.5; g.rotation.y = t * v; });
  });

  // Beam above the summit.
  // Upright card that turns with the camera; the texture's upper half makes it fade with height.
  const card = new THREE.PlaneGeometry(6.5, 170).translate(0, 85, 0);
  for (let i = 0; i < 4; i++) card.attributes.uv.setY(i, 0.5 + card.attributes.uv.getY(i) / 2);
  const beam = new THREE.Mesh(card, new THREE.MeshBasicMaterial({ map: softDot(), color: shade('#ffcf9a', 0.7), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }));
  beam.position.y = TOP + 2.7;
  object.add(beam);

  // Clouds in bands, thickest just below the summit.
  const layers = [
    { n: 14, y: [66, 100], r: [115, 260], size: [6, 12] },
    { n: 16, y: [160, 215], r: [115, 280], size: [7, 14] },
    { n: 80, y: [304, 334], r: [90, 640], size: [24, 56] },
  ];
  const puffs = [];
  for (const variant of [0, 1]) {
    const list = layers.flatMap((l) => Array.from({ length: l.n / 2 }, () => ({ a: s.rand() * TAU, r: lerp(l.r[0], l.r[1], Math.sqrt(s.rand())), y: s.range(...l.y), k: s.range(...l.size), ry: s.rand() * 6 })));
    // Keep every cloud clear of the tower and of the camera's path around it.
    for (const c of list) c.r = Math.max(c.r, c.k * 3.6 + 88);
    const mesh = new THREE.InstancedMesh(cloudGeometry(variant * 17 + 4, '#e8b4b0', '#6a5088'), solidMaterial({ roughness: 1, metalness: 0 }), list.length);
    mesh.frustumCulled = false;
    object.add(mesh);
    puffs.push([mesh, list]);
  }
  const o = new THREE.Object3D();
  movers.push((t) => {
    for (const [mesh, list] of puffs) {
      list.forEach((c, i) => {
        const a = c.a + (t * 0.35) / c.r;
        const [x, z] = on(a, c.r);
        o.position.set(x, c.y, z);
        o.rotation.y = c.ry;
        o.scale.set(c.k * 1.25, c.k * 0.62, c.k);
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  });

  // Birds, because something ought to be small.
  const wing = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, -0.3, 1.2, 0.45, 0.1, 0, 0, 0.3, 0, 0, -0.3, 0, 0, 0.3, -1.2, 0.45, 0.1]), 3));
  const birds = new THREE.InstancedMesh(wing, new THREE.MeshBasicMaterial({ color: '#241c34', side: THREE.DoubleSide }), 36);
  birds.frustumCulled = false;
  const flock = Array.from({ length: 36 }, (_, i) => ({ r: s.range(25, 42), y: [34, 120, 236][i % 3] + s.range(-9, 9), v: s.range(0.1, 0.17), p: (i % 3) * 2 + s.range(0, 1.5), f: s.range(5, 8) }));
  object.add(birds);
  movers.push((t) => {
    flock.forEach((b, i) => {
      const a = b.p + t * b.v;
      const [x, z] = on(a, b.r);
      o.position.set(x, b.y + Math.sin(t * 0.5 + i) * 1.4, z);
      o.rotation.set(0, a + Math.PI / 2, 0);
      o.scale.set(0.62, 0.62 * Math.sin(t * b.f + i) * (0.5 + 0.5 * Math.sin(t * 0.7 + i * 2)) + 0.12, 0.62);
      o.updateMatrix();
      birds.setMatrixAt(i, o.matrix);
    });
    birds.instanceMatrix.needsUpdate = true;
  });

  // Sky. The higher the camera, the deeper it gets.
  const sun = [-0.86, 0.045, 0.5];
  const sky = skyDome({ clouds: time, zenith: '#254482', mid: '#648bbb', horizon: '#ffa267', ground: '#947c9d', glow: '#ffbd67', glowPower: 1.05, sun, radius: 1500 });
  const stars = starField({ count: 1500, radius: 1400, size: 9, lowest: 0.02 });
  object.add(sky, stars);
  const dusk = { zenith: [color('#254482'), color('#101834')], mid: [color('#648bbb'), color('#323263')], horizon: [color('#ffa267'), color('#df7972')] };

  if (!inTown) {
    const hemi = new THREE.HemisphereLight('#bbdeff', '#916b75', 1.57);
    const key = new THREE.DirectionalLight('#ffce8f', 3.45);
    key.position.set(sun[0] * 300, 260, sun[2] * 300);
    key.target.position.set(0, 206, 0);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 4096);
    key.shadow.normalBias = 0.16;
    key.shadow.bias = -0.0006;
    Object.assign(key.shadow.camera, { left: -44, right: 44, top: 226, bottom: -226, near: 180, far: 480 });
    const fill = new THREE.DirectionalLight('#7f8cff', 1.25);
    fill.position.set(200, 160, -60);
    const front = new THREE.DirectionalLight('#ace7ff', .91);
    front.position.set(60, 60, 220);
    object.add(hemi, key, key.target, fill, front);

    const gateLamp = new THREE.PointLight('#ffae6a', 260, 46, 1.7);
    gateLamp.position.set(0, 7, 33);
    object.add(gateLamp);

    const embers = motes({ count: 90, area: [34, 24, 34], center: [0, 22, 12], color: ['#ffb070', '#ffd8a0'], power: 1.5, size: 0.42, rise: 0.8, sway: 1.6, seed: 4, keepOut: 24 });
    object.add(embers.object);
    movers.push((t) => embers.update(t));
  }

  return {
    object,
    limit,
    sky, stars,
    /** height: camera height, used to deepen the sky. bearing: camera angle around the tower. */
    update(t, height, bearing) {
      time.value = t;
      beam.rotation.y = bearing;
      for (const fn of movers) fn(t);
      const k = smoothstep(height, 40, 390);
      for (const name of Object.keys(dusk)) sky.material.uniforms[name].value.copy(dusk[name][0]).lerp(dusk[name][1], k);
      stars.material.opacity = lerp(0.6, 1, k);
    },
    dispose: () => disposeScene(object),
  };
}

/** Surface used to find which floor the pointer is on. */
export function pickGeometry() {
  const pts = [];
  for (let f = 1; f <= FLOORS; f++) pts.push(new THREE.Vector2(radiusAt(f) + 1.4, (f - 1) * STOREY), new THREE.Vector2(radiusAt(f) + 1.4, f * STOREY));
  return new THREE.LatheGeometry(pts, 20);
}

/** Two thin bands and a circle of lamps that mark one floor. Unit radius: scale x and z to fit. */
export function ringGeometry(tint, power) {
  const p = P();
  for (const y of [-STOREY / 2 + 0.05, STOREY / 2 + 0.05]) p.lit(new THREE.CylinderGeometry(1, 1, 0.34, 48, 1, true), tint, power, { p: [0, y, 0] });
  for (let k = 0; k < 24; k++) { const [x, z] = on((k / 24) * TAU, 1.004); p.lit(box(0.012, STOREY * 0.2, 0.012), tint, power * 1.1, { p: [x, STOREY / 2 + 0.5, z], r: [0, (k / 24) * TAU, 0] }); }
  return bake(p.glow);
}
