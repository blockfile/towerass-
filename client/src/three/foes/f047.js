import { ease } from '../kit.js';
import { footfall } from '../monsters/rig.js';
import {
  FLAT, SIDES, TAU, above, arm, box, creature, cyl, disc, eyes, glance, grade, ico, inStep, lerp, lit, octa, part, plate, pose, remains, rough, shade, slab, spray, swing, tip, torus, tube, turned,
} from './kit.js';

const clamp = (k) => Math.min(1, Math.max(0, k));
const GONE = 0.001;

const [RED, GOLD, NIGHT, VINE, PAPER] = ['#dc2438', '#f6bd3c', '#232c66', '#3fae6c', '#fff3dc'];
/** The outline again, `d` further in. */
function inset(points, d) {
  const n = points.length;
  const turn = Math.sign(points.reduce((sum, [x, y], i) => { const [u, v] = points[(i + 1) % n]; return sum + x * v - u * y; }, 0));
  return points.map(([x, y], i) => {
    const [[ax, ay], [bx, by]] = [points[(i + n - 1) % n], points[(i + 1) % n]];
    const [p, q] = [Math.hypot(x - ax, y - ay), Math.hypot(bx - x, by - y)];
    const [nx, ny] = [-(y - ay) / p - (by - y) / q, (x - ax) / p + (bx - x) / q];
    const k = (turn * d * 2) / (nx * nx + ny * ny);
    return [x + nx * k, y + ny * k];
  });
}
/** A piece of the letter: gold leaf round the edge, red on both faces. */
const piece = (points, thick = 0.62) => [
  part(slab(points, thick - 0.1, 0.04), grade(shade(GOLD, 0.72), GOLD, -1.2, 1.4), { ao: 0 }), part(slab(inset(points, 0.09), thick, 0.05), grade(shade(RED, 0.72), RED, -1.4, 1.2), { ao: 0, vary: 0.05 }),
];

