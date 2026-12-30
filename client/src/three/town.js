/**
 * Lastlight: the town at the foot of the real Tower. Layout and collision are in shared/src/town.js; this builds what is seen.
 *
 * One shadow map for all of it would have to be redrawn whenever a hero moves. So the sun has a large one, drawn once, for
 * everything that never moves, and a small one follows the player for the few heroes whose meshes are in the HERO_SHADOW layer.
 */
import * as THREE from 'three';
import { FOUNTAIN, FOUNTAIN_RIM, FURNITURE, TOWN_SITES, HOUSES, LAMP_POSTS, PENNANTS, SWORDS, TOWN_BOUNDS, placeOf } from '@ascension/shared';
import { Prop, TAU, arch, banner, color, greatsword, shade } from './arenaKit.js';
import { box, cyl, damp, ico, octa, rough, taper, torus } from './kit.js';
import { disposeScene, motes } from './sky.js';
import * as Built from './townBuildings.js';
import { growGrass, layGround, layHills } from './townGround.js';
import { door, hat, lantern } from './townKit.js';
import { buildPark } from './townPark.js';
import { HERO_SHADOW, STILL_SHADOW, Yard, castStill } from './townYard.js';
import { avenue } from './terraces.js';
import { buildTower } from './tower.js';
import { butterflies, townLighting } from './townLife.js';

const P = () => new Prop();
/** Towards the sun: low in the west, so that shadows lie long across the square and the gate still catches light. */
const SUN = new THREE.Vector3(-0.8, 0.5, 0.46).normalize();
const EMBER = '#ffa850';

// ---- walls

