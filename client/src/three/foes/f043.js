import { ease } from '../kit.js';
import { footfall } from '../monsters/rig.js';
import {
  SIDES, TAU, along, arm, cone, creature, cyl, eyes, glance, grade, hop, hull, ico, inStep, lerp, lit, octa, part, plate, pose, remains, rough, shade, slab, spray, stretch, swing, taper, torus, trail, tube, turned, twoLegs,
} from './kit.js';

const clamp = (k) => Math.min(1, Math.max(0, k));
const plain = (c) => grade(c, c, 0, 1)(0, 0);
const flat = [-Math.PI / 2, 0, 0];
const starry = (n, r, deep = 0.42) => Array.from({ length: n * 2 }, (_, i) => { const w = i % 2 ? r * deep : r; return [Math.sin((i / (n * 2)) * TAU) * w, Math.cos((i / (n * 2)) * TAU) * w]; });
/** A star with some body to it: two flat ones, one behind the other. */
const star = (r, h = 0.12, n = 5, deep = 0.5) => slab(starry(n, r, deep), h, 0.035);

const NIGHT = '#2a3192';
const DEEP = '#171a5c';
const GOLD = '#ffc53d';
const PALE = '#fff3cf';

/**
 * Three stars were his belt. Without them nothing holds the upper half to the lower, and both have got used to it. The
 * string of his bow has come off as well, and he does not remember which came first.
 */