/** R is for Rubricant, and for wrong. The first letter of the page; it got down to put the others right, in red. */
export const rubricant = creature((rig) => {
  const HIP = 1.3;
  const base = rig.joint();
  const body = rig.joint(base, 0, HIP, 0);
  const bowl = [[-0.4, 1.68], [0.05, 1.68], [0.4, 1.52], [0.56, 1.16], [0.42, 0.8], [0.05, 0.62], [-0.4, 0.62]];
  const thick = 0.62;
  rig.put(body, [
    ...piece([[-1.22, 1.88], [-1.08, 2.14], [0.1, 2.14], [0.66, 2.0], [1.02, 1.64], [1.1, 1.15], [0.96, 0.66], [0.58, 0.3], [0.32, 0.18], [0.32, -0.12], [-0.96, -0.12], [-0.96, 1.72]]),
    // The hole in the letter, with somebody in it.
    ...[1, -1].flatMap((f) => [
      part(plate(bowl, 0.03), NIGHT, { p: [0, 0, f * (thick / 2 + 0.01)], ao: 0 }), part(tube([...bowl, bowl[0]].map(([x, y]) => [x, y, f * (thick / 2 + 0.01)]), 0.055, { sides: 5, steps: 18 }), GOLD, { ao: 0 }),
      ...[1.72, 1.3, 0.88, 0.46].map((y) => part(octa(0.1), PAPER, { p: [-0.68, y, f * thick / 2], s: [1, 1.2, 0.35], ao: 0 })),
    ]),
    ...[[0.2, 1.92], [0.66, 1.7], [0.84, 1.26], [0.74, 0.8]].map(([x, y]) => part(octa(0.075), PAPER, { p: [x, y, thick / 2], s: [1, 1, 0.35], ao: 0 })),
  ]);
  // It grew out of the margin: tendrils, leaves, gold berries.
  const leaf = (p, r, k, c = '#3f86e6') => part(slab([[0, 0], [0.15, 0.1], [0.24, 0.3], [0.14, 0.56], [0, 0.8], [-0.14, 0.56], [-0.24, 0.3], [-0.15, 0.1]].map(([x, y]) => [x * k, y * k]), 0.09, 0.03), c, { p, r, ao: 0 });
  const vine = rig.joint(body, -1.0, 1.95, 0);
  rig.put(vine, [
    part(tube([[0.1, 0, 0], [-0.3, 0.22, 0.05], [-0.42, 0.66, 0], [-0.1, 0.86, -0.05], [0.12, 0.66, 0], [-0.06, 0.5, 0.05]], (t) => 0.095 - t * 0.045, { sides: 5, steps: 12 }), VINE, { ao: 0 }),
    leaf([-0.36, 0.28, 0.03], [-0.5, 0, 1.3], 0.85), leaf([-0.24, 0.82, 0], [-0.5, 0, 0.35], 0.8), part(ico(0.1, 0), GOLD, { p: [-0.05, 0.52, 0.06], ao: 0 }),
  ]);

  const legs = [
    // The stem, and the leg every R is proud of.
    [-0.68, [[-0.28, 0.14], [0.28, 0.14], [0.25, -0.92], [0.5, -1.08], [0.52, -HIP], [-0.52, -HIP], [-0.5, -1.08], [-0.25, -0.92]], [[-0.45, 0.3], [0.45, 0.3]]],
    [0.02, [[-0.2, 0.26], [0.36, 0.22], [0.86, -0.78], [1.16, -1.0], [1.5, -0.92], [1.44, -1.16], [1.16, -HIP], [0.62, -HIP], [0.36, -1.02], [-0.22, -0.04]], [[0.62, 0.3], [1.3, 0.3]]],
  ].map(([x, outline, soles], i) => {
    const j = rig.joint(body, x, 0, 0);
    rig.put(j, piece(outline, thick - 0.02 - i * 0.03));
    return { j, i, soles };
  });

  const fist = (s) => [part(rough(ico(0.17, 0), 0.02, 3), shade(VINE, 1.1), { ao: 0 }), part(torus(0.16, 0.05, 7), VINE, { r: [0.3, 0, 0], ao: 0 }), leaf([s * 0.05, 0.05, -0.1], [-0.9, s * 0.8, -s * 0.7], 0.75)];
  const [pot, pen] = [-1, 1].map((s) => arm(rig, { s, from: body, shoulder: s < 0 ? [0.95, 0.95, 0.1] : [0.98, 1.0, 0.1], hand: s < 0 ? [1.5, 0.35, 0.5] : [1.62, 0.55, 0.5], r: [0.11, 0.09, 0.08], color: VINE, bend: [0.25, -0.22, -0.15] }).hand);
  rig.put(pen, [
    ...fist(1),
    // A whole goose quill, its nib wet.
    part(tube([[0, -0.75, 0], [0.02, 0.6, 0], [0.16, 2.0, -0.06]], (t) => 0.065 - t * 0.03, { sides: 6, steps: 4 }), '#f0d9a0', { ao: 0 }),
    part(turned([[-1.12, 0.012], [-0.86, 0.1], [-0.68, 0.075]], 6), RED, { ao: 0 }),
    ...[[1, 0.42], [-1, 0.3]].map(([f, w]) => part(slab([[0, 0.38], [f * w * 0.7, 0.56], [f * w, 0.95], [f * w * 0.85, 1.12], [f * w * 1.02, 1.2], [f * w, 1.6], [f * w * 0.7, 1.95], [f * 0.03, 2.3]].map(([x, y]) => [x + ((y - 0.4) / 1.9) ** 2 * 0.2, y]), 0.07, 0.02), grade('#e8d6ff', PAPER, 0.5, 1.5), { ao: 0, r: [0, -f * 0.25, 0] })),
  ]);
  rig.put(pot, [...fist(-1), part(turned([[-0.3, 0.2], [-0.2, 0.31], [0, 0.3], [0.12, 0.17], [0.24, 0.16], [0.28, 0.24], [0.33, 0.22]], 9), '#5a78c8', { p: [0, -0.05, 0.26], ao: 0.1 }), part(cyl(0.17, 0.17, 0.03, 8), RED, { p: [0, 0.29, 0.26], ao: 0 })]);

  // Its verdict on whatever stands there: the red wavy line.
  const wrong = Array.from({ length: 13 }, (_, i) => [(i - 6) * 0.29, 0, (i % 2 ? 0.17 : -0.17) - Math.abs(i - 6) * 0.05]);
  return [
    (a) => {
      const [step, duty] = [0.95, 0.6];
      a.turns = (a.stride * duty) / step;
      a.sway = Math.sin(a.turns * TAU) * a.go;
      const lean = a.breath * 0.012 - a.wind * 0.3 - a.rise * 0.35 - a.draw * 0.26 + a.strike * 0.42 + a.slam * 0.45 + a.loose * 0.12 - a.hit * 0.3 + a.guard * 0.12 - a.crouch * 0.15 + a.fly * 0.2 + a.go * 0.05;
      const k = ease(clamp(a.death * 1.75 - 0.2));
      base.position.x += a.shake;
      base.position.z += (a.strike + a.loose * 0.6) * 0.35 - (a.wind + a.draw) * 0.2;
      // Flat on its back, it is a letter again.
      tip(base, (lean - 0.2) * a.live - k * (Math.PI / 2), a.sway * 0.09, 1.7, thick);
      base.rotation.y += (a.wind - a.strike) * 0.35 * a.live + (a.draw - a.loose * 0.8) * 0.3;
      body.position.y += Math.abs(a.sway) * 0.05;
      for (const { j, i, soles } of legs) {
        const [ahead, up] = footfall(a.turns + i * 0.5, step, duty);
        j.rotation.x -= Math.atan2(ahead, HIP) * a.go;
        j.position.y += up * 0.24 * a.go;
        // One foot forward for the blow.
        j.rotation.x += (i ? -1 : 0.6) * (a.strike + a.loose * 0.8) * 0.4 - (i ? 1 : 0) * (a.wind + a.draw) * 0.35;
        if (!a.death) for (const p of soles) above(j, [p[0], -HIP, p[1]], 0)(a);
      }
    },
    pose(pen, { rest: [-0.1, 0, -0.12], wind: [0.5, 0, -1.0, 0.05, 1.25, -0.5], strike: [-1.35, 0, 0.5, -0.7, -0.1, 0.95], draw: [0.3, 0, -1.25, -0.25, 1.75, -0.1], loose: [-1.25, 0, 0.55, -0.85, 0.1, 0.95], guard: [0, 0, 1.2, -0.7, 0.4, 0.4], hit: [0.2, 0, -0.5, 0.1, 0.2], death: [0, 0, -0.55, 0.35, -0.4, -0.3] }),
    swing(pen, [0.04, 0, 0.05], 1.7), inStep(pen, [0.12, 0, 0, 0, 0, 0.12]), above(pen, [0, -1.12, 0], 0.05),
    // It writes on the air while it waits.
    (a) => { pen.position.x += Math.sin(a.time * 3.1) * 0.06 * a.calm; pen.position.y += Math.sin(a.time * 6.2) * 0.04 * a.calm; },
    pose(pot, { wind: [0, 0, 0, -0.1, 0.2, -0.1], strike: [0.2, 0, 0.3, 0, -0.1, -0.3], draw: [0, 0, 0, -0.1, 0.9, 0.2], loose: [0.9, 0, 0, 0.1, 0.35, 0.5], hit: [0.2, 0, 0.4], death: [0, 0, 1.3, -0.35, -0.6, -0.2] }), inStep(pot, [0, 0, 0, 0, 0, -0.12]), swing(pot, [0.05, 0, 0.04], 1.5, 1),
    swing(vine, [0, 0, 0.1], 1.6), pose(vine, { tense: [0, 0, 0.35], burst: [0, 0, -0.4], hit: [0, 0, 0.3], death: [0, 0, -0.3] }), inStep(vine, [0, 0, 0.12], { lag: 1 }),
    eyes(rig, body, [0.23, 1.2, thick / 2 + 0.05], { look: 'angry', r: 0.155, color: '#ffe9a0', socket: '#0f1438', turn: 0, tilt: -0.1 }),
    spray(rig, [lit(tube(wrong, (t) => 0.05 + Math.sin(t * Math.PI) * 0.07, { sides: 5, steps: 36 }), '#ff3048')], { at: [0, 0.5, 1.7], to: [0, 0.1, 1.3], light: true }),
    remains(rig, [
      part(rough(cyl(1, 1, 0.04, 16), 0.12, 5), '#a81430', { p: [0.1, 0.03, -1.55], s: [1.75, 1, 1.95], ao: 0 }), ...[[-1.8, -0.4, 0.26], [1.95, -2.4, 0.3], [1.7, -0.5, 0.18], [-1.9, -2.6, 0.2]].map(([x, z, r]) => part(cyl(r, r, 0.04, 8), '#a81430', { p: [x, 0.03, z], ao: 0 })),
    ], { from: 0.35, till: 0.85 }),
  ];
}, { size: 1.02, light: 1.4, rough: 0.5, metal: 0.1, height: 3.6, throws: { tint: '#ff2f48', spark: '#ffb0b8', size: 1.1, trail: 2, mouth: [2.2, 1], lands: 'splash' } });