function townWall(yard) {
  const b = TOWN_BOUNDS;
  const out = 1.1;
  const [x, z0, z1, r] = [b.x1 + out, b.z0 - out, b.z1 + out, b.corner + out];
  const pts = [];
  const line = (ax, az, bx, bz) => { const n = Math.round(Math.hypot(bx - ax, bz - az) / 3.6); for (let i = 0; i < n; i++) pts.push([ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n]); };
  const bend = (cx, cz, from) => { for (let i = 0; i < 7; i++) { const a = from - (i / 7) * (Math.PI / 2); pts.push([cx + Math.sin(a) * r, cz + Math.cos(a) * r]); } };
  // From the Tower's east side clockwise, seen from above, back to its west side.
  line(13, z0, x - r, z0);
  bend(x - r, z0 + r, Math.PI);
  line(x, z0 + r, x, z1 - r);
  bend(x - r, z1 - r, Math.PI / 2);
  line(x - r, z1, -(x - r), z1);
  bend(-(x - r), z1 - r, 0);
  line(-x, z1 - r, -x, z0 + r);
  bend(-(x - r), z0 + r, -Math.PI / 2);
  line(-(x - r), z0, -13, z0);
  pts.push([-13, z0]);
  const stone = '#7d7480';
  const piece = (l) => {
    const p = P().add(taper(l + 0.1, l + 0.1, 5.4, 1.5, 2.1), shade(stone, yard.range(0.9, 1.06)), { p: [0, 2.3, 0], ao: 0.4 });
    p.add(box(l + 0.1, 0.34, 2), shade(stone, 1.2), { p: [0, 5.1, 0], ao: 0.1 });
    for (const u of [-0.25, 0.25]) p.add(box(l * 0.3, 0.95, 0.6), shade(stone, yard.range(0.95, 1.15)), { p: [u * l, 5.7, -0.6], ao: 0.15 }).add(box(l * 0.34, 0.16, 0.76), shade(stone, 1.3), { p: [u * l, 6.22, -0.6] });
    for (let i = 0; i < 5; i++) { const y = yard.range(0.4, 4.4); p.add(box(yard.range(0.6, 1.2), 0.42, 0.2), shade(stone, yard.range(0.84, 1.22)), { p: [yard.range(-0.36, 0.36) * l, y, 1.02 - y * 0.055] }); }
    return p;
  };
  for (let i = 1; i < pts.length; i++) {
    const [[ax, az], [bx, bz]] = [pts[i - 1], pts[i]];
    const l = Math.hypot(bx - ax, bz - az);
    if (l > 6) continue; // the gap where the Tower stands
    const at = [(ax + bx) / 2, 0, (az + bz) / 2];
    // The passage south is a gatehouse of its own.
    if (at[2] > 120 && Math.abs(at[0]) < 4) continue;
    yard.put(piece(l), { at, ry: Math.atan2(bx - ax, bz - az) + Math.PI / 2 });
    if (i % 4 === 0) yard.put(P().add(taper(1, 1.5, 4.6, 0.5, 1.4, -0.3), shade(stone, 0.88), { p: [0, 2.2, 1.3], ao: 0.35 }), { at: [ax, 0, az], ry: Math.atan2(bx - ax, bz - az) + Math.PI / 2 });
  }

  const turret = (h, rr, tint, lit = true) => {
    const p = P().add(cyl(rr * 0.92, rr * 1.08, h, 12), shade(stone, 1.02), { p: [0, h / 2 - 0.3, 0], ao: 0.3 }).add(cyl(rr * 1.2, rr * 0.94, 0.8, 12), shade(stone, 1.2), { p: [0, h, 0], ao: 0.2 });
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; const y = yard.range(0.6, h - 1); p.add(box(0.8, 0.44, 0.24), shade(stone, yard.range(0.82, 1.22)), { p: [Math.sin(a) * rr * 1.02, y, Math.cos(a) * rr * 1.02], r: [0, a, 0] }); }
    for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * TAU; p.add(box(0.7, 0.8, 0.4), stone, { p: [Math.sin(a) * rr * 1.08, h + 0.75, Math.cos(a) * rr * 1.08], r: [0, a, 0] }); if (lit && i % 2) p.lit(box(0.34, 1.1, 0.12), EMBER, 1.3, { p: [Math.sin(a) * rr * 0.99, h - 1.7, Math.cos(a) * rr * 0.99], r: [0, a, 0] }); }
    return p.merge(hat(yard, { r: rr * 1.22, h: rr * 2.1, sides: 12, courses: 5, tint }), { at: [0, h + 0.7, 0] });
  };
  const q = (r - 0.2) * Math.SQRT1_2;
  for (const [sx, cz, sz] of [[-1, z1 - r, 1], [1, z1 - r, 1], [-1, z0 + r, -1], [1, z0 + r, -1]]) yard.put(turret(8.6, 3, sz > 0 ? '#5f5674' : '#4f5f70'), { at: [sx * (x - r + q), 0, cz + sz * q] });

  // The road south leads to the Arena, marked with Dawn and Dusk banners.
  const south = P().merge(arch(yard, { w: 5.4, h: 4.2, depth: 2.6, pier: 1.5, tint: shade(stone, 1.1), trim: shade(stone, 1.35), style: 'round', course: 0.7 }));
  south.add(box(9.4, 3.6, 2.2), shade(stone, 0.98), { p: [0, 9.3, -0.1], ao: 0.2 }).add(box(9.8, 0.4, 2.7), shade(stone, 1.3), { p: [0, 11.2, 0] });
  for (let i = -2; i <= 2; i++) south.add(box(1.1, 0.9, 0.7), stone, { p: [i * 2.1, 11.8, 0.8] });
  for (const u of [-2.2, 0, 2.2]) south.lit(box(0.7, 1.5, 0.12), EMBER, 1.25, { p: [u, 9.4, 1.03] }).add(box(1, 0.2, 0.5), shade(stone, 1.3), { p: [u, 8.5, 1.1] });
  door(south, yard, { at: [0, 0, -0.5], w: 5.4, h: 6.3, tint: '#6b4438', stone: null, leaves: 2 });
  for (const s of [-1, 1]) {
    south.merge(turret(10.4, 2.3, '#6a3f54'), { at: [s * 6, 0, -0.2] });
    south.merge(banner(yard, { w: 1.8, h: 4.8, tint: s > 0 ? '#126489' : '#a63b24', emblem: '#ffd694' }), { at: [s * 6, 8.6, 2.36] });
    lantern(south, [s * 3.2, 5, 1.7], 1.5);
  }
  yard.put(south, { at: [0, 0, z1 + 0.2], ry: Math.PI });
  for (const s of [-1, 1]) yard.lamp([s * 3.2, 4.2, z1 - 2], { power: 3.4, reach: 11 });
}

