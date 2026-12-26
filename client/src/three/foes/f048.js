import { serpent } from '../monsters/beasts.js';
import { ease } from '../kit.js';
import { keep } from './keep.js';
import {
  FLAT, SIDES, TAU, along, box, creature, cyl, disc, eyes, grade, ico, inStep, lerp, march, octa, part, plate, pose, shade, slab, spray, swing, taper, tube, turned,
} from './kit.js';

export const stairWyrm = keep(serpent, { size: 1.5, colors: ['#7a6ac8', '#352a66', '#e8dcff', '#c8a8ff'], adorn: ['wings'] });

const clamp = (k) => Math.min(1, Math.max(0, k));
const GONE = 0.001;
/** A colour that runs through a list of colours as y goes from 0 to 1. */
const run = (list) => {
  const steps = list.slice(1).map((c, i) => grade(list[i], c, i / (list.length - 1), (i + 1) / (list.length - 1)));
  return (y) => steps[Math.min(steps.length - 1, Math.max(0, Math.floor(y * steps.length)))](0, y);
};

const PLAIN = '#3b2a55';

/** Knows one trick, and only downstairs. On a stair that comes down to meet you it need never stop. */
export const restlessSpring = creature((rig) => {
  const [N, R, TURNS, LONG] = [12, 0.46, 9, 2.4];
  const base = rig.joint();
  const rings = Array.from({ length: N }, (_, i) => rig.joint(base, 0, (i / (N - 1)) * LONG, 0));
  for (const j of rings) j.rotation.order = 'YXZ';
  const rainbow = run(['#ff4d4d', '#ff9a3c', '#ffe04a', '#5fdc6a', '#35c4e8', '#6a86ff', '#e06af0']);
  const wire = Array.from({ length: TURNS * 5 + 1 }, (_, i) => {
    const k = i / (TURNS * 5);
    return [Math.sin(k * TURNS * TAU) * R, k * LONG, Math.cos(k * TURNS * TAU) * R];
  });
  rig.soft(base, [part(tube(wire, 0.062, { sides: 5, steps: TURNS * 12 }), (x, y) => rainbow(y / LONG), { ao: 0, vary: 0.06 })], along(1, rings, rings.map((_, i) => (i / (N - 1)) * LONG)));
  // Either end can be the head: whichever is not standing on the ground just now.
  const faces = [0, N - 1].map((i) => {
    const j = rig.joint(rings[i]);
    rig.put(j, [part(cyl(R * 0.98, R * 0.98, 0.07, 12), i ? '#e06af0' : '#ff4d4d', { r: FLAT, ao: 0 }), part(plate(disc(R * 0.8, 12), 0.03), PLAIN, { p: [0, 0, 0.04], ao: 0 })]);
    return { j, look: eyes(rig, j, [0.15, 0.06, 0.07], { look: 'angry', r: 0.115, color: '#fff6c8', socket: '#1f1433', turn: 0, tilt: 0 }), way: i ? -1 : 1 };
  });
  const D = 1.45;
  // The end of every one of these: pulled out, crossed over itself, and nobody will ever get it straight.
  const snarl = [];
  for (let i = 0, [x, z, way] = [0, 0, 0.6]; i < N; i++) {
    snarl.push([x, z, way]);
    way += 0.78 * Math.cos(i * 0.36 - 0.3);
    x += Math.sin(way) * 0.5;
    z += Math.cos(way) * 0.5;
  }
  const middle = [0, 1].map((c) => snarl.reduce((sum, p) => sum + p[c], 0) / N);
  const bez = (p, k) => {
    const m = 1 - k;
    return [0, 1].map((c) => m * m * m * p[0][c] + 3 * m * m * k * p[1][c] + 3 * m * k * k * p[2][c] + k * k * k * p[3][c]);
  };
  return [
    (a) => {
      // End over end: one end stands, the other goes over it in an arc and comes down in front.
      a.turns = a.stride / D;
      const flip = Math.floor(a.turns);
      const t = a.turns - flip;
      const swap = flip % 2 !== 0;
      const walk = a.go;
      const [heavy, live] = [Math.max(a.rise, a.slam), a.live];
      // [how far the free end looks over, its place ahead, its height]
      const stand = [1.0 + Math.sin(a.time * 2.1) * 0.14 * a.calm, 0.75 + Math.sin(a.time * 1.3) * 0.1 * a.calm, 1.72 + a.breath * 0.07];
      const over = lerp(-Math.PI, Math.PI, ease(t));
      const arc = [over, D * Math.sin(over / 2), 2.0 * Math.cos(over / 2) + 0.07];
      const mix = (from, to, k) => from.map((n, i) => lerp(n, to[i], k));
      let end = mix(stand, arc, walk);
      end = mix(end, [0.25, 0.1, 0.62], Math.max(a.crouch, a.wind, a.guard * 0.85, a.draw * 0.7));
      end = mix(end, [2.5, 2.1, 0.7], a.fly);
      end = mix(end, [0.5, 0.15, 2.75], a.rise);
      end = mix(end, [1.75, 2.2, 0.5], Math.max(a.slam, a.strike));
      end = mix(end, [-0.3, -0.35, 1.3], a.hit);
      const root = lerp(-0.5, D * (0.5 - t), walk) - a.crouch * 0.1 + a.hit * 0.2 - a.slam * 0.2;
      const [psi, ahead, high] = end;
      const h = lerp(1.35, high / 3, Math.cos(psi / 2) ** 2);
      const curve = [[root, 0.08], [root, 0.08 + h], [root + ahead - Math.sin(psi) * h, high - Math.cos(psi) * h], [root + ahead, high]];
      const k = ease(clamp(a.death * 1.8 - 0.15));
      rings.forEach((j, i) => {
        const s = swap ? 1 - i / (N - 1) : i / (N - 1);
        const [z, y] = bez(curve, s);
        const [z1, y1] = bez(curve, Math.min(1, s + 0.02));
        const [z0, y0] = bez(curve, Math.max(0, s - 0.02));
        const turn = Math.atan2(z1 - z0, y1 - y0) + (swap ? Math.PI : 0);
        const [sx, sz, way] = snarl[i];
        j.position.set(Math.sin(a.time * 3 + s * 4) * 0.05 * s * live * a.calm + a.shake * s + (sx - middle[0]) * k, lerp(y, 0.48 + (i > 7 ? 0.22 : 0), k) + Math.sin(k * Math.PI) * 0.35, lerp(z, sz - middle[1], k));
        j.rotation.x = lerp(turn, Math.PI / 2, k);
        j.rotation.y = way * k;
      });
      base.rotation.y += (heavy ? -a.rise * 1.2 + a.slam * TAU : 0);
      for (const { j, look } of faces) look(a);
    },
    faces.map(({ j, way }) => pose(j, { rest: [way * Math.PI / 2] })),
  ];
}, { size: 0.95, light: 1.4, rough: 0.35, height: 1.9 });