const [HORN, GLASS, SKIN] = ['#1f9a78', '#bfe8f2', '#e8a878'];

/** Has read the page to the end and found one mistake. Now it is looking at that very closely. */
export const proofreader = creature((rig) => {
  const body = rig.joint(null, 0, 0.62, 0.42);
  const front = rig.joint(body);
  const [R, X] = [0.52, 0.64];
  rig.put(front, [
    ...SIDES.map((s) => part(torus(R, 0.115, 14), grade(shade(HORN, 0.8), shade(HORN, 1.2), -0.5, 0.5), { p: [s * X, 0, 0], ao: 0 })),
    part(tube([[-0.24, 0.24, 0], [0, 0.4, 0.05], [0.24, 0.24, 0]], 0.085, { sides: 6, steps: 5 }), shade(HORN, 1.15), { ao: 0 }), ...SIDES.map((s) => part(ico(0.1, 0), '#ffe2b0', { p: [s * 0.13, -0.05, 0.02], s: [0.7, 1.5, 1], r: [0, 0, s * 0.3], ao: 0 })),
    ...SIDES.map((s) => part(box(0.24, 0.24, 0.17), HORN, { p: [s * (X + R + 0.09), 0.2, 0], ao: 0 })), ...SIDES.map((s) => part(octa(0.07), GOLD, { p: [s * (X + R + 0.09), 0.2, 0.1], ao: 0 })),
  ]);
  const lenses = SIDES.map((s) => {
    const j = rig.joint(front, s * X, 0, 0);
    const face = (z, o) => ({ p: [0, 0, z], ao: 0, ...o });
    rig.put(j, [part(plate(disc(R * 0.95, 14), 0.06), GLASS, face(0)), part(plate(disc(R * 0.95, 14), 0.02), '#8fc4d4', face(-0.04)), part(plate(disc(0.43, 12), 0.03), '#ffffff', face(0.035))]);
    const iris = rig.joint(j);
    rig.shine(iris, [lit(plate(disc(0.23, 10), 0.02), '#ffb02e', { p: [0, 0, 0.06] })]);
    rig.put(iris, [part(plate(disc(0.115, 8), 0.02), '#2a1626', face(0.08)), part(plate(disc(0.045, 5), 0.02), '#ffffff', face(0.095, { p: [0.06, 0.08, 0.095] }))]);
    // Upper eyelid, hung in the rim.
    const lid = rig.joint(j, 0, 0.44, 0);
    const half = Array.from({ length: 8 }, (_, i) => [Math.cos((i / 7) * Math.PI) * 0.47, -0.44 + Math.sin((i / 7) * Math.PI) * 0.47]);
    rig.put(lid, [part(plate(half, 0.03), SKIN, { p: [0, 0, 0.11], ao: 0 }), part(box(0.94, 0.07, 0.05), '#9a4a3a', { p: [0, -0.44, 0.115], ao: 0 })]);
    const crack = rig.joint(j);
    rig.hidden.add(crack.userData.bone);
    rig.put(crack, [[0.1, 0.9], [1.3, 0.75], [2.5, 0.9], [3.7, 0.7], [5.0, 0.85]].map(([w, k]) => part(box(0.04, R * k, 0.02), '#3a5a78', { p: [Math.sin(w) * R * k * 0.5, Math.cos(w) * R * k * 0.5, 0.15], r: [0, 0, -w], ao: 0 })));
    return { s, j, iris, lid, crack };
  });
  // The side arms are its hind legs. They end where an ear would be.
  const temples = SIDES.map((s) => {
    const j = rig.joint(body, s * (X + R + 0.09), 0.16, -0.06);
    rig.put(j, [part(tube([[0, 0, 0], [s * 0.05, 0.12, -0.6], [s * 0.03, 0.02, -1.15], [0, -0.4, -1.45], [-s * 0.04, -0.72, -1.52]], (t) => 0.08 + t * 0.045, { sides: 6, steps: 9 }), grade(shade(HORN, 0.75), shade(HORN, 1.15), -0.7, 0.1), { ao: 0 }), part(ico(0.13, 0), '#ffe2b0', { p: [-s * 0.04, -0.68, -1.52], ao: 0 })]);
    return { s, j };
  });
  return [
    (a) => {
      a.turns = a.stride / 1.2;
      a.sway = Math.sin(a.turns * TAU) * a.go;
      const k = ease(clamp(a.death * 1.8 - 0.2));
      body.position.x += a.shake;
      body.position.y += a.breath * 0.012 + Math.abs(a.sway) * 0.07 - (a.guard + a.crouch) * 0.1;
      body.rotation.y += Math.cos(a.turns * TAU) * 0.22 * a.go;
      body.rotation.z += a.sway * 0.12;
      body.position.y -= k * 0.42;
      for (const { s, j } of temples) {
        j.rotation.x += (0.16 + s * a.sway * 0.2) * a.go;
        // Folded up and put away.
        j.rotation.y += s * k * 1.62;
        j.rotation.z -= s * k * 1.3;
        j.position.y += k * (s > 0 ? 0.1 : -0.02);
      }
      front.rotation.x -= k * 1.02;
      front.position.y += k * 0.1;
      lenses.forEach(({ s, j, iris, lid, crack }, i) => {
        const look = Math.floor(a.time * 0.9 + 0.3) * 2.4;
        iris.position.x += Math.sin(look) * 0.15 * a.calm - s * (1 - a.calm) * 0.06;
        iris.position.y += Math.cos(look * 1.3) * 0.1 * a.calm - 0.05;
        iris.scale.multiplyScalar(1 - a.tense * 0.3 + a.burst * 0.35);
        const t = a.time % 3.7;
        const shut = Math.max(t < 0.18 ? Math.sin((t / 0.18) * Math.PI) : 0, a.hit, clamp(a.death * 3), a.guard * 0.6);
        lid.scale.y = Math.max(0.05, lerp(0.42 - a.tense * 0.35 + a.burst * 0.25, 1.75, shut));
        lid.rotation.z -= s * (0.14 + a.strike * 0.15) * (1 - shut);
        // One glass jumps out.
        const out = i ? ease(clamp(a.death * 2.2 - 0.5)) : 0;
        j.position.x += out * 0.42;
        j.position.y -= out * 0.85;
        j.position.z += Math.sin(out * Math.PI) * 0.8;
        j.rotation.z -= out * 2;
        crack.scale.setScalar(i && a.death > 0.55 ? 1 : GONE);
      });
    },
    pose(front, { rest: [-0.5], wind: [-0.55, 0, 0, 0, 0.35, -0.2], strike: [1.35, 0, 0, 0, -0.22, 0.4], draw: [-0.3, 0, 0, 0, 0.5, -0.15, 0.08], loose: [0.12, 0, 0, 0, 0.05, 0.3, 0.1], hit: [-0.4, 0.2], guard: [0.5] }), swing(front, [0.03, 0, 0.02], 1.4),
    pose(body, { wind: [-0.12, 0, 0, 0, 0.1, -0.15], strike: [0, 0, 0, 0, 0.05, 0.25], draw: [-0.22, 0, 0, 0, 0.2, -0.1], loose: [0.1, 0, 0, 0, 0.05, 0.15] }), glance(body, { wide: 0.2 }),
    [[-1.1, -0.42, 0.1], [1.1, -0.42, 0.1], [0, 0.6, 0.1], [0, -0.6, 0]].map((p) => above(front, p, 0.03)), temples.map(({ s, j }) => above(j, [-s * 0.04, -0.72, -1.55], 0.06)),
  ];
}, { size: 0.98, light: 0.95, rough: 0.4, metal: 0.05, height: 1.6, throws: { tint: '#ffc04a', spark: '#fff3c8', size: 1, trail: 2, mouth: [0.9, 0.7] } });