// ---- the square

/** Basin, bowl, and above it the ember that gave the town its name. */
function fountain(yard) {
  const p = P();
  const stone = '#aa9e98';
  // A continuous turned marble rim keeps the same seat radius and height.
  const bowl = [[3.15,.06],[3.15,.6],[3.04,.65],[3.04,.74],[3.12,.78],
    [3.69,.78],[3.76,.73],[3.76,.65],[3.6,.57],[3.54,.4],[3.66,.16],[3.71,.12],[3.71,.01]];
  p.add(new THREE.LatheGeometry(bowl.reverse().map(([x,y]) => new THREE.Vector2(x,y)), 80), '#d3c3b1', { ao:.27 });
  for (const [r,y] of [[3.74,.64],[3.69,.155],[3.08,.772],[1.57,1.96],[.52,1.47]]) {
    p.add(torus(r,.034,80), '#efbe67', { p:[0,y,0], r:[Math.PI/2,0,0] });
  }
  for (const { yaw: a, post } of FOUNTAIN_RIM) {
    const [x, z] = [Math.sin(a), Math.cos(a)];
    const at = [x*3.56,.38,z*3.56];
    p.add(torus(.17,.032,18), '#edbd77', { p: at, r: [0,a,0] });
    p.add(octa(.13), post ? '#65ded7' : '#d0a056', { p: at, r:[0,a,0], s:[.74,1,.79] });
    if (post) p.add(cyl(.14,.23,.22,14), stone, { p:[x*3.5,.87,z*3.5] })
      .add(octa(.22), '#efc478', { p: [x*3.5,1.14,z*3.5], s:[1,1.3,1], ao:0 });
  }
  p.add(cyl(3.2, 3.2, 0.1, 16), '#3a4a5c', { p: [0, 0.12, 0], ao: 0 });
  p.add(cyl(0.5, 0.9, 1.1, 32), shade(stone, 0.95), { p: [0, 0.7, 0] }).add(cyl(0.34, 0.48, 0.4, 32), stone, { p: [0, 1.4, 0] });
  p.add(cyl(1.62, 0.5, 0.52, 48), shade(stone, 1.05), { p: [0, 1.72, 0], ao: 0.45 }).add(torus(1.52, 0.11, 48), shade(stone, 1.3), { p: [0, 2, 0], r: [Math.PI / 2, 0, 0], ao: 0 });
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; p.add(torus(0.62, 0.045, 28, Math.PI), '#d0a056', { p: [0, 2.3, 0], r: [0, a, 0], ao: 0 }).add(cyl(0.05, 0.07, 0.6, 5), '#d0a056', { p: [Math.cos(a) * 0.62, 2.05, -Math.sin(a) * 0.62], ao: 0 }); }
  yard.put(p, { at: [FOUNTAIN.x, 0, FOUNTAIN.z] });
  yard.lamp([FOUNTAIN.x, 2.9, FOUNTAIN.z], { tint: '#ffb868', power: 3.2, reach: 15, halo: 3, shine: 0.34 });
}

