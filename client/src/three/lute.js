/**
 * The bard's instrument: how it looks in every region, and how two hands play it.
 * Built like every weapon, pointing along +Y: the middle of the soundboard is the origin, the strings face +Z.
 */
import * as THREE from 'three';
import { attach, box, cone, cyl, octa, part, plate, taper, torus } from './kit.js';
import { lamp, lights, mirror, shade } from './monsters/common.js';

/** Hollow back of the body: the outline drawn in twice towards -Z, so every rib becomes a facet. */
function bowl(outline, depth) {
  const rings = [[1, 0], [0.8, 0.62], [0.34, 1]].map(([k, z]) => outline.map(([x, y]) => [x * k, y * k, -z * depth]));
  const v = [];
  outline.forEach((_, i) => {
    const n = (i + 1) % outline.length;
    for (let r = 0; r < 2; r++) v.push(...rings[r][i], ...rings[r + 1][i], ...rings[r][n], ...rings[r][n], ...rings[r + 1][i], ...rings[r + 1][n]);
    v.push(...rings[2][i], 0, 0, -depth, ...rings[2][n]);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  return g;
}

const both = (half) => [...half, ...mirror(half, -1).reverse()];
const grown = (outline, k) => outline.map(([x, y]) => [x * k, y * k]);
const PEAR = both([[0.1, -0.25], [0.18, -0.18], [0.215, -0.06], [0.195, 0.07], [0.12, 0.18], [0.045, 0.27]]);
const ROUND = both([[0.11, -0.24], [0.2, -0.16], [0.245, -0.02], [0.215, 0.11], [0.12, 0.2], [0.045, 0.24]]);
const LEAF = both([[0.02, -0.31], [0.13, -0.2], [0.2, -0.05], [0.18, 0.08], [0.1, 0.19], [0.04, 0.29]]);
const SHARD = both([[0.03, -0.32], [0.17, -0.13], [0.23, 0.05], [0.12, 0.13], [0.045, 0.27]]);
const WAIST = both([[0.12, -0.25], [0.21, -0.15], [0.19, -0.03], [0.13, 0.03], [0.17, 0.12], [0.11, 0.2], [0.045, 0.24]]);

/** wood: ribs, face: soundboard, more(c): what only this region's instrument has. */
const MAKE = {
  entrance: { shape: PEAR, wood: '#7a4a2e', face: '#dcb779', neck: '#4a3029' },
  forest: { shape: LEAF, wood: '#5f4a2c', face: '#c9b274', neck: '#5a4327', more: ({ lit }) => [
    ...[[-1, 0.75, 0.55], [1, 0.8, -0.7]].flatMap(([s, y, lean]) => [part(taper(0.012, 0.03, 0.2, 0.012, 0.03), '#6b5230', { p: [s * 0.055, y, -0.05], r: [-0.4, 0, lean] }), part(plate([[0, 0], [0.045, 0.06], [0, 0.15], [-0.045, 0.06]], 0.015), '#7fae5a', { p: [s * 0.1, y + 0.07, -0.09], r: [-0.5, 0, lean * 1.6] })]),
    part(plate([[0, 0], [0.05, 0.07], [0, 0.17], [-0.05, 0.07]], 0.015), '#6d9c4c', { p: [0.15, -0.17, 0.03], r: [0.2, 0, -2.2] }),
    ...lit([part(octa(0.022), '#fff', { p: [-0.13, 0.86, -0.11] }), part(octa(0.022), '#fff', { p: [0.13, 0.9, -0.11] })]),
  ] },
  wastes: { shape: ROUND, wood: '#7d3f2a', face: '#d8935a', neck: '#3d2823', more: () => [
    ...[-1, 1].map((s) => part(cyl(0.026, 0.026, 0.012, 6), '#3a1f1a', { p: [s * 0.1, 0.07, 0.022], r: [Math.PI / 2, 0, 0], ao: 0 })),
    ...[-2, -1, 0, 1, 2].map((i) => part(taper(0.018, 0.026, 0.12, 0.02, 0.02), '#e8dcc0', { p: [i * 0.055, -0.225 + Math.abs(i) * 0.017, 0.015], r: [0.35, 0, -i * 0.22] })),
    part(cone(0.04, 0.2, 5), '#e8dcc0', { p: [0, 0.8, -0.13], r: [-1.1, 0, 0] }),
  ] },
  abyss: { shape: ROUND, wood: '#3f7f8a', face: '#e9cdbd', neck: '#2c5a6b', more: ({ trim }) => [
    ...[[0.2, 0.05, 0], [0.155, 0.09, 1], [0.1, 0.12, 2], [0.05, 0.14, 3]].map(([r, z, i]) => part(torus(r, 0.028 - i * 0.003, 8), i % 2 ? '#d99a92' : '#e9b9a8', { p: [0.02 * i, -0.02 - 0.015 * i, -z - 0.03] })),
    ...[-1, 1].flatMap((s) => [part(taper(0.022, 0.045, 0.3, 0.022, 0.04), '#e9b9a8', { p: [s * 0.17, 0.29, -0.02], r: [0, 0, -s * 0.15] }), part(cone(0.024, 0.13, 5), '#e9b9a8', { p: [s * 0.17, 0.49, -0.02], r: [0, 0, s * 0.5] })]),
    part(cyl(0.016, 0.016, 0.36, 5), trim, { p: [0, 0.4, -0.02], r: [0, 0, Math.PI / 2] }),
  ] },
  frost: { shape: SHARD, wood: '#6f9cc4', face: '#dcecf6', neck: '#5c7fae', more: () => [
    ...[0, 1, 2, 3].flatMap((i) => [-1, 1].map((s) => part(cone(0.022, 0.2 - i * 0.028, 4), '#cfe9f8', { p: [s * (0.075 + (3 - i) * 0.02), 0.27 + i * 0.095, -0.015], r: [0, 0, -s * (1.05 - i * 0.1)] }))),
    part(cone(0.035, 0.22, 4), '#e8f6ff', { p: [0, -0.4, -0.02], r: [Math.PI, 0, 0] }),
  ] },
  celestial: { shape: PEAR, wood: '#d9cdb8', face: '#5b549c', neck: '#efe5d0', more: ({ trim, lit }) => [
    part(torus(0.31, 0.018, 18, Math.PI * 1.35), trim, { p: [0, 0, -0.03], r: [0, 0, Math.PI * 0.825] }),
    ...lit([[0.09, 0.05], [-0.1, -0.02], [0.12, -0.1], [-0.07, 0.12], [-0.12, -0.13]].map(([x, y], i) => part(octa(0.014 + (i % 2) * 0.006), '#fff', { p: [x, y, 0.022] }))),
  ] },
  kings: { shape: WAIST, wood: '#7c2f42', face: (x) => (x > 0 ? '#e2bd62' : '#a83f4c'), neck: '#3b1f30', more: ({ trim }) => [
    ...[-1, 0, 1].flatMap((i) => [part(taper(0.02, 0.055, 0.2, 0.02, 0.03), i ? '#a83f4c' : '#e2bd62', { p: [i * 0.09, 0.86 - Math.abs(i) * 0.05, -0.13], r: [-0.7, 0, -i * 0.85] }), part(octa(0.034), trim, { p: [i * 0.175, 0.93 - Math.abs(i) * 0.09, -0.2] })]),
  ] },
  unknown: { shape: SHARD, wood: '#2a2145', face: '#4a3c78', neck: '#1f1836', more: ({ lit }) => [
    ...[[0.27, -0.12, 0.7], [-0.29, 0.02, -0.4], [0.24, 0.17, -0.3], [-0.2, -0.27, 0.5]].map(([x, y, r]) => part(plate([[-0.05, -0.05], [0.04, -0.03], [0.01, 0.08]], 0.03), '#3a2f63', { p: [x, y, -0.03], r: [0.2, r, r * 2] })),
    ...lit([part(plate([[0, 0.16], [0.02, 0.05], [0.005, -0.02], [0.03, -0.12], [-0.012, -0.03], [-0.022, 0.05]], 0.012), '#fff', { p: [-0.12, -0.04, 0.02], r: [0, 0, 0.25] })]),
  ] },
};

/** Everything of a lute into `g`. Rarity shows in the rim, the pegs and the light of rosette and strings. */
export function buildLute(g, gear, solid, { metal, trim, gem, rarity, rank, bright, glow }) {
  const { shape, wood, face, neck, more } = MAKE[gear.region];
  const k = 1.05 + rank * 0.03;
  const outline = grown(shape, k);
  const top = 0.27 * k;
  const lit = [];
  const tint = new THREE.Color();
  const parts = [
    part(bowl(grown(outline, 0.98), 0.15), wood, { ao: 0.3, vary: 0.16 }),
    part(plate(outline, 0.03), trim, { p: [0, 0, 0] }),
    part(plate(grown(outline, 0.88), 0.02), typeof face === 'function' ? (x) => tint.set(face(x)) : face, { p: [0, 0, 0.012], ao: 0.1, vary: 0.04 }),
    // Bridge, rosette, neck, frets
    part(box(0.15, 0.028, 0.03), neck, { p: [0, -0.15, 0.03] }),
    part(cyl(0.062, 0.062, 0.012, 8), trim, { p: [0, 0.035, 0.02], r: [Math.PI / 2, 0, 0], ao: 0 }),
    part(cyl(0.047, 0.047, 0.016, 8), '#241722', { p: [0, 0.035, 0.021], r: [Math.PI / 2, 0, 0], ao: 0 }),
    part(taper(0.055, 0.075, 0.42, 0.04, 0.055), neck, { p: [0, top + 0.19, -0.005] }),
    ...[0.06, 0.15, 0.23, 0.3].map((y) => part(box(0.068, 0.012, 0.05), metal, { p: [0, top + y, 0.004] })),
    // Pegbox, bent back
    part(taper(0.06, 0.055, 0.19, 0.03, 0.045), neck, { p: [0, top + 0.44, -0.075], r: [-1.0, 0, 0] }),
    part(octa(0.035 + rank * 0.004), trim, { p: [0, top + 0.5, -0.17] }),
    ...[-1, 1].flatMap((s) => [0, 1, 2].map((i) => part(taper(0.045, 0.02, 0.05, 0.018, 0.014), trim, { p: [s * 0.055, top + 0.42 + i * 0.028, -0.045 - i * 0.042], r: [-1.0, 0, -s * Math.PI / 2] }))),
    ...(rank >= 3 ? [-1, 1].map((s) => part(plate([[0, 0], [s * 0.1, 0], [s * 0.17, 0.14], [s * 0.06, 0.08], [s * 0.02, 0.16]], 0.022), trim, { p: [s * 0.06, top - 0.09, -0.012] })) : []),
    ...(more?.({ trim, lit: (list) => (lit.push(...list), []) }) ?? []),
  ];
  attach(g, parts, solid);
  if (rank >= 1) lit.push(part(torus(0.03, 0.009, 8), '#fff', { p: [0, 0.035, 0.03] }), part(octa(0.017), '#fff', { p: [0, 0.035, 0.03] }));
  if (lit.length) lights(g, lit, rank >= 3 ? glow : lamp(gem, 1.5 + rank * 0.2));
  const strings = lamp(bright ? rarity : '#f0e2c4', bright ? 1.9 : 0.85);
  lights(g, [-1.5, -0.5, 0.5, 1.5].map((i) => part(box(bright ? 0.0085 : 0.0065, 0.56 + top, 0.006), '#fff', { p: [i * 0.0165, top / 2 + 0.13, 0.043] })), strings);
  g.userData.strings = strings;
  return g;
}

// ------------------------------------------------------------------ playing

/** Wrist positions on the instrument [across, along, off the strings] when nothing happens. */
const FRET = [0.035, 0.5, -0.02];
const PLUCK = [-0.02, -0.1, 0.085];
const ELBOW = { armR: new THREE.Vector3(-0.75, -0.55, -0.5), armL: new THREE.Vector3(0.5, -1, 0.1) };
const BONE = 0.27;

const [to, along, bend, side] = Array.from({ length: 4 }, () => new THREE.Vector3());
const basis = new THREE.Matrix4();

/** Bend an arm so that its wrist is at `to`, in the space its shoulder hangs in, with the elbow towards `pole`. */
function reach(upper, fore, pole) {
  along.subVectors(to, upper.position);
  const d = Math.min(BONE * 2 - 0.004, Math.max(0.12, along.length()));
  along.normalize();
  bend.copy(pole).addScaledVector(along, -pole.dot(along)).normalize();
  const a = Math.acos(d / 2 / BONE);
  // The upper arm points along -Y and the forearm swings towards +Z, away from the elbow.
  const y = along.clone().multiplyScalar(-Math.cos(a)).addScaledVector(bend, -Math.sin(a));
  const z = along.multiplyScalar(Math.sin(a)).addScaledVector(bend, -Math.cos(a));
  upper.quaternion.setFromRotationMatrix(basis.makeBasis(side.crossVectors(y, z), y, z));
  fore.rotation.set(-2 * a, 0, 0);
}

/**
 * Hands for a rig whose `lute` joint carries the instrument. Returns a function to call after the body is posed:
 *   at(name, rest)  value of a clip's own track: `pluck` and `fret` are wrist positions on the instrument
 *   free(joint)     true while the clip moves that arm itself
 *   song            0..1 a song is running: keep strumming in time
 *   struck          seconds since the clip's stroke, negative before it, null without a stroke;  loud: how bright it rings
 */
export function player(j, strings) {
  const hand = (arm, fore, p) => {
    to.set(...p).applyQuaternion(j.lute.quaternion).add(j.lute.position);
    reach(j[arm], j[fore], ELBOW[arm]);
  };
  return ({ time = 0, song = 0, struck = null, loud = 1, at = (_, rest) => rest, free = () => false }) => {
    const beat = time * 7.4;
    if (song && struck === null) {
      j.chest.rotation.z += Math.sin(beat / 2) * 0.05 * song;
      j.head.rotation.x += Math.cos(beat) * 0.07 * song;
    }
    const stroke = struck === null ? 0.012 + song * 0.055 : 0;
    const [x, y, z] = at('pluck', PLUCK);
    if (!free('armR')) hand('armR', 'foreR', [x + Math.sin(beat) * stroke, y, z + Math.cos(beat) * stroke * 0.3]);
    const [u, v, w] = at('fret', FRET);
    // Every other bar the left hand moves to another chord.
    if (!free('armL')) hand('armL', 'foreL', [u, v - (struck === null ? THREE.MathUtils.smoothstep(Math.sin(beat / 8), -0.25, 0.25) * 0.07 : 0), w]);
    const ring = struck === null ? song * (0.35 + 0.35 * Math.max(0, Math.cos(beat))) : struck < 0 ? 0 : 2 * loud * Math.exp(-struck * 5);
    strings.level(1 + ring);
  };
}