const [WOOD, INK, BRASS] = ['#ffcf38', '#3a2430', '#e89a2c'];

/** Twelve inches high, and will not let anyone forget it. Rules in a straight line, after some folding. */
export const pettyRuler = creature((rig) => {
  const [N, L, W] = [7, 0.6, 0.38];
  const base = rig.joint();
  const boards = Array.from({ length: N }, (_, i) => rig.joint(base, 0, 0.12, (i - N / 2) * L));
  boards.forEach((j, i) => {
    const y = (i % 2) * 0.09;
    const wide = i === N - 1 ? W + 0.14 : W;
    rig.put(j, [
      part(slab([[-wide / 2, -0.1], [wide / 2, -0.1], [wide / 2, L + 0.1], [-wide / 2, L + 0.1]], 0.09, 0.02), i % 2 ? WOOD : '#fff0b0', { p: [0, y, 0], r: FLAT, ao: 0 }),
      ...(i < N - 1 ? [1, -1] : [1]).flatMap((f) => [0, 1, 2, 3].map((k) => part(box(k % 2 ? 0.13 : 0.23, 0.02, 0.055), k === 2 ? '#e0342c' : INK, { p: [wide / 2 - (k % 2 ? 0.065 : 0.115), y + f * 0.05, 0.09 + k * 0.14], ao: 0 }))),
      part(cyl(0.09, 0.09, 0.26, 7), BRASS, { p: [0, 0.05, 0], ao: 0 }),
    ]);
  });
  const head = boards[N - 1];
  // The boards are built along the way they point; its face looks out of the under side.
  const face = rig.joint(head, 0, -0.05, L * 0.5);
  const crown = rig.joint(head, 0, 0, L + 0.08);
  rig.put(crown, [
    part(turned([[0, 0.2], [0.16, 0.24]], 8), '#ffb92e', { r: FLAT, ao: 0 }), ...Array.from({ length: 5 }, (_, i) => part(turned([[0, 0.09], [0.2, 0.01]], 4), '#ffb92e', { p: [Math.sin((i / 5) * TAU) * 0.19, Math.cos((i / 5) * TAU) * 0.19, 0.14], r: FLAT, ao: 0 })),
    part(ico(0.085, 0), '#e0342c', { p: [0, -0.21, 0.09], ao: 0 }),
  ]);
  rig.put(face, [part(slab([[-0.11, -0.05], [0.11, -0.05], [0.13, 0.0], [0, 0.03], [-0.13, 0.0]], 0.03), INK, { p: [0, -0.2, 0.01], ao: 0 })]);
  return [
    (a) => {
      // Folds up to land, unfolds to leap.
      const [far, duty] = [0.95, 0.42];
      a.turns = a.stride / far;
      const [ahead, up] = footfall(a.turns, far * duty, duty);
      a.sway = up * a.go;
      const k = ease(clamp(a.death * 1.8 - 0.2));
      const out = Math.max(a.strike, a.slam);
      let fold = 1.0 + (0.22 - up * 0.45) * a.go + a.wind * 0.44 - a.rise * 0.5 + a.guard * 0.36 + a.breath * 0.035 - a.hit * 0.25;
      fold = lerp(fold, 0.02, out);
      base.position.z += ahead * a.go;
      base.position.y += up * 0.28 * a.go;
      base.rotation.y += Math.sin(Math.floor(a.turns) * 2.4) * 0.12 * a.go;
      let at = [0, 0, 0];
      const points = [at];
      const turns = boards.map((_, i) => {
        const last = i === N - 1;
        // Two lie on the ground, the others stand on them, leaning back so that all of it can be read.
        const low = i < 2 ? 0 : 1.82 + Math.sin(a.time * 1.7 - i * 0.4) * 0.04 * a.live - a.hit * 0.25 + (last ? a.wind * 0.15 : 0);
        const pitch = lerp(lerp(low, i < 1 ? 0 : 1.68, a.rise), 0, Math.max(out, k));
        const yaw = (i % 2 ? 1 : -1) * fold * (last ? 0.12 : 1);
        at = [at[0] + Math.sin(yaw) * L, at[1] + Math.cos(yaw) * Math.sin(pitch) * L, at[2] + Math.cos(yaw) * Math.cos(pitch) * L];
        points.push(at);
        return [pitch, yaw];
      });
      const back = lerp(-0.25 - a.wind * 0.3, -0.6, out);
      boards.forEach((j, i) => {
        const [pitch, yaw] = turns[i];
        const [x, y, z] = points[i];
        // Broken at every hinge.
        const seed = Math.sin(i * 2.4);
        j.position.set(
          lerp(x + L * 0.42 * Math.min(1, fold) * (1 - a.rise * 0.2) + a.shake, seed * 0.75, k),
          lerp(y + 0.21 - a.rise * 0.03 + out * (0.12 + 0.35 * (1 - i / N)), 0.1 + (i % 3) * 0.05, k) + Math.sin(k * Math.PI) * (0.3 + (i % 3) * 0.2),
          lerp(z + back, (i - N / 2 + 0.2) * 0.36, k),
        );
        j.rotation.x -= pitch;
        j.rotation.y += lerp(yaw, yaw * 0.4 + seed * 1.4 + i * 0.5, k);
      });
      base.rotation.z -= a.hit * 0.12;
    },
    pose(face, { rest: [Math.PI / 2] }), pose(crown, { hit: [0.2, 0, 0.3, 0, 0, 0.15], strike: [0, 0, 0, 0, 0, 0.05] }),
    (a) => {
      // The crown rolls away first.
      const k = clamp(a.death * 1.8);
      crown.position.z += k * 0.3;
      crown.rotation.x -= k * 1.2;
    },
    eyes(rig, face, [0.125, 0.03, 0], { look: 'angry', r: 0.105, color: '#fff3c0', socket: INK, turn: 0, tilt: 0 }),
  ];
}, { size: 0.98, light: 1.3, rough: 0.7, height: 2 });
