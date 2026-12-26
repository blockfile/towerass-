import { orrery } from '../monsters/lords.js';
import { ease } from '../kit.js';
import {
  SIDES, TAU, above, box, coat, cone, creature, cyl, eyes, float, glance, grade, hop, hull, ico, lit, loft, part, plate, pose, remains, rough, slab, spray, swing, trail, tube,
} from './kit.js';
import { keep } from './keep.js';

const clamp = (k) => Math.min(1, Math.max(0, k));

export const noonday = keep(orrery, { size: 1.25, colors: ['#e0a890', '#7a4a66', '#ffe0a8', '#ffc890'], adorn: ['halo'] });

/** With two noons a day a sundial is wrong most of the time. This one went off to be good at something else. */
export const sundialShark = creature((rig) => {
  const [DEEP, TEAL, FOAM, GOLD] = ['#0d5b63', '#1f9a94', '#fff1d6', '#ffbf3a'];
  const body = rig.joint(null, 0, 0.62, 0);
  const skin = coat(FOAM, TEAL, DEEP, -0.16, 0.2);
  rig.put(body, [part(hull([[0.52, 0.02, 0.4, 0.27], [0.2, 0.02, 0.54, 0.3], [-0.2, 0.02, 0.5, 0.29], [-0.6, 0.02, 0.33, 0.24], [-0.92, 0.03, 0.18, 0.17]], 10), skin, { ao: 0.1 })]);
  // Fins to the sides: that is what is seen of a shark from above.
  const fins = SIDES.map((s) => {
    const j = rig.joint(body, s * 0.36, -0.06, 0.2);
    rig.put(j, [part(slab([[0, 0.22], [s * 0.42, 0.02], [s * 0.86, -0.42], [s * 0.92, -0.6], [s * 0.5, -0.4], [0, -0.3]], 0.11, 0.03), (x, y, z) => grade(TEAL, '#7fe0cf', 0.3, 0.85)(0, Math.abs(x)), { r: [-Math.PI / 2, 0, 0], ao: 0 })]);
    return { s, j };
  });
  const head = rig.joint(body, 0, 0.05, 0.42);
  rig.put(head, [
    part(hull([[-0.1, 0.02, 0.4, 0.26], [0.2, 0.05, 0.37, 0.21], [0.48, 0.07, 0.25, 0.14], [0.72, 0.06, 0.1, 0.07], [0.78, 0.05, 0, 0]], 10, 0.5), coat('#ffb0a0', TEAL, DEEP, -0.06, 0.2), { ao: 0 }),
    ...[-0.24, -0.12, 0, 0.12, 0.24].map((x) => part(cone(0.055, 0.17, 4), '#ffffff', { p: [x, -0.09, 0.44 - Math.abs(x) * 0.8], r: [Math.PI - 0.1, 0, 0], ao: 0 })),
    // Gills.
    ...SIDES.flatMap((s) => [0, 1, 2].map((i) => part(box(0.03, 0.2, 0.035), '#093c46', { p: [s * (0.385 + i * 0.012), 0.05, -0.02 - i * 0.09], r: [0.35, 0, -s * 0.45], ao: 0 }))),
  ]);
  const jaw = rig.joint(body, 0, -0.1, 0.46);
  rig.put(jaw, [
    part(hull([[-0.1, 0, 0.33, 0.12], [0.18, 0, 0.29, 0.1], [0.4, 0.01, 0.16, 0.07], [0.48, 0.02, 0, 0]], 8), FOAM, { ao: 0 }), part(plate([[-0.26, -0.05], [0.26, -0.05], [0.2, 0.22], [0, 0.4], [-0.2, 0.22]], 0.05), '#c33a4a', { p: [0, 0.09, 0], r: [Math.PI / 2, 0, 0], ao: 0 }),
    ...[-0.2, -0.07, 0.07, 0.2].map((x) => part(cone(0.05, 0.15, 4), '#ffffff', { p: [x, 0.14, 0.34 - Math.abs(x) * 0.8], ao: 0 })),
  ]);
  const tail = rig.joint(body, 0, 0.03, -0.84);
  rig.put(tail, [part(hull([[0.06, 0, 0.18, 0.17], [-0.26, 0.02, 0.1, 0.12], [-0.42, 0.03, 0.07, 0.1]], 8), skin, { ao: 0 })]);
  const fluke = rig.joint(tail, 0, 0.03, -0.38);
  rig.put(fluke, [part(slab([[0.12, 0.05], [-0.16, 0.34], [-0.5, 0.74], [-0.42, 0.3], [-0.24, 0.02], [-0.34, -0.26], [-0.42, -0.42], [-0.12, -0.24], [0.12, -0.08]], 0.13, 0.04), grade(DEEP, '#48c4b6', 0, 0.7), { r: [0, -Math.PI / 2, 0], ao: 0 })]);

  // The dial it has grown under. It is a little too big for it.
  const dial = rig.joint(body, 0, 0.3, -0.14);
  const R = 0.72;
  rig.put(dial, [
    part(cyl(R, R * 0.9, 0.15, 14), GOLD, { ao: 0.3 }), part(cyl(R * 0.86, R * 0.86, 0.04, 14), '#fbe6c0', { p: [0, 0.085, 0], ao: 0 }),
    ...Array.from({ length: 12 }, (_, i) => {
      const w = (i / 12) * TAU;
      const big = i % 3 === 0;
      return part(box(big ? 0.1 : 0.05, 0.03, big ? 0.17 : 0.12), i ? '#8a4a2a' : '#e0402c', { p: [Math.sin(w) * R * 0.7, 0.115, Math.cos(w) * R * 0.7], r: [0, w, 0], ao: 0 });
    }),
    // The shadow stands at twelve, whatever the light does.
    part(plate([[-0.05, -0.1], [0.05, -0.1], [0.13, 0.52], [-0.04, 0.52]], 0.02), '#4a5578', { p: [0, 0.112, 0.02], r: [Math.PI / 2, 0, 0], ao: 0 }),
  ]);
  const fin = rig.joint(dial, 0, 0.1, 0);
  const lens = (y, z0, z1, w) => [[0, y, z1], [w * 0.8, y, z0 + (z1 - z0) * 0.7], [w, y, z0 + (z1 - z0) * 0.35], [0, y, z0], [-w, y, z0 + (z1 - z0) * 0.35], [-w * 0.8, y, z0 + (z1 - z0) * 0.7]];
  rig.put(fin, [part(loft([lens(-0.02, -0.42, 0.44, 0.11), lens(0.28, -0.4, 0.2, 0.085), lens(0.56, -0.46, -0.04, 0.06), lens(0.8, -0.58, -0.3, 0.035), lens(0.92, -0.68, -0.52, 0.015)]), grade('#e08a1c', '#ffd65a', 0, 0.8), { ao: 0 })]);

  return [
    float(rig, { body, bob: 0.05, lean: 0.06, rear: 0.62, push: 0.3, sink: 0.22, fall: 'none' }),
    (a) => {
      // Never straight at you: round and round.
      const w = Math.sin(a.stride * 2.1) * a.go;
      body.rotation.y += w * 0.28 + Math.sin(a.time * 0.9) * 0.16 * a.calm;
      body.rotation.z -= w * 0.2 + Math.sin(a.time * 0.9) * 0.06 * a.calm;
      body.position.x += w * 0.1;
      body.rotation.y += a.past ? 0 : a.slam * TAU - a.rise * 0.9;
      body.rotation.z += a.rise * 0.45 - a.slam * 0.3;
      body.rotation.x -= a.slam * 0.6;
      body.position.y += Math.sin(a.slam * Math.PI) * 0.25;
      const over = ease(clamp(a.death * 1.7 - 0.1));
      body.rotation.z += over * Math.PI * 0.96;
      body.position.y += Math.sin(over * Math.PI) * 0.85 - over * 0.24;
      // The dial slides off, and is a sundial again.
      const off = ease(clamp(a.death * 1.7 - 0.25));
      dial.position.x -= off * 1.05;
      dial.position.y -= off * 0.52;
      dial.position.z += off * 0.25;
      dial.rotation.z -= body.rotation.z * off;
      dial.rotation.y += off * 1.2;
    },
    // Neither tail nor nose nor fins go through the floor, however it turns.
    [[0, 0.35, -1.75], [0, -0.35, -1.62], [0.42, 0, -1.5], [0, -0.1, 1.2], [1.24, -0.42, -0.35], [-1.24, -0.42, -0.35]].map((p) => above(body, p, 0.06)),
    pose(fluke, { death: [0, 0, 1.8] }),
    pose(head, { rest: [-0.04], wind: [-0.42], strike: [0.2, 0, 0, 0, 0, 0.12], rise: [-0.15], slam: [-0.1], crouch: [-0.2], fly: [-0.4], guard: [0.2], hit: [-0.3, 0.2] }), glance(head, { wide: 0.18 }),
    pose(jaw, { rest: [0.16], wind: [0.62], strike: [0.1, 0, 0, 0, 0, 0.1], rise: [0.2], slam: [0.1], crouch: [0.2], fly: [0.75], hit: [0.4], death: [-0.4] }),
    pose(fin, { crouch: [0.35, 0, 0], fly: [-0.2], rise: [0, 0.4], hit: [0, 0, 0.25] }),
    fins.map(({ s, j }) => pose(j, { rest: [0, 0, -s * 0.16], wind: [0, 0, s * 0.5], strike: [0, s * 0.35, -s * 0.35], rise: [0, 0, s * 0.35], slam: [0, 0, s * 0.3], crouch: [0, 0, s * 0.3], fly: [0, s * 0.7, 0], guard: [0, s * 0.4, 0], death: [0, 0, s * 0.3] })), fins.map(({ s, j }) => swing(j, [0, 0, s * 0.1], 1.7, 0.6)),
    trail([tail, fluke], { sway: [0, 0.34, 0], speed: 2.6, lag: 0.9, whip: [0, 0.2, 0], limp: [0, 0.35, 0] }),
    eyes(rig, head, [0.27, 0.19, 0.2], { look: 'angry', r: 0.09, color: '#ffe36a', socket: '#062c36', turn: 0.75, tilt: -0.75 }),
  ];
}, { size: 0.92, light: 1.35, rough: 0.55, metal: 0.1, height: 1.9 });

