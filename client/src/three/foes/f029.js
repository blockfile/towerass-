import { footfall } from '../monsters/rig.js';
import { ease } from '../kit.js';
import {
  SIDES, TAU, above, along, box, creature, cyl, disc, eyes, glance, grade, hull, ico, inStep, lit, loft, part, plate, pose, remains, rough, shade, slab, swing, taper, torus, tube, turned,
} from './kit.js';

const AMBER = '#ef9430';
const BROWN = '#5c2838';
const STONE = '#f0e4cd';
const RISER = '#a3907f';
const TOOTH = '#fffbee';
const CARPET = '#c02e48';
const BRASS = '#f0b84e';

/**
 * A thousand steps, and nine of them are Longteeth. It lies where the stair broke, holds the gap, and waits for somebody
 * to count. The last step is its neck.
 */
export const longTeeth = creature((rig) => {
  // [height, depth, half width of the body] from the neck down to the tail.
  const spine = [[2.0, 1.02, 0.44], [1.72, 0.58, 0.5], [1.4, 0.16, 0.52], [1.08, -0.26, 0.5], [0.8, -0.68, 0.46], [0.56, -1.1, 0.4], [0.38, -1.52, 0.33], [0.26, -1.94, 0.25], [0.16, -2.4, 0.14]];
  const n = spine.length - 1;
  const base = rig.joint();
  const joints = spine.map(([y, z]) => rig.joint(base, 0, y, z));
  const bands = (x, y, z) => (Math.round((z + 3) / 0.21) % 2 ? grade('#8e3b34', AMBER, 0, 0.9) : grade('#3d1a30', BROWN, 0, 1.2))(x, y, z);
  // Eight rings to a joint of body, so that the bands have clean edges.
  const rings = Array.from({ length: 23 }, (_, i) => {
    const z = 1.2 - i * 0.21 * 0.82;
    const below = spine.findIndex(([, d]) => d < z);
    const k = below < 0 ? n - 1 : Math.max(0, below - 1);
    const [a, b] = [spine[k], spine[k + 1]];
    const t = Math.min(1.1, Math.max(-0.4, (a[1] - z) / (a[1] - b[1])));
    const [y, w] = [a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t];
    return [z, y, w * (z > 1.1 ? 0.9 : 1), w * 1.08];
  });
  rig.soft(base, [part(hull([...rings, [-2.62, 0.16, 0.06, 0.09]], 8), bands, { ao: 0.1 }), part(slab([[-1.7, 0.1], [-2.0, 0.42], [-2.5, 0.4], [-2.85, 0.16], [-2.6, 0.02]], 0.07, 0.02), '#ffc25a', { p: [0, 0.06, 0], r: [0, -Math.PI / 2, 0], ao: 0 })], along(2, joints, spine.map(([, z]) => z)));

  // A step to every joint, level however steep it gets, with what is left of the stair carpet. One of them is missing.
  const steps = spine.slice(0, 8).map(([, , w], i) => {
    if (i === 5) return null;
    const j = rig.joint(joints[i], 0, w * 0.8, -0.06);
    const wide = [0.8, 0.9, 0.92, 0.88, 0.82, 0, 0.62, 0.5][i];
    const c = i % 2 ? STONE : '#cdbda4';
    rig.put(j, [
      part(taper(wide * 1.7, wide * 1.5, 0.36, 0.34, 0.3), grade('#6d5f5c', RISER, -0.25, 0.1), { p: [0, -0.06, 0] }),
      ...SIDES.map((s) => part(slab([[0.17 * s, 0.03], [wide * s, 0.06], [wide * s, -0.1], [0.17 * s, -0.1]], 0.42, 0.025), c, { p: [0, 0.17, 0], ao: 0.05 })),
      part(box(0.36, 0.05, 0.43), CARPET, { p: [0, 0.2, 0], ao: 0 }), part(box(0.36, 0.34, 0.05), shade(CARPET, 0.75), { p: [0, 0.02, -0.2], ao: 0 }), part(cyl(0.032, 0.032, 0.52, 5), BRASS, { p: [0, 0.215, -0.17], r: [0, 0, Math.PI / 2], ao: 0 }),
      ...(i % 3 === 1 ? [part(rough(ico(0.12, 0), 0.02, i), '#7fa883', { p: [wide * 0.78, 0.22, 0.06], s: [1.4, 0.4, 1.1], ao: 0 })] : []),
    ]);
    return { j, i, wide };
  }).filter(Boolean);

  const head = rig.joint(joints[0], 0, 0.2, 0.36);
  const jaw = rig.joint(head, 0, -0.16, 0.02);
  const hide = grade('#8e3b34', AMBER, -0.3, 0.25);
  rig.put(head, [
    part(hull([[-0.5, 0.06, 0.42, 0.42], [-0.12, 0.12, 0.54, 0.42], [0.3, 0.06, 0.5, 0.3], [0.8, -0.02, 0.34, 0.2], [1.18, -0.05, 0.2, 0.14], [1.3, -0.06, 0.08, 0.07]], 9, 0.45), hide),
    ...[[0.0, 0.52, 0.2], [0.24, 0.43, 0.14], [-0.26, 0.44, 0.15], [0.06, 0.31, 0.14], [-0.05, 0.22, 0.1]].map(([x, y, r], i) => part(rough(ico(r, 0), 0.01, i), BROWN, { p: [x, y - (i > 2 ? 0.02 : 0.03), [-0.1, 0.12, 0.1, 0.44, 0.82][i]], s: [1, 0.25, 1.2], ao: 0 })),
    ...SIDES.map((s) => part(tube([[s * 0.13, 0.08, 1.12], [s * 0.17, 0.2, 1.2], [s * 0.2, 0.26, 1.3]], 0.05, { sides: 5, steps: 3 }), '#ffd06a', { ao: 0 })),
    part(hull([[-0.2, -0.05, 0.4, 0.05], [0.5, -0.09, 0.36, 0.05], [1.1, -0.12, 0.14, 0.03]], 6), '#d8506a', { ao: 0 }),
  ]);
  rig.put(jaw, [
    part(hull([[-0.4, -0.06, 0.36, 0.24], [0.1, -0.06, 0.48, 0.2], [0.7, -0.02, 0.36, 0.14], [1.14, 0.02, 0.18, 0.1], [1.24, 0.04, 0.07, 0.05]], 9, 1), grade('#7a2f38', '#ffcf7a', -0.25, 0.1)),
    part(hull([[-0.1, 0.08, 0.38, 0.06], [0.6, 0.1, 0.3, 0.05], [1.06, 0.1, 0.13, 0.03]], 6), '#a82e52', { ao: 0 }),
  ]);
  // They cross over its lips and there is not one it could close its mouth on.
  const fang = (x, z, long, up, out) => part(tube([[x, 0, z], [x + out * 0.14, up * long * 0.55, z + 0.05], [x + out * 0.1, up * long, z + 0.14]], (t) => 0.062 * (1 - t * 0.86), { sides: 5, steps: 4 }), TOOTH, { ao: 0 });
  rig.put(head, SIDES.flatMap((s) => [[0.44, 0.36, 0.42], [0.39, 0.62, 0.62], [0.3, 0.88, 0.5], [0.17, 1.12, 0.72]].map(([x, z, long]) => fang(s * x, z, long, -1, s))));
  rig.put(jaw, SIDES.flatMap((s) => [[0.42, 0.44, 0.4], [0.35, 0.72, 0.58], [0.22, 0.98, 0.46], [0.1, 1.16, 0.66]].map(([x, z, long]) => fang(s * x, z, long, 1, s))));
  const throat = rig.joint(head, 0, -0.16, 0.12);
  rig.shine(throat, [lit(ico(0.17, 1), '#ffd46a', { s: [1.3, 0.8, 1] })]);

  return [
    // It winds as an eel does, and every step goes with the piece of it that lies underneath.
    (a) => {
      const wave = TAU / 2.6;
      a.sway = Math.sin(a.stride * wave) * a.go;
      const gone = ease(Math.min(1, a.death * 1.35));
      joints.forEach((j, i) => {
        const [y, z, w] = spine[i];
        const front = (1 - i / n) ** 1.3;
        const at = (z + a.stride) * wave + Math.sin(a.time * 0.7) * 0.4 * a.live;
        const wide = (0.1 + 0.26 * a.go) * (0.35 + 0.65 * Math.min(1, (i / n) * 1.8)) * (1 - a.fly * 0.7);
        const up = a.wind * 0.35 + a.rise * 0.7 + a.draw * 0.75;
        const flat = Math.max(a.crouch * 0.72, a.fly * 0.4, a.guard * 0.35, (a.strike + a.loose) * 0.42, gone);
        j.position.x += Math.sin(at) * wide + a.shake * front + (a.wind * 0.75 - a.strike * 0.85) * front + Math.sin(i * 1.3) * 0.3 * gone;
        j.position.y = Math.max(w + 0.02, y * (1 - flat) + up * front + a.breath * 0.03 * front - a.slam * front * 0.6);
        j.position.z += ((a.strike + a.slam) * 0.5 + a.fly * 0.75 + a.loose * 0.35 - (a.wind + a.rise) * 0.3 - a.draw * 0.25 - a.crouch * 0.55 - a.hit * 0.3) * front;
        j.rotation.y += Math.atan(Math.cos(at) * wide * wave) * (1 - front * 0.6) + (a.wind * 0.45 - a.strike * 0.6) * front;
        j.rotation.x += -a.hit * 0.25 * front + a.slam * 0.2 * front;
        j.rotation.z += gone * Math.sin(i * 2.1 + 0.5) * 0.35;
      });
    },
    // A stair that is about to do something settles, one step after the other. In the end none of them holds.
    steps.map(({ j, i, wide }) => (a) => {
      const run = Math.max(0, Math.sin(a.time * 2.4 - i * 0.7)) ** 6 * 0.09 * a.calm;
      j.position.y += run + a.tense * 0.05 + Math.max(0, Math.sin(a.stride * 3.4 - i * 0.9)) * 0.06 * a.go;
      const k = Math.min(1, a.death * (1.5 + (i % 3) * 0.2)) ** 2;
      const s = i % 2 ? 1 : -1;
      const own = joints[i].rotation.z;
      const lean = own - s * (0.5 + (i % 3) * 0.16);
      j.position.x += s * k * (0.62 + (i % 3) * 0.12);
      j.rotation.z -= s * k * (0.5 + (i % 3) * 0.16);
      j.rotation.y += s * k * 0.4;
      // Where its lowest corner touches the floor.
      const lies = (0.24 + wide * 0.86 * Math.abs(Math.sin(lean)) - joints[i].position.y - j.position.x * Math.sin(own)) / Math.cos(own);
      j.position.y += (lies - j.position.y) * k + Math.sin(k * Math.PI) * 0.35;
    }),
    pose(head, { rest: [0.12], wind: [-0.35, 0.5, -0.2], strike: [0.2, -0.7, 0.25], rise: [-0.7], slam: [0.4], crouch: [0.05], fly: [-0.1], draw: [-0.62], loose: [0.22], hit: [-0.4, 0.2, 0.2], guard: [0.35], death: [0.05, 0.35, 0.5] }),
    glance(head, { wide: 0.22, speed: 0.4 }), inStep(head, [0.04, 0.1, 0]),
    pose(jaw, { rest: [0.36], wind: [0.3], strike: [-0.32], rise: [0.45], slam: [-0.3], crouch: [-0.2], fly: [0.4], draw: [0.55], loose: [0.4], hit: [0.35], guard: [-0.25], death: [0.35] }), swing(jaw, [0.07], 1.6),
    pose(throat, { rest: [0, 0, 0, 0, 0, 0, -0.45], draw: [0, 0, 0, 0, 0, 0.18, 1.1], loose: [0, 0, 0, 0, 0, 0.5, 0.8], death: [0, 0, 0, 0, 0, 0, -1] }),
    above(joints[0], [0, -0.5, 1.2], 0.12), above(joints[0], [0, -0.5, 0.4], 0.12),
    eyes(rig, head, [0.33, 0.36, 0.28], { look: 'round', r: 0.115, color: '#f4ffd0', socket: '#26122a', turn: 0.55, tilt: -0.75 }),
  ];
}, { size: 0.96, light: 1.3, rough: 0.65, height: 3.2, throws: { tint: '#ffc25a', spark: '#fff4c8', size: 1.15, trail: 2, mouth: [1.7, 1.9] } });