export const orionHusk = creature((rig) => {
  const hips = rig.joint(null, 0, 1.42, 0);
  rig.put(hips, [
    // A kilt of night with a hem of gold.
    part(turned([[-0.36, 0.5], [-0.3, 0.52], [0.06, 0.38], [0.1, 0.34]], 8), grade(DEEP, NIGHT, -0.3, 0.1), { s: [1.1, 1, 0.85], ao: 0 }), part(torus(0.53, 0.05, 8), GOLD, { p: [0, -0.33, 0], r: [Math.PI / 2, 0, Math.PI / 8], s: [1.1, 0.85, 1], ao: 0 }), part(torus(0.36, 0.06, 8), GOLD, { p: [0, 0.1, 0], r: [Math.PI / 2, 0, Math.PI / 8], s: [1.1, 0.85, 1], ao: 0 }),
    ...[[-0.3, -0.1, 0.36], [0.24, -0.2, 0.4], [0.05, -0.05, 0.36], [-0.2, -0.12, -0.38], [0.28, -0.16, -0.36]].map(([x, y, z], i) => part(octa(0.045 + (i % 2) * 0.02), '#ffffff', { p: [x, y, z], ao: 0 })),
  ]);
  // What is left of the belt: three settings, and nothing in them.
  const belt = rig.joint(hips, 0, 0.5, 0.04);
  const rings = [-1, 0, 1].map((i) => {
    const j = rig.joint(belt, i * 0.46, i * 0.13, 0.16 - Math.abs(i) * 0.06);
    rig.put(j, [part(torus(0.19, 0.06, 8), GOLD, { r: [-0.7, 0, 0], ao: 0 }), ...[0, 1, 2, 3].map((k) => { const w = (k + 0.5) * (Math.PI / 2); return part(cone(0.035, 0.14, 4), GOLD, { p: [Math.sin(w) * 0.24, Math.cos(w) * 0.24 * 0.76, Math.cos(w) * 0.24 * 0.64], r: [-0.7, 0, -w], ao: 0 }); })]);
    return { i, j };
  });

  const chest = rig.joint(hips, 0, 0.98, 0);
  const line = (a, b, r = 0.045) => part(tube([a, a.map((n, i) => (n + b[i]) / 2), b], r, { sides: 5, steps: 1 }), GOLD, { ao: 0 });
  // Broad above, a point below, as he stands in the sky.
  rig.put(chest, [
    part(turned([[-0.02, 0.06], [0.12, 0.26], [0.56, 0.62], [0.86, 0.76], [1.02, 0.62], [1.14, 0.24]], 8), grade(DEEP, NIGHT, 0, 0.8), { s: [1.05, 1, 0.62], ao: 0 }),
    line([0, 0.02, 0.1], [0.7, 0.9, 0.3]), line([0, 0.02, 0.1], [-0.7, 0.9, 0.3]), line([-0.7, 0.9, 0.3], [0.7, 0.9, 0.3]), line([0, 0.02, -0.1], [0.7, 0.9, -0.3]), line([0, 0.02, -0.1], [-0.7, 0.9, -0.3]),
    ...[[0.2, 0.62, 0.42], [-0.26, 0.7, 0.44], [-0.02, 0.4, 0.33], [0.1, 0.82, 0.47], [0.3, 0.7, -0.42], [-0.18, 0.5, -0.37], [-0.36, 0.8, -0.42]].map(([x, y, z], i) => part(octa(0.045 + (i % 3) * 0.018), '#ffffff', { p: [x, y, z], ao: 0 })),
    // The quiver.
    part(cyl(0.2, 0.15, 0.9, 7), '#b0522f', { p: [0.1, 0.62, -0.58], r: [0.1, 0, 0.5], ao: 0 }), part(torus(0.2, 0.05, 7), GOLD, { p: [-0.12, 1.02, -0.62], r: [Math.PI / 2 + 0.1, 0.5, 0], ao: 0 }),
    ...[[-0.22, 1.32, -0.6, 0.5], [-0.38, 1.2, -0.66, 0.72], [-0.12, 1.24, -0.68, 0.3]].flatMap(([x, y, z, t]) => [part(cyl(0.03, 0.03, 0.4, 4), PALE, { p: [x + 0.1, y - 0.2, z], r: [0, 0, t], ao: 0 }), part(slab(starry(4, 0.17, 0.4), 0.07, 0.02), '#ff6a3a', { p: [x, y, z], r: [-0.6, 0, t], ao: 0 })]),
  ]);
  for (const s of SIDES) {
    const j = rig.joint(chest, s * 0.76, 0.96, 0);
    rig.put(j, [part(ico(0.24, 0), s < 0 ? '#e8502c' : '#5a78f0', { ao: 0 })]);
    rig.shine(j, [lit(star(0.27, 0.12, 4, 0.4), s < 0 ? '#ff9a5a' : '#bfe0ff', { p: [0, 0.16, 0.12], r: [-0.9, 0, 0] })]);
  }

  const head = rig.joint(chest, 0, 1.36, 0.08);
  rig.put(head, [
    part(ico(0.31, 1), NIGHT, { s: [0.95, 1.08, 0.95], ao: 0.1 }), part(taper(0.2, 0.05, 0.3, 0.12, 0.04), GOLD, { p: [0, -0.32, 0.2], r: [0.35, 0, 0], ao: 0 }),
    // A hunter's cap: a long peak in front, the back turned up, and a feather longer than itself.
    part(hull([[-0.36, 0.14, 0.2, 0.2], [-0.2, 0.16, 0.36, 0.26], [0.06, 0.12, 0.37, 0.22], [0.3, 0.04, 0.24, 0.1], [0.54, 0.0, 0.03, 0.03]], 8), grade('#3d49c4', '#5668ee', 0, 0.4), { p: [0, 0.2, -0.04], ao: 0 }), part(tube([[0, 0.16, 0.54], [0.32, 0.18, 0.22], [0.4, 0.26, -0.14], [0, 0.4, -0.46], [-0.4, 0.26, -0.14], [-0.32, 0.18, 0.22]], 0.065, { sides: 5, steps: 12, closed: true }), GOLD, { ao: 0 }),
  ]);
  const plume = [0, 1, 2].reduce((all, i) => [...all, i ? rig.joint(all[i - 1], 0.02, 0.26, -0.26) : rig.joint(head, 0.3, 0.26, -0.02)], []);
  rig.soft(plume[0], [part(tube([[0, 0, 0], [0.06, 0.3, -0.2], [0.06, 0.58, -0.56], [0.0, 0.66, -1.0]], (t) => 0.05 + 0.13 * Math.sin(Math.min(1, t * 1.1) * Math.PI) ** 0.8, { sides: 5, steps: 9, squash: 0.4 }), grade('#ffffff', '#ffe28a', 0, 0.66), { ao: 0 })], along(2, plume, [0, -0.3, -0.62]));

  // ---------------------------------------------------------------- arms, and a bow as long as himself
  const left = arm(rig, { s: -1, from: chest, shoulder: [0.76, 0.94, 0], hand: [1.12, 0.2, 0.42], r: [0.17, 0.12, 0.07], color: GOLD, sleeve: NIGHT, bend: [0.24, -0.2, -0.12] });
  const right = arm(rig, { s: 1, from: chest, shoulder: [0.76, 0.94, 0], hand: [0.98, 0.0, 0.42], r: [0.17, 0.12, 0.07], color: GOLD, sleeve: NIGHT, bend: [0.26, -0.12, -0.2] });
  for (const { hand: j, elbow, s } of [left, right]) {
    rig.put(j, [part(ico(0.16, 0), PALE, { ao: 0 }), ...[-1, 0, 1].map((f) => part(tube([[f * 0.08, 0, 0.06], [f * 0.1, -0.02, 0.2], [f * 0.07, -0.12, 0.24]], 0.045, { sides: 4, steps: 2 }), PALE, { ao: 0 })), part(cyl(0.13, 0.17, 0.16, 6), NIGHT, { p: [s * -0.02, 0.1, -0.12], r: [0.8, 0, 0], ao: 0 })]);
    rig.put(elbow, [part(slab(starry(4, 0.22, 0.4), 0.12, 0.03), '#ffffff', { r: [-0.8, 0, 0], ao: 0 })]);
  }
  const bow = rig.joint(left.hand, 0, 0, 0.04);
  const LONG = 1.5;
  const bend = (t) => [0, t * LONG, 0.16 - (1 - Math.cos(t * 1.25)) * 0.95 + (Math.abs(t) > 0.85 ? (Math.abs(t) - 0.85) * 2 : 0)];
  rig.put(bow, [
    part(tube(Array.from({ length: 13 }, (_, i) => bend(i / 6 - 1)), (t) => 0.045 + 0.055 * Math.sin(t * Math.PI), { sides: 6, steps: 18 }), GOLD, { ao: 0 }), part(cyl(0.12, 0.12, 0.42, 7), '#e8502c', { p: [0, 0, 0.15], ao: 0 }),
    ...[-0.55, 0.55].map((t) => part(slab(starry(4, 0.21, 0.4), 0.12, 0.03), '#ffffff', { p: bend(t), r: [-0.6, 0, 0], ao: 0 })),
  ]);
  rig.shine(bow, SIDES.map((s) => lit(star(0.21, 0.1, 5, 0.45), '#fff0b0', { p: [bend(s)[0], bend(s)[1], bend(s)[2]], r: [-0.8, 0, 0] })));
  // The string is fast at the top only. When he means it he finds the other end.
  const nock = rig.joint(bow, 0.1, LONG * 0.42, -0.62);
  const end = rig.joint(bow, -0.04, -LONG * 0.16, -0.95);
  const cord = [bow, bend(1), nock, [0, 0, 0]];
  rig.span(...cord, 0.028, 0.028, '#ffffff', { seg: 4, ao: 0 });
  rig.span(nock, [0, 0, 0], end, [0, 0, 0], 0.028, 0.02, '#ffffff', { seg: 4, ao: 0 });
  // The star he shoots is in his hand for as long as he draws.
  const arrow = rig.joint(right.hand, -0.06, 0.02, 0.1);
  rig.hidden.add(arrow.userData.bone);
  rig.put(arrow, [part(cyl(0.035, 0.035, 1.8, 5), PALE, { p: [0, 0, 0.85], r: [Math.PI / 2, 0, 0], ao: 0 })]);
  rig.shine(arrow, [lit(star(0.3, 0.12, 5, 0.45), '#fff0b0', { p: [0, 0, 1.85], r: flat })]);

  // ---------------------------------------------------------------- legs
  const before = rig.joints.length;
  const walk = twoLegs(rig, {
    body: hips, hip: [0.26, -0.26, 0], foot: [0.36, 0], leg: [0.2, 0.13, 0.08], color: NIGHT, shin: GOLD, bend: [0.06, 0.02, 0.24], step: 0.86, lift: 0.26, roll: 0.07, bob: 0.08, rear: 0.12, push: 0.24, sink: 0.24, fall: 'none',
    shoe: () => [part(cyl(0.16, 0.14, 0.3, 7), '#4353d6', { p: [0, 0.2, 0], ao: 0 }), part(torus(0.16, 0.045, 7), GOLD, { p: [0, 0.36, 0], r: [Math.PI / 2, 0, 0], ao: 0 }), part(hull([[-0.16, 0.1, 0.13, 0.1], [0.1, 0.1, 0.17, 0.11], [0.42, 0.08, 0.1, 0.08], [0.6, 0.12, 0.02, 0.02]], 7), '#4353d6', { ao: 0 })],
  });
  const [footL, kneeL, footR, kneeR] = rig.joints.slice(before);
  for (const j of [kneeL, kneeR]) rig.put(j, [part(slab(starry(4, 0.24, 0.4), 0.13, 0.03), '#ffffff', { p: [0, 0, 0.08], r: [-0.8, 0, 0], ao: 0 })]);

  // The picture he was.
  const P = { a: [-0.72, 1.5], b: [0.62, 1.38], c: [0, 1.95], d: [-0.3, 0.2], e: [0, 0.3], f: [0.3, 0.4], g: [-0.58, -1.12], h: [0.7, -1.0], i: [1.5, 1.1], k: [1.62, 0.2], l: [1.4, -0.5], m: [-1.3, 0.7], n: [-1.1, 1.75] };
  const at = ([x, z], y = 0.07) => [x, y, 0.1 - z];
  const seen = remains(rig, [
    ...['ab', 'ac', 'bc', 'ad', 'bf', 'dg', 'fh', 'bi', 'ik', 'kl', 'am', 'mn'].map((k) => part(tube([at(P[k[0]]), at(P[k[1]])].flatMap((p, i, all) => (i ? [p] : [p, p.map((n, q) => (n + all[1][q]) / 2)])), 0.035, { sides: 4, steps: 1 }), '#ffffff', { ao: 0 })),
    ...Object.entries(P).map(([k, p]) => ('def'.includes(k) ? part(torus(0.13, 0.045, 7), GOLD, { p: at(p, 0.08), r: flat, ao: 0 }) : part(star('abgh'.includes(k) ? 0.3 : 0.19, 0.12, 5, 0.45), k === 'a' ? '#ff7a45' : GOLD, { p: at(p, 0.09), r: [flat[0], 0, k.charCodeAt(0)], ao: 0 }))),
  ], { from: 0.3, till: 0.72 });

  rig.late.push((a) => {
    const gone = clamp(a.death * 1.9 - 0.55);
    for (const j of [footL, kneeL, footR, kneeR]) j.scale.setScalar(Math.max(0.001, 1 - gone));
  });
  return [
    walk,
    (a) => {
      // The halves go their own ways, the upper one a little later.
      const late = Math.sin((a.turns ?? 0) * TAU - 0.9) * a.go;
      chest.position.x += late * 0.09 + Math.sin(a.time * 0.9) * 0.05 * a.live;
      chest.position.y += Math.sin(a.time * 1.6) * 0.06 * a.live + Math.abs(late) * 0.06;
      chest.position.z += a.go * 0.12;
      chest.rotation.y += late * 0.16;
      for (const { i, j } of rings) {
        j.position.y += Math.sin(a.time * 1.6 - 0.8 - i) * 0.04 * a.live;
        j.rotation.y += Math.sin(a.time * 0.8 + i * 1.3) * 0.5 * a.live + (a.burst + a.death) * 2;
        j.position.x += i * (a.burst * 0.22 + a.hit * 0.2);
      }
      const hold = a.draw;
      nock.position.lerp({ x: 0.04, y: 0.05, z: -1.65 }, hold);
      end.position.lerp({ x: bend(-1)[0], y: bend(-1)[1], z: bend(-1)[2] }, Math.max(hold, a.loose));
      if (a.loose) nock.position.lerp({ x: 0, y: 0, z: bend(1)[2] }, a.loose);
      nock.position.x += Math.sin(a.time * 2.3) * 0.08 * a.live * (1 - hold);
      end.position.x += Math.sin(a.time * 2.3 - 1) * 0.16 * a.live * (1 - hold);
      end.position.z += (Math.cos(a.time * 1.9) * 0.1 - a.go * 0.3 - a.burst * 0.4) * a.live * (1 - hold);
      arrow.scale.setScalar(Math.max(0.001, a.death ? 0 : a.draw));
      // He comes apart, and lies there as people used to draw him.
      const down = ease(clamp(a.death * 1.6));
      const gone = ease(clamp(a.death * 1.9 - 0.55));
      hips.position.y -= down * 1.25;
      hips.position.z -= down * 0.2;
      chest.position.y -= down * 0.5;
      chest.position.z -= down * 0.5;
      chest.rotation.x -= down * 1.1;
      hips.scale.set(1 - gone * 0.999, 1 - gone * 0.999, 1 - gone * 0.999);
    },
    pose(chest, { wind: [-0.1, -0.85, 0, 0.12, 0.1, -0.2], strike: [0.25, 0.75, 0, -0.1, -0.12, 0.42], rise: [-0.38, -0.2, 0, 0, 0.42, -0.3], slam: [0.7, 0.1, 0, 0, -0.4, 0.55], crouch: [0.15, 0, 0, 0, -0.42, -0.45], fly: [0.85, 0, 0, 0, -0.3, 1.0], draw: [-0.14, 1.0, 0, 0, 0.16, -0.12], loose: [0.1, 0.8, 0, 0, 0, 0.16], guard: [0.2, 0, 0, 0, -0.3], hit: [-0.35, 0.3, 0.14, 0.1, 0.05, -0.4] }),
    pose(head, { rest: [-0.4], wind: [0, 0.6], strike: [-0.1, -0.5], rise: [0.1], slam: [-0.45], crouch: [-0.2], fly: [-0.8], draw: [0, -0.95], loose: [0, -0.75], hit: [-0.2, 0, 0.3], guard: [0.3] }), glance(head, { wide: 0.45, speed: 0.6 }),
    trail(plume, { sway: [0.06, 0.05, 0.05], speed: 1.8, drag: 0.1, whip: [0.12, 0, 0] }),
    // As long as there is no string he hits people with it.
    pose(bow, { rest: [-0.22, -1.2, 0.1], wind: [-0.4, 0.5, 0.35], strike: [1.45, 1.3, 0], rise: [-1.1, 1.0, 0.4], slam: [1.5, 1.2, -0.2], crouch: [0.5, 0.4, 0.2], fly: [1.2, 1.1, 0.2], draw: [0.3, 0.2, 1.2], loose: [0.26, 0.4, 1.15], guard: [0.2, 0.5, -0.9], death: [1.2] }), swing(bow, [0.05, 0.05, 0.04], 1.1),
    pose(left.hand, { wind: [0, 0, 0, 0.35, 0.85, -0.35], strike: [0, 0, 0, 0.35, 0.05, 0.45], rise: [0, 0, 0, 0.45, 1.15, -0.4], slam: [0, 0, 0, 0.5, -0.2, 0.5], crouch: [0, 0, 0, 0.1, 0.1, -0.5], fly: [0, 0, 0, 0.3, 0.2, 0.55], draw: [0, 0, 0, -0.33, 0.8, 0.18], loose: [0, 0, 0, -0.3, 0.7, 0.2], guard: [0, 0, 0, 0.6, 0.4, 0.2], hit: [0, 0, 0, -0.2, 0.3] }),
    pose(right.hand, { wind: [0, 0, 0, 0.1, 0.2, -0.3], strike: [0, 0, 0, 0.1, 0.3, -0.35], rise: [0, 0, 0, -0.5, 1.4, -0.5], slam: [0, 0, 0, -0.5, 0.0, 0.5], fly: [0, 0, 0, 0.05, 0.3, -0.5], draw: [0, -1.0, 0, -0.86, 1.0, -0.62], loose: [0, 0, 0, 0.2, 0.9, -0.75], guard: [0, 0, 0, -0.4, 0.4, 0.2], hit: [0, 0, 0, 0.2, 0.4] }), inStep(right.hand, [0, 0, 0, 0, 0, -0.26]),
    eyes(rig, head, [0.12, 0.0, 0.26], { look: 'angry', r: 0.11, color: '#ffffff', socket: '#0f1144', turn: 0.3, tilt: -0.25 }),
    seen,
  ];
}, { size: 0.98, light: 1.35, rough: 0.6, metal: 0.05, tint: ['#2a3a9a', 0.16], height: 4.2, throws: { tint: '#ffe9a8', spark: '#ffffff', size: 1.1, trail: 3, mouth: [3.0, 1.5] } });