const [CRUST, TOAST, CRUMB] = ['#b8682a', '#eda653', '#ffeecb'];

/** Somebody took a bite of it at the first noon and put it down on the wall. At the second it was hungry too. */
export const secondLunch = creature((rig) => {
  // The cut side is in front and is the mouth, the corner is behind. The right-hand end is gone: see the teeth marks.
  const wedge = (k = 1) => [[0.62, 0.46], [0.5, 0.3], [0.66, 0.19], [0.58, 0.02], [0.7, -0.08], [0.06, -0.66], [-0.06, -0.66], [-1.0, 0.36], [-0.98, 0.46]].map(([x, z]) => [x * k, -z * k]);
  const lay = (y, o) => ({ p: [0, y, 0], r: [-Math.PI / 2, 0, 0], ao: 0, ...o });
  const bread = (y, h) => [
    part(plate(wedge(), h), CRUMB, lay(y)), part(plate(wedge(0.9).map(([x, v]) => [x - 0.02, v + 0.02]), h), TOAST, lay(y + 0.03)),
    // Crust along the two sides that were not cut.
    part(tube([[-0.97, y, 0.36], [-0.5, y, -0.18], [-0.03, y, -0.64]], h * 0.62, { sides: 6, steps: 3 }), CRUST, { ao: 0 }), part(tube([[0.03, y, -0.64], [0.36, y, -0.34], [0.68, y, -0.06]], h * 0.62, { sides: 6, steps: 3 }), CRUST, { ao: 0 }),
  ];
  /** Lettuce: a frill that hangs over the edge. */
  const leaf = (y, seed, c) => part(rough(plate([[0.74, 0.62], [0.42, 0.5], [0.3, 0.66], [0.05, 0.54], [-0.16, 0.68], [-0.4, 0.54], [-0.62, 0.68], [-0.86, 0.54], [-1.16, 0.6], [-1.06, 0.26], [-0.76, 0.06], [-0.6, -0.2], [-0.32, -0.36], [-0.1, -0.76], [0.14, -0.74], [0.4, -0.44], [0.74, -0.16], [0.7, 0.1], [0.62, 0.3]].map(([x, z]) => [x, -z]), 0.07), 0.055, seed), c, lay(y));
  const base = rig.joint();
  rig.put(base, bread(0.14, 0.2));
  const low = rig.joint(base, 0, 0.24, 0);
  rig.put(low, [
    leaf(0.05, 3, '#6cc832'),
    ...[[-0.6, 0.3], [-0.14, 0.32], [0.3, 0.26], [-0.1, -0.2]].map(([x, z]) => part(cyl(0.27, 0.27, 0.12, 9), '#ea3b2a', { p: [x, 0.13, z], ao: 0 })),
    part(plate([[0.7, -0.5], [0.24, -0.62], [-0.3, -0.5], [-0.66, -0.66], [-1.02, -0.46], [-0.1, 0.62], [0.2, 0.6], [0.68, 0.1]], 0.07), '#ffc928', lay(0.22)),
  ]);
  const mid = rig.joint(base, 0, 0.5, 0);
  rig.put(mid, [...bread(0.11, 0.18), leaf(0.25, 7, '#8fdc48'), ...[[-0.62, 0.16], [-0.2, -0.16], [0.28, 0.12]].map(([x, z]) => part(cyl(0.26, 0.26, 0.08, 9), '#ea3b2a', { p: [x, 0.32, z], ao: 0 }))]);
  // A slice of ham, for a tongue.
  const tongue = rig.joint(mid, -0.18, 0.38, 0.34);
  rig.put(tongue, [part(plate([[-0.24, -0.42], [0.24, -0.42], [0.26, 0.12], [0.16, 0.27], [0, 0.31], [-0.16, 0.27], [-0.26, 0.12]], 0.07), '#ff8f96', { r: [Math.PI / 2, 0, 0], ao: 0 }), part(box(0.03, 0.03, 0.5), '#e0606c', { p: [0, 0.03, -0.05], ao: 0 })]);
  const lid = rig.joint(mid, 0, 0.4, -0.58);
  const slice = (parts) => parts.map((g) => g.translate(0, 0, 0.58));
  rig.put(lid, slice([...bread(0.12, 0.2), ...[[-0.42, 0.22], [0.12, 0.3], [-0.1, -0.05], [0.28, -0.12], [-0.62, 0.32], [0.02, -0.4]].map(([x, z], i) => part(ico(0.055, 0), '#fff6dc', { p: [x, 0.25, z], s: [1, 0.5, 1.6], r: [0, i, 0], ao: 0 }))]));
  // What holds it together also looks at you.
  const olives = SIDES.map((s) => {
    const j = rig.joint(lid, s * 0.33 - 0.14, 0.2, 0.42);
    rig.put(j, [part(cyl(0.035, 0.035, 0.8, 5), '#ffe2a0', { p: [0, 0.35, 0], ao: 0 }), part(ico(0.24, 1), '#8fb02c', { p: [0, 0.84, 0], ao: 0.15 }), part(cyl(0.035, 0.012, 0.2, 5), '#ffe2a0', { p: [0, 1.14, 0], ao: 0 }), part(cyl(0.135, 0.135, 0.06, 8), '#4c5c16', { p: [0, 0.91, 0.205], r: [1.15, 0, 0], ao: 0 })]);
    rig.shine(j, [lit(ico(0.095, 0), '#ff5a3c', { p: [0, 0.93, 0.24] })]);
    return { s, j };
  });
  const crumbs = remains(rig, Array.from({ length: 9 }, (_, i) => part(rough(ico(0.05 + (i % 3) * 0.02, 0), 0.02, i), i % 2 ? CRUST : CRUMB, { p: [Math.sin(i * 2.4) * (0.7 + (i % 3) * 0.2), 0.04, Math.cos(i * 2.4) * (0.7 + (i % 4) * 0.12)], ao: 0 })), { from: 0.2, till: 0.5 });
  return [
    hop(rig, { base, far: 0.8, high: 0.34, squash: 0.2, pound: 0.35, rear: 0.34, w: 1.5, d: 0.9, fall: 'none' }),
    // It opens where it was bitten.
    pose(lid, { wind: [-1.0], strike: [0.12], rise: [-1.15], slam: [0.14], crouch: [-0.3], fly: [-0.7], draw: [-0.85], loose: [-0.45], guard: [0.05], hit: [-0.4] }),
    (a) => {
      const chew = Math.max(0, Math.sin(a.time * 2.2)) * a.calm * 0.12 + Math.abs(Math.sin((a.turns ?? 0) * Math.PI)) * 0.2 * a.go;
      lid.rotation.x -= chew;
      // Two slices and what was between them.
      const k = ease(clamp(a.death * 1.75 - 0.15));
      lid.rotation.x -= k * 2.75;
      lid.position.y -= k * 0.66;
      lid.position.z -= k * 0.42;
      lid.position.y += Math.sin(k * Math.PI) * 0.5;
      mid.position.set(mid.position.x + k * 0.62, mid.position.y - k * 0.36, mid.position.z + k * 0.62);
      mid.rotation.y -= k * 0.7;
      mid.rotation.x += k * 0.12;
      low.position.x -= k * 0.3;
      low.position.z += k * 0.12;
      low.rotation.y += k * 0.3;
      lid.position.x -= k * 0.5;
      lid.position.z -= k * 0.5;
    },
    pose(mid, { wind: [-0.06], strike: [0.1, 0, 0, 0, -0.04, 0.1], hit: [0, 0.15] }),
    pose(tongue, { rest: [0.42], tense: [-0.5, 0, 0, 0, 0, 0.1], burst: [0.2, 0, 0, 0, 0, -0.2], death: [-0.3] }), swing(tongue, [0.12, 0.1, 0], 2.7),
    olives.map(({ s, j }) => pose(j, { rest: [0.02, 0, -s * 0.16], tense: [0.25, 0, -s * 0.2], strike: [0.35, 0, s * 0.15], hit: [-0.4, 0, s * 0.3], guard: [0.4], death: [0.5, 0, -s * 0.5] })), olives.map(({ s, j }) => swing(j, [0.05, 0.12, 0.05], 2.4, s)),
    crumbs,
    spray(rig, Array.from({ length: 7 }, (_, i) => part(rough(ico(0.07 + (i % 3) * 0.03, 0), 0.02, i), i % 3 ? '#fff4d8' : '#8fdc48', { p: [Math.sin(i - 3) * 0.6, (i % 3) * 0.12, 0.3 + (i % 2) * 0.2], ao: 0 })), { at: [0, 0.8, 0.5], to: [0, 0.1, 0.5], heavy: true }),
  ];
}, { size: 0.98, light: 1.5, rough: 0.85, height: 1.9, throws: { tint: '#fff0c8', spark: '#ffffff', size: 1.1, trail: 1, mouth: [0.95, 0.6] } });