/** Everybody has stepped on the one that is not there. Where it was is on Longteeth; where it goes is under your feet. */
export const missingStep = creature((rig) => {
  const base = rig.joint();
  // Three steps, each hollow and made to slide into the one behind it.
  const flight = [[0.98, 1.4, -0.42], [0.66, 1.26, -0.06], [0.34, 1.12, 0.3]].map(([high, wide, z], i) => {
    const j = rig.joint(base, 0, 0, z);
    const top = high - 0.06;
    rig.put(j, [
      part(taper(wide - 0.06, wide, top, 0.48, 0.52), grade('#6d5f5c', '#b7a792', 0, high), { p: [0, top / 2, 0], ao: 0.1 }),
      ...SIDES.map((s) => part(slab([[0.26 * s, 0.03], [(wide / 2 + 0.05) * s, 0.07], [(wide / 2 + 0.05) * s, -0.09], [0.26 * s, -0.09]], 0.6, 0.025), i % 2 ? '#d8c9af' : STONE, { p: [0, high - 0.03, 0.02], ao: 0.05 })),
      part(box(0.56, 0.06, 0.62), CARPET, { p: [0, high, 0.02], ao: 0 }), part(box(0.56, top, 0.05), i ? CARPET : shade(CARPET, 0.8), { p: [0, top / 2, 0.27], ao: 0.3 }),
      ...SIDES.flatMap((s) => [part(box(0.055, 0.07, 0.63), BRASS, { p: [s * 0.25, high, 0.02], ao: 0 }), part(box(0.055, top, 0.06), BRASS, { p: [s * 0.25, top / 2, 0.27], ao: 0.3 })]),
      ...(i ? [part(cyl(0.035, 0.035, 0.78, 6), BRASS, { p: [0, high + 0.03, -0.2], r: [0, 0, Math.PI / 2], ao: 0 })] : []),
      ...(i ? [part(rough(ico(0.13, 0), 0.02, i), '#7fa883', { p: [(i > 1 ? -1 : 1) * wide * 0.42, high + 0.05, 0.12], s: [1.4, 0.4, 1.1], ao: 0 })] : []),
    ]);
    return { j, i, z };
  });
  const top = flight[0].j;
  rig.put(top, SIDES.map((s) => part(box(0.36, 0.11, 0.12), '#b7a792', { p: [s * 0.49, 1.05, -0.15], r: [0, s * 0.18, s * 0.12], ao: 0 })));
  // A rag of carpet at the end.
  const rag = rig.joint(flight[2].j, 0, 0.06, 0.3);
  rig.put(rag, [part(slab([[-0.28, 0], [0.28, 0], [0.28, 0.34], [0.12, 0.28], [0.02, 0.42], [-0.12, 0.3], [-0.28, 0.4]], 0.045, 0.01), CARPET, { r: [Math.PI / 2, 0, 0], ao: 0 })]);
  const crumbs = Array.from({ length: 11 }, (_, i) => part(rough(ico(0.09 + (i % 3) * 0.05, 0), 0.03, i), i % 2 ? '#b9ab98' : STONE, { p: [Math.sin(i * 2.4) * (0.45 + (i % 4) * 0.2), 0.06, Math.cos(i * 2.4) * (0.45 + (i % 3) * 0.24)], ao: 0 }));
  return [
    (a) => {
      a.turns = a.stride / 0.9;
      a.sway = Math.sin(a.turns * TAU) * a.go;
      const shut = Math.max(a.tense, a.guard, a.hit * 0.5);
      const out = Math.max(a.strike, a.fly * 0.8, a.loose * 0.7);
      // The first goes, the second follows, the third catches up, each with a thump.
      flight.forEach(({ j, i, z }) => {
        const t = a.turns + i * 0.2;
        const [ahead, up] = footfall(t, 0.5, 0.58);
        j.position.z += -(z + 0.42) * shut + out * i * 0.52 + ahead * 0.8 * a.go;
        j.position.y += up * 0.3 * a.go + Math.max(0, Math.sin(a.time * 2.2 + i * 0.9)) ** 8 * 0.1 * a.calm;
        const k = ease(Math.min(1, a.death * 1.4));
        const s = i === 1 ? -1 : 1;
        j.rotation.z += s * k * [1.45, 1.3, 0.12][i];
        j.position.x += s * k * [0.1, 0.35, 0.5][i];
        j.position.z += k * [-0.25, 0.1, 0.3][i];
        j.position.y += k * [0.74, 0.68, 0.1][i] + Math.sin(k * Math.PI) * 0.15;
        j.rotation.y += k * [0.5, -0.4, 0.5][i];
      });
      base.position.x += a.shake;
      base.position.y += a.rise * 0.75 + a.fly * 0.1;
      base.position.z += a.strike * 0.1 - a.wind * 0.25 - a.hit * 0.15;
      const back = (a.wind + a.rise + a.crouch + a.draw) * 0.3 + a.hit * 0.2;
      base.rotation.x -= back;
      base.position.y += Math.sin(back) * 0.68;
    },
    pose(rag, { rest: [0.1], tense: [-1.1, 0, 0, 0, 0.1], slam: [-0.6], strike: [-0.3], death: [0.05] }), swing(rag, [0.09], 2.6),
    // It lies there and looks up at whoever is coming down.
    eyes(rig, top, [0.48, 1.04, 0.06], { look: 'angry', r: 0.15, color: '#ffd45a', socket: '#2a1c2e', turn: 0, tilt: -1.2 }),
    remains(rig, crumbs, { from: 0.2, till: 0.6 }),
  ];
}, { size: 1, light: 1.4, rough: 0.9, height: 1.5 });