/** In the old books it is two stars and one line, and next to it stands: dog. It has never doubted it for a moment. */
export const twoStarDog = creature((rig) => {
  const [YELLOW, CREAM, BROWN] = ['#ffcf33', '#fff4d6', '#d9713a'];
  const HIP = 0.44;
  const chest = rig.joint(null, 0, HIP + 0.1, 0.78);
  const rump = rig.joint(null, 0, HIP + 0.08, -0.82);
  // The line.
  rig.span(rump, [0, 0.0, 0.05], chest, [0, 0.0, -0.05], 0.15, 0.15, CREAM, { seg: 7, ao: 0.1 });
  rig.put(rump, [part(star(0.52, 0.2), grade('#f0a020', YELLOW, -0.3, 0.3), { p: [0, 0.06, 0], r: [-0.62, 0, Math.PI], ao: 0 }), part(ico(0.24, 1), '#ffde6a', { p: [0, 0.03, 0], ao: 0 })]);
  rig.put(chest, [part(ico(0.24, 1), CREAM, { ao: 0 }), part(torus(0.2, 0.075, 9), '#e5322e', { p: [0, 0.08, 0.1], r: [-0.55, 0, 0], ao: 0 })]);
  const head = rig.joint(chest, 0, 0.34, 0.2);
  rig.put(head, [
    part(star(0.6, 0.24), grade('#ffb21c', YELLOW, -0.3, 0.3), { r: [-0.5, 0, 0], ao: 0 }), part(ico(0.3, 1), '#ffde6a', { p: [0, 0, 0.02], ao: 0 }),
    part(hull([[0, 0, 0.17, 0.15], [0.2, -0.03, 0.15, 0.12], [0.4, -0.05, 0.11, 0.09], [0.46, -0.05, 0.05, 0.04]], 8), CREAM, { p: [0, -0.04, 0.18], ao: 0 }), part(ico(0.085, 0), '#2a2034', { p: [0, 0.03, 0.63], s: [1.2, 0.9, 0.9], ao: 0 }),
  ]);
  const jaw = rig.joint(head, 0, -0.14, 0.24);
  rig.put(jaw, [part(hull([[0, 0, 0.12, 0.05], [0.22, 0, 0.09, 0.045], [0.28, 0, 0.03, 0.02]], 7), '#e9b98a', { ao: 0 })]);
  const tongue = rig.joint(jaw, 0.02, 0.05, 0.18);
  rig.put(tongue, [part(plate([[-0.065, 0], [0.065, 0], [0.075, -0.26], [0, -0.32], [-0.075, -0.26]], 0.04), '#ff7f92', { r: [-0.5, 0, 0], ao: 0 })]);
  const ears = SIDES.map((s) => {
    const j = rig.joint(head, s * 0.3, 0.16, 0.0);
    rig.put(j, [part(slab([[-0.1, 0.06], [0.1, 0.06], [0.17, -0.3], [0.05, -0.5], [-0.09, -0.36]].map(([x, y]) => [x * s, y]), 0.1, 0.03), BROWN, { p: [s * 0.05, 0, 0.03], r: [-0.2, 0, s * 0.3], ao: 0 })]);
    return { s, j };
  });
  const tail = [0, 1, 2].reduce((all, i) => [...all, i ? rig.joint(all[i - 1], 0, 0.17, -0.13) : rig.joint(rump, 0, 0.24, -0.16)], []);
  rig.soft(tail[0], [part(tube([[0, 0, 0], [0, 0.18, -0.14], [0, 0.4, -0.27]], (t) => 0.075 - t * 0.03, { sides: 5, steps: 5 }), CREAM, { ao: 0 })], along(1, tail, [0, 0.17, 0.34]));
  rig.shine(tail[2], [lit(star(0.17, 0.09), '#ffe07a', { p: [0, 0.1, -0.05], r: [-0.6, 0, 0] })]);
  const paws = [[chest, 1], [rump, -1]].flatMap(([from, f], k) => SIDES.map((s, i) => {
    const foot = rig.joint(null, s * 0.24, 0, from.position.z + f * 0.05);
    rig.span(from, [s * 0.17, -0.05, f * 0.03], foot, [0, 0.08, 0], 0.115, 0.095, YELLOW, { seg: 6 });
    rig.put(foot, [part(hull([[-0.1, 0.075, 0.1, 0.075], [0.08, 0.08, 0.13, 0.08], [0.2, 0.06, 0.09, 0.05]], 7), BROWN, { ao: 0 })]);
    return { s, f, from, foot, phase: [0, 0.5, 0.55, 0.05][k * 2 + i] };
  }));
  rig.late.push((a) => {
    a.dead = ease(clamp(a.death * 1.8 - 0.1));
    for (const { s, f, from, foot, phase } of paws) {
      const [ahead, up] = footfall(a.turns + phase, 0.4, 0.55);
      foot.position.set(s * 0.24, up * 0.15 * a.go + a.fly * 0.22, from.position.z + f * 0.05 + ahead * a.go + a.fly * f * 0.3 + (f > 0 ? a.stretching * 0.45 : -a.stretching * 0.1));
      foot.rotation.x += a.fly * -f * 0.5;
      if (a.dead) {
        foot.position.lerp({ x: s * 0.2, y: from.position.y + 0.42, z: from.position.z + f * 0.12 }, a.dead);
        foot.rotation.x -= a.dead * 2.4 * f;
      }
    }
  });
  return [
    (a) => {
      a.turns = (a.stride * 0.55) / 0.4;
      a.sway = Math.sin(a.turns * TAU) * a.go;
      // Good dogs stretch first: down in front, up behind.
      a.stretching = ease(clamp(Math.sin(a.time * 0.8 + 2.4) * 4 - 2.7)) * a.calm;
      const short = a.wind * 0.62 + a.crouch * 0.66 + a.rise * 0.6 + a.draw * 0.5 + a.guard * 0.5 + a.hit * 0.25;
      const long = a.strike * 1.55 + a.slam * 1.2 + a.loose * 0.6 + a.fly * 0.75;
      chest.position.x += a.shake + a.sway * 0.05;
      chest.position.y += Math.abs(a.sway) * 0.05 + a.breath * 0.012 - a.stretching * 0.2 + a.wind * 0.26 + a.crouch * 0.05 + a.strike * 0.06;
      chest.position.z += -short * 0.95 + long + a.stretching * 0.32;
      chest.rotation.z += a.sway * 0.08;
      chest.rotation.x += a.stretching * 0.35;
      rump.position.x += a.shake - a.sway * 0.07;
      rump.position.y += Math.abs(Math.cos(a.turns * TAU)) * 0.05 * a.go + a.stretching * 0.14 + a.wind * 0.06 + a.crouch * 0.1 + a.fly * 0.1;
      rump.position.z += short * 0.34 - a.fly * 0.25 + a.strike * 0.1 - a.stretching * 0.1;
      rump.rotation.z -= a.sway * 0.14;
      rump.rotation.x += a.stretching * 0.3;
      // It is very good at playing dead.
      const dead = ease(clamp(a.death * 1.8 - 0.1));
      for (const j of [chest, rump]) {
        j.rotation.z += dead * Math.PI * 0.96;
        j.position.y += Math.sin(dead * Math.PI) * 0.35 - dead * 0.12;
      }
      chest.position.x += dead * 0.12;
    },
    pose(head, { rest: [-0.12], wind: [-0.35], strike: [0.12], crouch: [0.25], fly: [-0.1], hit: [-0.4, 0.3], guard: [0.3], death: [-0.5, 0.3] }), glance(head, { wide: 0.4, jerky: true, speed: 0.8 }), inStep(head, [0.08, 0, 0], { twice: true }),
    pose(jaw, { rest: [0.2], wind: [0.5], strike: [0.05], fly: [0.5], hit: [0.3], death: [0.5] }), swing(jaw, [0.1, 0, 0], 6),
    pose(tongue, { wind: [0.4], strike: [-0.8], fly: [-1.2], death: [-1.6] }), swing(tongue, [0.16, 0, 0.06], 6), inStep(tongue, [-0.3, 0, 0], { twice: true }),
    ears.map(({ s, j }) => pose(j, { rest: [0, 0, s * 0.12], wind: [-0.3, 0, s * 0.7], strike: [-0.7, 0, s * 0.4], crouch: [0.2, 0, -s * 0.1], fly: [-1.0, 0, s * 0.6], hit: [0, 0, s * 0.8], death: [0, 0, s * 0.9] })), ears.map(({ s, j }) => inStep(j, [0.15, 0, s * 0.25], { twice: true })),
    trail(tail, { sway: [0, 0, 0.28], speed: 9, lag: 0.5 }), pose(tail[0], { death: [-1.3] }),
    eyes(rig, head, [0.14, 0.14, 0.24], { look: 'round', r: 0.1, color: '#e8902a', socket: '#3a2030', turn: 0.25, tilt: -0.55 }),
  ];
}, { size: 0.94, light: 1.25, rough: 0.7, height: 1.6 });