const [CASE, EDGE, BRASS, IVORY] = ['#c4552f', '#7c2c26', '#f4c04e', '#fff4dc'];

/** Four men were carrying it up when the stair turned round. It has been on its way down ever since, and it is still in tune. */
export const droppedPiano = creature((rig) => {
  const base = rig.joint();
  const body = rig.joint(base, 0, 0.72, 0);
  const shape = [[-0.98, 0.56], [0.98, 0.56], [0.98, -0.1], [0.86, -0.36], [0.5, -0.56], [0.3, -0.84], [0.14, -1.12], [-0.24, -1.32], [-0.7, -1.3], [-0.98, -1.02]];
  const smaller = (k, dx = 0) => shape.map(([x, y]) => [x * k + dx, (y + 0.35) * k - 0.35]);
  const flat = (y, o) => ({ p: [0, y, 0], r: FLAT, ao: 0, ...o });
  rig.put(body, [
    part(slab(shape, 0.4, 0.04), grade(EDGE, CASE, 0, 0.36), flat(0.2)),
    // Inside: the gold frame, the red felt, the strings.
    part(plate(smaller(0.9, -0.01), 0.03), '#8a2438', flat(0.405)), part(plate(smaller(0.84, -0.01).map(([x, y]) => [x, y - 0.06]), 0.03), BRASS, flat(0.42)),
    ...Array.from({ length: 9 }, (_, i) => {
      const x = -0.76 + i * 0.185;
      const back = [-1.12, -1.18, -1.14, -1.0, -0.8, -0.58, -0.46, -0.36, -0.2][i];
      return part(box(0.045, 0.03, 0.2 - back), '#fff8e6', { p: [x, 0.45, (0.2 + back) / 2], ao: 0 });
    }),
    part(box(1.66, 0.07, 0.1), '#c8283c', { p: [0, 0.47, 0.08], ao: 0 }), part(tube([[-0.8, 0.46, -0.3], [-0.2, 0.46, -0.44], [0.7, 0.46, -0.16]], 0.045, { sides: 5, steps: 5 }), '#c98a2c', { ao: 0 }),
    // Cheeks on both sides of the keys, and the bed under them.
    part(box(1.96, 0.16, 0.6), EDGE, { p: [0, 0.08, 0.78], ao: 0 }), ...SIDES.map((s) => part(taper(0.16, 0.16, 0.36, 0.44, 0.6), CASE, { p: [s * 0.9, 0.2, 0.78], ao: 0 })),
  ]);
  // Ten white teeth and some black ones, each on its own.
  const keys = Array.from({ length: 9 }, (_, i) => {
    const j = rig.joint(body, (i - 4) * 0.178, 0.2, 0.56);
    rig.put(j, [part(box(0.155, 0.12, 0.62), IVORY, { p: [0, 0, 0.31], ao: 0 }), ...([0, 1, 3, 4, 5, 7].includes(i) ? [part(box(0.1, 0.11, 0.34), '#2a1a2c', { p: [0.089, 0.1, 0.17], ao: 0 })] : [])]);
    return j;
  });
  // The music desk looks at you.
  const desk = rig.joint(body, 0, 0.42, 0.3);
  rig.put(desk, [part(slab([[-0.66, 0], [0.66, 0], [0.72, 0.26], [0.44, 0.52], [0, 0.42], [-0.44, 0.52], [-0.72, 0.26]], 0.09, 0.03), grade(shade(CASE, 0.9), shade(CASE, 1.15), 0, 0.5), { ao: 0 }), ...SIDES.map((s) => part(ico(0.075, 0), BRASS, { p: [s * 0.62, 0.36, 0.05], ao: 0 }))]);
  const lid = rig.joint(body, -0.98, 0.43, 0);
  rig.put(lid, [
    part(slab(shape.map(([x, y]) => [(x + 0.98) * 1.03, y * 1.03 - 0.02]), 0.1, 0.03), CASE, flat(0.05)), part(plate(smaller(0.9).map(([x, y]) => [x + 0.98, y]), 0.03), '#ffb27a', flat(-0.01)),
    ...[-0.75, 0.2].map((z) => part(cyl(0.05, 0.05, 0.24, 6), BRASS, { p: [0.02, 0.04, z], r: FLAT, ao: 0 })),
  ]);
  rig.span(body, [0.84, 0.42, -0.12], lid, [1.5, 0, -0.12], 0.045, 0.045, BRASS, { seg: 5 });
  const legs = [[-0.8, 0.62], [0.8, 0.62], [-0.42, -0.98]].map(([x, z], i) => {
    const j = rig.joint(body, x, 0.04, z);
    rig.put(j, [part(turned([[-0.6, 0.09], [-0.5, 0.075], [-0.32, 0.12], [-0.18, 0.19], [0, 0.17]], 7), grade(EDGE, CASE, -0.6, 0), { ao: 0 }), part(ico(0.12, 0), BRASS, { p: [0, -0.64, 0], ao: 0 })]);
    return { j, i, out: [x, z] };
  });
  const loose = rig.joint(base, 0, 0, 0);
  rig.hidden.add(loose.userData.bone);
  rig.put(loose, [[-0.5, -0.2, 0.9, 0.3], [0.0, 0.1, 1.2, -0.4], [0.35, -0.3, 0.8, 0.9], [-0.2, -0.7, 1.0, -1.2]].map(([x, z, high, lean]) => part(tube(Array.from({ length: 22 }, (_, i) => [x + Math.sin(i * 1.05) * (0.09 + i * 0.006) + Math.sin(lean) * i * 0.022, 0.25 + (i / 21) * high, z + Math.cos(i * 1.05) * (0.09 + i * 0.006) + Math.cos(lean) * i * 0.012]), 0.028, { sides: 4, steps: 26 }), '#fff2cc', { ao: 0 })));
  const note = (x, y, z, k, c) => [part(ico(0.13 * k, 0), c, { p: [x, y, z], s: [1.25, 0.85, 1], ao: 0 }), part(box(0.05 * k, 0.5 * k, 0.05 * k), c, { p: [x + 0.13 * k, y + 0.24 * k, z], ao: 0 }), part(box(0.2 * k, 0.09 * k, 0.05 * k), c, { p: [x + 0.22 * k, y + 0.45 * k, z], r: [0, 0, -0.5], ao: 0 })];
  return [
    march(rig, { base, w: 1.5, d: 1.5, step: 0.5, rock: 0.1, turn: 0.14, bow: 0.16, jump: 0.3, fall: 'none' }),
    pose(base, { rise: [-0.18, 0, 0, 0, 0.12], slam: [0, 0, 0, 0, 0, 0.1], draw: [-0.2, 0, 0.06, 0, 0.17], loose: [0.05, 0, 0, 0, 0.05, 0.15] }),
    // Open for the blow, shut with it: that is the sound.
    pose(lid, { rest: [0, 0, 1.02], rise: [0, 0, 0.6], slam: [0, 0, -1.0], draw: [0, 0, 0.85], loose: [0, 0, -0.95], guard: [0, 0, -0.6], hit: [0, 0, -0.3], wind: [0, 0, 0.4], strike: [0, 0, -0.9] }), swing(lid, [0, 0, 0.03], 1.3), inStep(lid, [0, 0, 0.1], { twice: true }),
    pose(desk, { rest: [-0.5], tense: [-0.25, 0, 0, 0, 0.06], burst: [-1.02, 0, 0, 0, -0.07], hit: [-0.4] }),
    (a) => {
      const k = ease(clamp(a.death * 1.9 - 0.2));
      keys.forEach((j, i) => {
        // It plays to itself, up and down; louder before a blow.
        const w = Math.max(0, Math.sin(a.time * (2.2 + a.tense * 7) - i * 0.75));
        j.rotation.x += w * w * (0.1 + a.tense * 0.22) * a.live;
        j.position.y += a.burst * (i % 2 ? 0.2 : 0.08);
        j.rotation.x -= a.burst * (i % 2 ? 0.3 : 0.1);
        // And then the teeth fly out.
        j.position.x += k * (i - 4) * 0.13;
        j.position.z += k * (0.35 + (i % 3) * 0.22);
        j.position.y += Math.sin(k * Math.PI) * (0.5 + (i % 2) * 0.35) - k * 0.1;
        j.rotation.y += k * Math.sin(i * 2.6) * 1.3;
        j.rotation.x += k * 0.1;
      });
      for (const { j, i, out: [x, z] } of legs) {
        const step = Math.sin((a.turns ?? 0) * TAU + i * 2.1) * a.go;
        j.rotation.x -= step * 0.28;
        // Its legs go in three directions.
        j.rotation.z += k * x * 1.75;
        j.rotation.x -= k * z * 1.4;
        j.position.y += k * 0.02;
      }
      body.position.y -= k * 0.56;
      body.rotation.z += k * 0.07 - Math.sin(k * Math.PI) * 0.08;
      body.rotation.x += Math.sin(k * Math.PI) * 0.08;
      // The lid claps once, and the strings come out.
      const lift = Math.sin(clamp(a.death * 1.5) * Math.PI) * 0.75;
      lid.rotation.z += lift + k * 0.35;
      const out = ease(clamp(a.death * 2.6 - 0.9));
      loose.scale.set(Math.max(GONE, out), Math.max(GONE, out * (1 + Math.sin(a.death * 26) * 0.14 * a.live)), Math.max(GONE, out));
    },
    eyes(rig, desk, [0.24, 0.24, 0.06], { look: 'angry', r: 0.13, color: '#ffe48a', socket: '#3a1620', turn: 0, tilt: 0 }),
    spray(rig, [note(-0.9, 0.2, 0.2, 1.2, IVORY), note(0.8, 0.1, 0.4, 1.3, BRASS), note(-0.3, 0.5, 0.7, 1.1, BRASS), note(0.35, 0.7, -0.1, 1.2, IVORY), note(0.1, 0.0, 1.0, 1.4, IVORY)].flat(), { at: [0, 1.3, 0.5], to: [0, 0.5, 0.8], heavy: true }),
  ];
}, { size: 0.92, light: 1.35, rough: 0.35, metal: 0.05, height: 2.1, throws: { tint: '#ffe08a', spark: '#fff6dc', size: 1, trail: 1, mouth: [1.4, 0.9] } });