/** The ember over the bowl, and the water that runs from it. */
function emberAndFalls(time) {
  const ember = new THREE.Mesh(octa(0.34), new THREE.MeshBasicMaterial({ color: color('#ffc27a').multiplyScalar(2.3), toneMapped: false }));
  const pos = [];
  const run = [];
  const jets = 18;
  for (let i = 0; i < jets; i++) {
    const a = ((i + 0.5) / jets) * TAU;
    const [dx, dz] = [Math.sin(a), Math.cos(a)];
    const at = (k) => [1.56 + k * (i%2 ? 1.41 : .91), 2.02 + k * .71 - k*k*2.15];
    for (let j = 0; j < 14; j++) {
      const [k0, k1] = [j / 14, (j + 1) / 14];
      const [w0, w1] = [0.1 + k0 * 0.13, 0.1 + k1 * 0.13];
      const v = (k, w) => { const [r, y] = at(k); return [FOUNTAIN.x + dx * r - dz * w, y, FOUNTAIN.z + dz * r + dx * w]; };
      const q = [v(k0, -w0), v(k0, w0), v(k1, w1), v(k1, -w1)];
      for (const e of [0, 1, 2, 0, 2, 3]) { pos.push(...q[e]); run.push(e < 2 ? k0 : k1, i, e === 0 || e === 3 ? -1 : 1); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('run', new THREE.BufferAttribute(new Float32Array(run), 3));
  const falls = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { uTime: time }, side: THREE.DoubleSide, transparent: true, depthWrite: false,
    vertexShader: 'attribute vec3 run; varying vec3 vRun; void main(){ vRun = run; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 vRun; uniform float uTime; void main(){
      float s = sin(vRun.x * 15. - uTime * 8. + vRun.y * 2.3 + abs(vRun.z)) * .5 + .5;
      gl_FragColor = vec4(mix(vec3(.3, .42, .52), vec3(1.05, .9, .74), s * .7), (1. - abs(vRun.z) * .75) * (.32 + s * .4)); }`,
  }));
  falls.renderOrder = 2;
  return { ember, falls };
}

function furnish(yard) {
  const made = new Map();
  const once = (key, make) => { if (!made.has(key)) made.set(key, make()); return made.get(key); };
  for (const [x, z, ry] of LAMP_POSTS) {
    yard.put(once('lamp', () => Built.lampPost(yard)), { at: [x, 0, z], ry });
    yard.lamp([x, 3.15, z], { power: 3.4, reach: 11, halo: 0 });
    for (const s of [-1, 1]) yard.halos.push({ at: [x + Math.cos(ry) * s, 2.75, z - Math.sin(ry) * s], size: 1.5, c: color(EMBER).multiplyScalar(0.34) });
  }
  const make = {
    climber: () => Built.climber(yard),
    stall: (f) => Built.stall(yard, { sells: f.sells, tints: { fruit: ['#4f8f86', '#e4d3b2'], bread: ['#b8503f', '#e4d3b2'] }[f.sells] }),
    noticeBoard: () => Built.noticeBoard(yard),
    signpost: () => Built.signpost(yard),
    well: () => Built.well(yard),
    cart: () => Built.cart(yard),
    crates: () => Built.crates(yard),
    barrels: () => Built.barrels(yard, { n: 4 }),
    planter: () => once('planter', () => Built.planter(yard)),
    chair: () => once('chair', () => Built.chair()),
    bench: () => once('bench', () => Built.bench(yard)),
  };
  for (const f of FURNITURE) {
    if (!make[f.kind]) continue; // hedges and gate posts belong to the park
    yard.put(make[f.kind](f), { at: [f.x, 0, f.z], ry: f.ry });
    if (f.kind === 'stall') yard.lamp([f.x + Math.sin(f.ry) * 1.2, 2.4, f.z + Math.cos(f.ry) * 1.2], { power: 2.2, reach: 6, halo: 0.9 });
  }
  yard.lamp([29.6, 6, 39.3], { power: 4, reach: 12, halo: 2 });

  for (const [ax, az, bx, bz] of PENNANTS) yard.put(Built.bunting(yard, { from: [ax, 3.7, az], to: [bx, 3.7, bz], dip: 0.55 }), { part: `${ax + bx < 0 ? 'west' : 'east'} south` });

  // Blades in the garden, some with a candle at the foot.
  SWORDS.forEach(([x, z, ry, l], i) => {
    const p = P().merge(greatsword(yard, { tint: yard.pick(['#8d90a6', '#7c7a92', '#9a8f8a']), l, edge: '#6a6780' }), { at: [0, -0.22, 0], rz: yard.range(-0.1, 0.1), rx: yard.range(-0.08, 0.08) });
    p.add(rough(ico(0.42), 0.12, i + 2), '#7d7488', { p: [0.06, 0, 0], s: [1.3, 0.55, 1.1], ao: 0.4 });
    if (i % 2 === 0) p.add(cyl(0.07, 0.08, 0.24, 6), '#e6dcc8', { p: [0.42, 0.14, 0.34], ao: 0 }).lit(octa(0.07), '#ffb65c', 2.2, { p: [0.42, 0.36, 0.34], s: [0.8, 1.7, 0.8] });
    yard.put(p, { at: [x, 0, z], ry });
    if (i % 2 === 0) yard.lamp([x + Math.cos(ry) * 0.42 + Math.sin(ry) * 0.34, 0.6, z - Math.sin(ry) * 0.42 + Math.cos(ry) * 0.34], { power: 1.5, reach: 3.6, halo: 0.6 });
  });
}

function raiseBuildings(yard) {
  const smoke = [];
  for (const [id, { at, ry }] of Object.entries(TOWN_SITES)) {
    const m = yard.put(Built[id](yard), { at, ry });
    const out = (p) => new THREE.Vector3(...p).applyMatrix4(m).toArray();
    for (const h of Built.HEARTHS[id]) yard.lamp(out(h.at), { tint: h.color, power: h.power * 0.11, reach: h.reach, halo: id === 'still' ? 1.2 : 2.6, shine: 0.22 });
    for (const c of Built.CHIMNEYS[id]) smoke.push({ ...c, at: out(c.at) });
    const [x, z] = placeOf(id).door;
    // The Still is small and has lights enough of its own.
    if (id !== 'still') yard.lamp([x, 3.4, z], { tint: id === 'vault' ? '#7ff0d0' : EMBER, power: id === 'vault' ? 1.3 : 2.6, reach: 9, halo: 0 });
  }
  // A few of each kind of house, dealt out along the streets.
  const homes = new Map();
  const deal = new Map();
  for (const h of HOUSES) {
    if (!homes.has(h.kind)) homes.set(h.kind, [0, 1].map(() => Built.house(yard, { kind: h.kind })));
    const n = deal.get(h.kind) ?? 0;
    deal.set(h.kind, n + 1);
    yard.put(homes.get(h.kind)[n % 2], { at: [h.x, 0, h.z], ry: h.ry });
    yard.lamp([h.x + Math.sin(h.ry) * (h.d / 2 + 1.3), 2.6, h.z + Math.cos(h.ry) * (h.d / 2 + 1.3)], { power: 1.5, reach: 6.5, halo: 0 });
  }
  return Built.chimneySmoke(smoke, { puffs: 8 });
}

// ---- light

/** Shadow camera that covers a box of the world exactly, seen from the sun. */
function fitShadow(light, box3, size) {
  light.position.copy(box3.getCenter(new THREE.Vector3())).addScaledVector(SUN, 160);
  light.target.position.copy(box3.getCenter(new THREE.Vector3()));
  light.updateMatrixWorld();
  light.target.updateMatrixWorld();
  const cam = light.shadow.camera;
  cam.position.copy(light.position);
  cam.lookAt(light.target.position);
  cam.updateMatrixWorld();
  const seen = new THREE.Box3();
  for (const x of [box3.min.x, box3.max.x]) for (const y of [box3.min.y, box3.max.y]) for (const z of [box3.min.z, box3.max.z]) seen.expandByPoint(new THREE.Vector3(x, y, z).applyMatrix4(cam.matrixWorldInverse));
  Object.assign(cam, { left: seen.min.x, right: seen.max.x, bottom: seen.min.y, top: seen.max.y, near: Math.max(1, -seen.max.z - 10), far: -seen.min.z + 10 });
  light.shadow.mapSize.set(...size);
}

function lights() {
  const sun = new THREE.DirectionalLight('#ffac72', 2.7);
  sun.castShadow = true;
  sun.shadow.camera.layers.set(STILL_SHADOW);
  fitShadow(sun, new THREE.Box3(new THREE.Vector3(-56, 0, 18), new THREE.Vector3(56, 13, 128)), [4096, 4096]);
  sun.shadow.normalBias = 0.05;
  sun.shadow.bias = -0.0005;
  sun.shadow.radius = 1.6;
  sun.shadow.autoUpdate = false;
  sun.shadow.needsUpdate = true;

  // Adds no light of its own: the ground takes the sun away wherever this one is in shadow.
  const near = new THREE.DirectionalLight('#000000', 0);
  near.castShadow = true;
  near.shadow.camera.layers.set(HERO_SHADOW);
  near.shadow.mapSize.set(1024, 1024);
  near.shadow.normalBias = 0.02;
  near.shadow.bias = -0.0006;
  near.shadow.radius = 1.4;
  Object.assign(near.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 10, far: 70 });

  const fill = new THREE.DirectionalLight('#7f98e6', 1);
  fill.position.set(130, 100, 40);
  const sky = new THREE.HemisphereLight('#98a0d6', '#7d6050', 1.15);
  // Lamps for the heroes. What is baked does not see them.
  const lamp = (tint, power, reach, at) => { const l = new THREE.PointLight(tint, power, reach, 1.6); l.position.set(...at); return l; };
  const gate = lamp('#ffb264', 60, 34, [0, 6.5, 26.5]);
  const forge = lamp('#ff8a3c', 40, 16, [-21, 2.6, 85]);
  const heart = lamp('#ffb868', 26, 15, [FOUNTAIN.x, 3.4, FOUNTAIN.z]);
  /** One lamp that is always at the street light nearest to the player. */
  const roving = lamp(EMBER, 0, 12, [0, 3, 90]);
  return { all: [sun, sun.target, near, near.target, fill, sky, gate, forge, heart, roving], sun, sky, near, forge, roving };
}

const SPOTS = LAMP_POSTS.map(([x, z]) => [x, z]);

/**
 * The town with its Tower.
 *   calm   nothing sways, flows or flies
 * update(time, camera, focus): focus is where the player stands (a Vector3), and what hides the player dissolves; without
 * one, the middle of what the camera sees.
 */
export function buildTown({ calm = false } = {}) {
  const yard = new Yard(11);
  const ground = layGround(yard);
  layHills(yard);
  growGrass(yard, ground);
  const smoke = raiseBuildings(yard);
  townWall(yard);
  fountain(yard);
  furnish(yard);
  const waters = buildPark(yard);
  // The gate throws its light down the stair and along the avenue.
  yard.lamp([0, 5.5, 29], { tint: '#ffb060', power: 5, reach: 27, halo: 0 });
  yard.halos.push({ at: [0, 8, 24], size: 13, c: color('#ff9a4a').multiplyScalar(0.2) });

  const object = yard.finish();
  const tower = buildTower({ inTown: true });
  const greenery = avenue(object, yard.time);
  tower.object.traverse((o) => { if (o.castShadow) castStill(o); });
  object.add(tower.object, smoke.object, ...waters);
  const { ember, falls } = emberAndFalls(yard.time);
  object.add(ember, falls);
  const flies = motes({ count: 90, area: [21, 1.3, 17], center: [-31, 1.5, 51], color: ['#c9ff9e', '#ffe79a'], power: 1.7, size: 0.13, rise: 0.05, sway: 1.3, blink: 1.1, seed: 8 });
  const sparks = motes({ count: 60, area: [6, 5, 7], center: [0, 6, 29], color: ['#ffb070', '#ffd8a0'], power: 1.6, size: 0.12, rise: 0.6, sway: 0.8, seed: 4 });
  object.add(flies.object, sparks.object);
  const light = lights();
  object.add(...light.all);
  const fog = new THREE.Fog('#976d89', 46, 560);
  const daylight = townLighting(light, tower, fog);
  const garden = calm ? null : butterflies();
  if (garden) object.add(garden.mesh);

  const at = new THREE.Vector3();
  const lamp = { i: -1, level: 0 };
  let last = null;
  // Everything is drawn in the first frames, wherever it is, so that nothing has to be prepared later while walking.
  const culled = [];
  object.traverse((o) => { if (o.frustumCulled && (o.isMesh || o.isPoints)) { o.frustumCulled = false; culled.push(o); } });
  let frames = 0;

  /** Keep the small shadow map around the player, in whole texels so that edges do not crawl. */
  const followShadow = () => {
    const { near } = light;
    const cam = near.shadow.camera;
    const texel = (cam.right - cam.left) / near.shadow.mapSize.x;
    const right = new THREE.Vector3(0, 1, 0).cross(SUN).normalize();
    const up = SUN.clone().cross(right);
    const snap = (axis) => Math.round(at.dot(axis) / texel) * texel;
    near.target.position.copy(right.multiplyScalar(snap(right))).addScaledVector(up, snap(up)).addScaledVector(SUN, at.dot(SUN));
    near.position.copy(near.target.position).addScaledVector(SUN, 40);
  };

  const flow = (t) => {
    yard.time.value = t;
    garden?.update(t);
    smoke.update(t);
    flies.update(t);
    sparks.update(t);
    ember.position.set(FOUNTAIN.x, 2.86 + Math.sin(t * 1.1) * 0.07, FOUNTAIN.z);
    ember.rotation.y = t * 0.5;
    light.forge.intensity = 40 * (1 + Math.sin(t * 9) * 0.07 + Math.sin(t * 14.3) * 0.05);
  };
  flow(0);

  return {
    object,
    background: color('#2a1c44'),
    fog,
    sun: light.sun,
    update(time, camera, focus) {
      if (frames < 4 && ++frames === 4) for (const o of culled) o.frustumCulled = true;
      if (focus) at.copy(focus);
      else camera.getWorldDirection(at).multiplyScalar(14).add(camera.position).setY(0);
      greenery(at.x,at.z);
      followShadow();
      // Mirrored like the shader's view position: positive depth in front of the camera.
      if (focus) yard.hero.value.set(at.x, at.y + 1.1, at.z).applyMatrix4(camera.matrixWorldInverse).negate();
      const dt = last === null ? 1 : Math.min(0.1, Math.max(0, time - last));
      last = time;
      // The lamp fades out before it moves on to the next post.
      let best = 0;
      let least = Infinity;
      SPOTS.forEach(([x, z], i) => { const d = (x - at.x) ** 2 + (z - at.z) ** 2; if (d < least) [best, least] = [i, d]; });
      if (best !== lamp.i && lamp.level < 0.02) {
        lamp.i = best;
        light.roving.position.set(SPOTS[best][0], 3, SPOTS[best][1]);
      }
      lamp.level = damp(lamp.level, best === lamp.i ? 1 : 0, best === lamp.i ? 4 : 12, dt);
      light.roving.intensity = 22 * lamp.level;
      const t = calm ? 0 : time;
      if (!calm) flow(t);
      tower.update(t + 40, camera.position.y, Math.atan2(camera.position.x, camera.position.z));
      daylight(Date.now());
    },
    dispose: () => { garden?.mesh.dispose(); disposeScene(object); },
  };
}