/** The night sky is blue enamel with white specks in it. This is what it was ladled out with. */
export const littleDipper = creature((rig) => {
  const [BLUE, RIM, LIGHT] = ['#2450c8', '#ffffff', '#ffeaa0'];
  const base = rig.joint();
  const bowl = rig.joint(base, 0, 0, 0.12);
  const profile = [[0.03, 0.34], [0.1, 0.46], [0.3, 0.58], [0.6, 0.64], [0.78, 0.66]];
  const wide = (y) => { const i = Math.max(1, profile.findIndex(([h]) => h >= y)); const [[y0, r0], [y1, r1]] = [profile[i - 1], profile[i]]; return lerp(r0, r1, (y - y0) / (y1 - y0)); };
  const on = (t, y, out = 0) => [Math.sin(t) * (wide(y) + out), y, Math.cos(t) * (wide(y) + out)];
  rig.put(bowl, [
    part(turned(profile, 13), grade(shade(BLUE, 0.7), BLUE, 0, 0.6), { ao: 0 }), part(torus(0.66, 0.075, 13), RIM, { p: [0, 0.79, 0], r: [Math.PI / 2, 0, 0], ao: 0 }), part(cyl(0.6, 0.6, 0.02, 13), '#1b2f86', { p: [0, 0.79, 0], ao: 0 }),
    ...Array.from({ length: 11 }, (_, i) => part(octa(0.036 + (i % 3) * 0.012), '#ffffff', { p: on(0.9 + i * 0.44 + (i % 2) * 0.12, 0.2 + ((i * 0.37) % 1) * 0.48, 0.005), ao: 0 })),
    // Its lip, to pour with.
    part(hull([[0, 0, 0.2, 0.05], [0.16, 0.05, 0.13, 0.04], [0.24, 0.08, 0.05, 0.025]], 7), RIM, { p: [0, 0.79, 0.62], ao: 0 }),
  ]);
  const light = rig.joint(bowl, 0, 0.8, 0);
  rig.shine(light, [lit(cyl(0.55, 0.55, 0.03, 13), '#d9a845', {}), lit(cyl(0.4, 0.4, 0.05, 9), '#f0c25a', { p: [0.03, 0, -0.04] })]);
  rig.put(light, [[-0.2, 0.18], [0.24, 0.05], [0, -0.26], [0.12, 0.3]].map(([x, z], i) => part(plate(starry(4, 0.1 + (i % 2) * 0.03, 0.35), 0.03), '#ffffff', { p: [x, 0.05, z], r: flat, ao: 0 })));
  // The handle: up at the back, a bend, and a hook to hang it by.
  const stops = [0.68, 1.1, 1.6, 2.1];
  const curve = [[0, 0.68, -0.6], [0, 0.86, -0.98], [0, 1.16, -1.2], [0, 1.66, -1.36], [0, 2.14, -1.5], [0, 2.46, -1.44], [0, 2.5, -1.16], [0, 2.3, -1.0]];
  const spine = [[0, 0.68, -0.6], [0, 1.1, -1.18], [0, 1.6, -1.34], [0, 2.1, -1.48]].reduce((all, p, i, list) => [...all, rig.joint(all[i - 1] ?? bowl, ...p.map((n, k) => n - (list[i - 1]?.[k] ?? 0)))], []);
  const weigh = along(1, spine, stops);
  const bent = (x, y, z) => (z > -1.25 && y > 1.9 ? [[spine[3], 1]] : weigh(x, y, z));
  const hang = (parts) => rig.soft(bowl, parts, bent);
  hang([
    part(tube(curve, (t) => 0.17 - t * 0.065, { sides: 7, steps: 20, squash: 0.75 }), (x, y) => plain(y < 0.85 ? shade(BLUE, 0.8) : BLUE), { ao: 0 }), part(ico(0.13, 0), RIM, { p: curve[7], ao: 0 }),
    ...[[0.1, 0.95, -0.96], [-0.1, 1.3, -1.16], [0.1, 1.62, -1.24], [-0.09, 2.0, -1.36], [0.08, 2.46, -1.3]].map((p, i) => part(octa(0.04 + (i % 2) * 0.012), '#ffffff', { p, ao: 0 })),
  ]);
  // Seven stars and the line between them, painted on by somebody who knew.
  const stars = [[0, 2.52, -1.34], [0, 1.86, -1.28], [0, 1.22, -1.07]];
  hang([...stars.map((p, i) => part(star(0.23, 0.1, 5, 0.45), GOLD, { p, r: [i ? -0.35 : -0.9, 0, 0], ao: 0 })), part(tube([stars[0], [0, 2.2, -1.38], stars[1]], 0.032, { sides: 4, steps: 4 }), RIM, { ao: 0 }), part(tube([stars[1], [0, 1.54, -1.2], stars[2]], 0.032, { sides: 4, steps: 3 }), RIM, { ao: 0 })]);
  rig.put(bowl, [-2.45, -1.0, 1.0, 2.45].map((t) => part(star(0.16, 0.09, 5, 0.45), GOLD, { p: on(t, 0.62, 0.05), r: [-0.1, t, 0], ao: 0 })));
  const puddle = remains(rig, [
    part(slab(Array.from({ length: 15 }, (_, i) => { const r = 0.82 + Math.sin(i * 2.3) * 0.16 + Math.sin(i * 1.1) * 0.1; return [Math.sin((i / 15) * TAU) * r, Math.cos((i / 15) * TAU) * r * 0.8]; }), 0.06, 0.02), '#ffdf7e', { p: [0, 0.035, 0], r: flat, ao: 0 }),
    ...[[-0.35, 0.2], [0.3, 0.28], [0.05, -0.25], [0.5, -0.12], [-0.45, -0.22], [-0.05, 0.42]].map(([x, z], i) => part(plate(starry(4, 0.12 + (i % 2) * 0.05, 0.35), 0.04), '#ffffff', { p: [x, 0.08, z], r: flat, ao: 0 })),
  ], { at: [0, 1.15], from: 0.38, till: 0.85 });
  return [
    hop(rig, { base, far: 0.95, high: 0.42, squash: 0.1, pound: 0.6, lean: 0.2, rear: 0.36, w: 0.8, d: 0.8, fall: 'front' }),
    // It fills up, tips over backwards, and lets you have it.
    pose(bowl, { rest: [-0.2, 0, 0, 0, 0.06], draw: [-0.42, 0, 0, 0, 0.3, -0.1], loose: [0.95, 0, 0, 0, 0.25, 0.1], rise: [-0.2], slam: [0.1], hit: [0, 0.2], strike: [0.4] }), swing(bowl, [0, 0.07, 0.03], 1.2),
    trail(spine, { sway: [0.05, 0, 0.09], speed: 2.1, lag: 0.7, whip: [0.12, 0, 0], drag: -0.05, limp: [-0.1, 0, 0] }), inStep(spine[1], [0.14, 0, 0], { twice: true, lag: 0.6 }),
    stretch(light, { tense: [0.05, 0], burst: [-0.25, 0], death: [-0.9, 0] }), pose(light, { rest: [0.14, 0, 0, 0, 0.02], tense: [0.2, 0, 0, 0, 0.1], burst: [-0.2] }), swing(light, [0.03, 0, 0.04, 0, 0.008, 0], 2.6),
    eyes(rig, bowl, [0.25, 0.47, 0.575], { look: 'wide', r: 0.14, color: LIGHT, socket: '#0d1a52', turn: 0.38, tilt: -0.12 }),
    puddle,
    spray(rig, Array.from({ length: 9 }, (_, i) => lit(plate(starry(4, 0.13 + (i % 3) * 0.04, 0.35), 0.05), i % 2 ? '#fff3c4' : '#ffd45e', { p: [Math.sin(i * 0.7) * 0.9, (i % 3) * 0.22, Math.cos(i * 0.7) * 0.9], r: [i, i * 2, 0] })), { at: [0, 0.6, 0.3], to: [0, 0.25, 0.5], light: true, heavy: true }),
  ];
}, { size: 0.84, light: 1.25, rough: 0.35, metal: 0.05, height: 2.1, throws: { tint: '#ffe9a0', spark: '#ffffff', size: 1.1, trail: 1, mouth: [0.9, 0.7], lands: 'splash' } });