const MILK = '#fff2dc';
const BAND = '#e0523c';
const WOOD = '#8f4326';

/** Garden eels stand in rows and hold on to things. Nobody has told them that this was a banister, or that people lean on it. */
export const eelBanister = creature((rig) => {
  const rail = rig.joint(null, 0, 1.38, 0.24);
  const bar = (r) => part(turned([[-1.3, r * 0.7], [-1.24, r], [1.24, r], [1.3, r * 0.7]], 7), grade(shade(WOOD, 0.8), '#d9773a', -0.1, 0.1), { r: [0, 0, Math.PI / 2], ao: 0 });
  rig.put(rail, [
    bar(0.12),
    // It curled at both ends once. One end still does.
    part(tube([[1.24, 0, 0], [1.52, 0.0, 0.02], [1.68, 0.02, 0.2], [1.54, 0.03, 0.36], [1.4, 0.03, 0.24]], (t) => 0.12 - t * 0.03, { sides: 6, steps: 9 }), WOOD, { ao: 0 }), part(ico(0.11, 0), BRASS, { p: [1.5, 0.05, 0.2], ao: 0 }),
    ...[[0.06, 0.05], [-0.06, 0.0], [0.02, -0.06]].map(([y, z], i) => part(taper(0.02, 0.07, 0.24 + i * 0.05, 0.02, 0.07), '#ffd0a0', { p: [-1.36, y, z], r: [0, 0, Math.PI / 2], ao: 0 })),
    ...[-0.6, 0, 0.6].map((x) => part(torus(0.125, 0.03, 8), BRASS, { p: [x, 0, 0], r: [0, Math.PI / 2, 0], ao: 0 })),
  ]);
  const [white, red] = [MILK, BAND].map((c) => grade(shade(c, 0.86), c, 0, 0.8));
  const eels = [-0.96, -0.32, 0.32, 0.96].map((x, i) => {
    const foot = rig.joint(null, x, 0, 0.42 - (i % 2) * 0.14);
    const mid = rig.joint(foot, 0, 0.66, -0.3);
    const head = rig.joint(mid, 0, 0.72, -0.14);
    const bandsOf = (_, y) => (Math.round((y + 0.1) / 0.14) % 4 < 2 ? white : red)(0, y);
    // Rings of one height, so that every band has a clean edge.
    const line = Array.from({ length: 11 }, (_, k) => {
      const t = k / 10;
      return Array.from({ length: 6 }, (_, c) => {
        const r = 0.18 - t * 0.03;
        return [Math.sin((c / 6) * TAU) * r, t * 1.4, Math.cos((c / 6) * TAU) * r - Math.sin(t * Math.PI * 0.5) * 0.46 + Math.sin(t * Math.PI) * 0.04];
      });
    });
    rig.soft(foot, [part(loft(line), bandsOf, { ao: 0.1, vary: 0.05 })], along(1, [foot, mid, head], [0.05, 0.66, 1.38]));
    rig.put(head, [
      part(hull([[-0.24, 0.02, 0.13, 0.14], [-0.04, 0.09, 0.21, 0.21], [0.2, 0.09, 0.18, 0.16], [0.3, 0.08, 0.1, 0.08]], 8), grade(MILK, '#f4694a', 0.05, 0.24), { ao: 0 }),
      // Upper lip over the rail, lower lip under it.
      part(hull([[0.1, 0.16, 0.17, 0.09], [0.42, 0.19, 0.15, 0.07], [0.6, 0.12, 0.09, 0.07]], 7), '#f4694a', { ao: 0 }), part(hull([[0.05, -0.1, 0.14, 0.07], [0.4, -0.14, 0.13, 0.05], [0.54, -0.08, 0.08, 0.05]], 6), MILK, { ao: 0 }),
    ]);
    return { x, i, foot, mid, head };
  });
  const holes = eels.flatMap(({ x, i }) => [part(turned([[0, 0.34], [0.07, 0.24], [0.09, 0.16]], 8), '#d9c7a0', { p: [x, 0, 0.42 - (i % 2) * 0.14], ao: 0 }), part(plate(disc(0.17, 8), 0.02), '#1c1226', { p: [x, 0.095, 0.42 - (i % 2) * 0.14], r: [Math.PI / 2, 0, 0], ao: 0 })]);
  return [
    (a) => {
      a.turns = a.stride / 0.9;
      a.sway = Math.sin(a.turns * TAU) * a.go;
      const lift = a.wind * 0.42 + a.rise * 0.5 + a.draw * 0.5 - (a.strike * 0.52 + a.slam * 0.6 + a.loose * 0.1) - a.guard * 0.4 - a.crouch * 0.35 + a.fly * 0.2;
      const reach = (a.strike + a.slam) * 0.95 + a.fly * 0.5 + a.loose * 0.25 - (a.wind + a.rise + a.draw) * 0.42 - a.crouch * 0.2 - a.hit * 0.3;
      const slope = Math.sin(a.time * 1.3) * 0.05 * a.calm + a.sway * 0.13 + a.hit * 0.12;
      const drop = Math.min(1, Math.max(0, a.death * 1.7 - 0.45)) ** 2;
      for (const { x, i, foot, mid, head } of eels) {
        const [ahead, up] = footfall(a.turns + i * 0.25, 0.5, 0.6);
        foot.position.z += ahead * a.go;
        foot.position.y += up * 0.16 * a.go;
        // They let go one after the other, and are gone.
        const gone = ease(Math.min(1, Math.max(0, a.death * 2.1 - i * 0.18 - 0.1)));
        foot.scale.set(1 - gone * 0.3, Math.max(0.001, 1 - gone), 1 - gone * 0.3);
        const sway = Math.sin(a.time * 1.3 - i * 0.8) * 0.08 * a.live;
        mid.position.y += lift * 0.5;
        mid.position.x += sway + Math.sin(a.turns * TAU + i) * 0.07 * a.go;
        mid.position.z += reach * 0.35 - (a.wind + a.rise + a.draw) * 0.16;
        head.position.y += lift * 0.5 + x * slope + a.shake;
        head.position.x -= sway * 0.6;
        head.position.z += reach * 0.65 - ahead * a.go * 0.8 + (i % 2) * 0.14;
        head.rotation.x += (a.strike + a.slam) * 0.3 - (a.wind + a.rise) * 0.35 - a.draw * 0.65 + a.loose * 0.15 - a.hit * 0.2;
      }
      rail.position.x += a.shake;
      rail.position.y += lift + a.breath * 0.01 + a.draw * 0.2 - drop * 1.24 + Math.sin(drop * Math.PI) * 0.15;
      rail.position.z += reach + drop * 0.3 - a.draw * 0.14;
      rail.rotation.z += slope * a.live + Math.sin(drop * Math.PI) * 0.35;
      rail.rotation.y += drop * 0.22;
    },
    eels.map(({ head, i }) => eyes(rig, head, [0.145, 0.22, 0.1], { look: 'round', r: 0.085, color: i % 2 ? '#fff0a0' : '#fff7d0', socket: '#241638', turn: 0.6, tilt: -0.8 })),
    remains(rig, holes, { from: 0.05, till: 0.35 }),
  ];
}, { size: 1.02, light: 1.2, rough: 0.6, throws: { tint: '#c8f06a', spark: '#f4ffc0', size: 0.9, trail: 2, mouth: [1.2, 0.7], lands: 'splash' } });
