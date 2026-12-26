import { ease } from '../kit.js';
import {
  SIDES, TAU, above, arm, belly, box, creature, cyl, disc, eyes, folds, glance, grade, hop, hull, ico, inStep, lit, march, part, plate, pose, rough, shade, slab, spray, stretch, swing, taper, torus, tube, turned,
} from './kit.js';

const ROSE = '#e4486a';
const SHELL = '#ffd9c4';
const IVORY = '#fff3e2';
const GOLD = '#efb855';
const DARK = '#2a1838';
const FOAM = '#f3ecff';

/**
 * She went down with the ship and wears it in her hair. The gown was silk once; it is a jellyfish now, and it knows the
 * steps better than she does. Her hand is held out to you, and it has never been taken back.
 */
export const ladyUndine = creature((rig) => {
  const base = rig.joint();
  const gown = rig.joint(base);
  const slip = rig.joint(base);
  const waist = rig.joint(base, 0, 1.5, 0);
  const head = rig.joint(waist, 0, 0.98, 0.04);
  const wig = rig.joint(head, 0, 0.26, -0.24);
  // Panels of the gown run down from the waist like the ribs of a bell.
  const panels = (a, b) => (x, y, z) => (Math.floor((Math.atan2(x, z) / TAU + 1) * 16) % 2 ? a : b)(x, y, z);
  rig.put(gown, [
    part(folds(16, [[1.52, 0.2], [1.5, 0.52], [1.36, 0.9], [1.08, 1.17], [0.76, 1.27], [0.52, 1.22]], 0.05), panels(grade('#a82455', ROSE, 0.5, 1.4), grade(ROSE, '#ff9a8c', 0.5, 1.4)), { ao: 0 }),
    // The lappets at the rim, gathered with gold.
    part(folds(16, [[0.6, 1.24], [0.4, 1.34], [0.28, 1.2]], 0.1), IVORY, { ao: 0.1 }),
    part(tube(Array.from({ length: 24 }, (_, i) => [Math.sin((i / 24) * TAU) * 1.27, 0.62 + (i % 3 ? 0.03 : -0.05), Math.cos((i / 24) * TAU) * 1.27]), 0.05, { sides: 4, steps: 48, closed: true }), GOLD, { ao: 0 }),
    // Four pale rings on top, as every moon jelly has them.
    ...[0, 1, 2, 3].map((i) => part(torus(0.2, 0.05, 10), '#fff0e0', { p: [Math.sin((i + 0.5) * TAU / 4) * 0.76, 1.44, Math.cos((i + 0.5) * TAU / 4) * 0.76], r: [Math.PI / 2 + 0.4 * Math.cos((i + 0.5) * TAU / 4), -0.4 * Math.sin((i + 0.5) * TAU / 4), 0], ao: 0 })),
  ]);
  rig.put(slip, [part(folds(9, [[0.62, 0.7], [0.3, 0.86], [0.03, 1.04]], 0.16), grade('#ffb7a6', IVORY, 0, 0.4), { ao: 0.2 })]);
  // Threads that hang from the hem, each with a light at its end.
  const threads = Array.from({ length: 8 }, (_, i) => {
    const a = ((i + 0.5) / 8) * TAU;
    const j = rig.joint(gown, Math.sin(a) * 1.16, 0.42, Math.cos(a) * 1.16);
    const out = [Math.sin(a), Math.cos(a)];
    rig.put(j, [part(tube([[0, 0, 0], [out[0] * 0.14, -0.14, out[1] * 0.14], [out[0] * 0.1, -0.26, out[1] * 0.1], [out[0] * 0.24, -0.33, out[1] * 0.24]], (t) => 0.05 - t * 0.02, { sides: 4, steps: 5 }), '#ff9a8c', { ao: 0 })]);
    rig.shine(j, [lit(ico(0.055, 0), '#ffe6a0', { p: [out[0] * 0.26, -0.32, out[1] * 0.26] })]);
    return { j, out };
  });

  rig.put(waist, [
    part(ico(0.34, 1), '#a82455', { p: [0, -0.1, 0], s: [1, 0.7, 1], ao: 0 }),
    part(turned([[-0.06, 0.24], [0.08, 0.2], [0.34, 0.3], [0.56, 0.36], [0.7, 0.26], [0.78, 0.1]], 10), belly('#a82455', ROSE, -0.3, 0.2), { s: [1, 1, 0.84] }),
    // A stomacher laced with gold, and bare shoulders.
    part(slab([[0, -0.06], [0.2, 0.52], [-0.2, 0.52]], 0.06), IVORY, { p: [0, 0.03, 0.25], r: [0.18, 0, 0] }),
    ...[0.18, 0.31, 0.44].map((y) => part(box(0.12 + y * 0.35, 0.045, 0.05), GOLD, { p: [0, y, 0.29 + y * 0.06], ao: 0 })),
    part(turned([[0.52, 0.34], [0.64, 0.34], [0.76, 0.15], [0.94, 0.11]], 10), '#cfeedd', { s: [1, 1, 0.8] }),
    part(folds(12, [[0.66, 0.26], [0.6, 0.45], [0.5, 0.5]], 0.14), IVORY, { s: [1, 1, 0.86], ao: 0 }),
  ]);
  rig.put(head, [
    part(ico(0.4, 1), '#cdf2de', { p: [0, 0.12, 0.06], s: [0.92, 1.02, 0.95], ao: 0.1 }),
    part(taper(0.17, 0.07, 0.08, 0.04, 0.04), '#c22348', { p: [0, -0.03, 0.44], r: [-0.3, 0, 0], ao: 0 }), part(taper(0.05, 0.1, 0.15, 0.03, 0.08), '#e4fbef', { p: [0, 0.13, 0.45], r: [-0.35, 0, 0], ao: 0 }),
    ...SIDES.map((s) => part(ico(0.085, 0), '#ff9d9d', { p: [s * 0.22, 0.07, 0.38], s: [1, 0.7, 0.4], ao: 0 })),
    part(ico(0.026, 0), DARK, { p: [0.13, -0.03, 0.42], ao: 0 }),
  ]);
  // Hair like a breaking wave, and what the wave did.
  const roll = (x, y, z, r, w, c) => part(cyl(r, r, w, 8), c, { p: [x, y, z], r: [Math.PI / 2, 0, 0] });
  rig.put(wig, [
    part(rough(turned([[-0.34, 0.26], [-0.12, 0.4], [0.14, 0.44], [0.46, 0.4], [0.7, 0.42], [0.86, 0.2]], 10), 0.03, 4), grade('#b9a2dc', FOAM, -0.1, 0.6), { p: [0, 0.06, 0] }),
    ...SIDES.flatMap((s) => [0, 1, 2].map((i) => roll(s * (0.43 - i * 0.02), 0.16 - i * 0.23, 0.06 - i * 0.05, 0.14, 0.36, i % 2 ? '#d4c0ee' : '#ffffff'))),
    // The wave breaks all round the hull.
    ...Array.from({ length: 7 }, (_, i) => part(rough(ico(0.17 - (i % 2) * 0.04, 0), 0.02, i), i % 2 ? '#ffffff' : '#dccbf2', { p: [Math.sin(i * 0.9 + 0.4) * 0.38, 0.78 + (i % 2) * 0.1, Math.cos(i * 0.9 + 0.4) * 0.38], ao: 0 })),
    part(torus(0.43, 0.055, 12), GOLD, { p: [0, 0.2, 0], r: [Math.PI / 2 - 0.2, 0, 0], ao: 0 }),
  ]);
  const ship = rig.joint(wig, 0.02, 0.94, 0);
  const LIST = [-0.62, 0.75, -0.42];
  const wreck = [
    part(hull([[-0.52, 0.14, 0.17, 0.2], [-0.3, 0.05, 0.22, 0.2], [0.1, 0.02, 0.22, 0.2], [0.42, 0.08, 0.13, 0.17], [0.66, 0.2, 0.02, 0.05]], 7), grade('#7a3b26', '#d98a48', -0.15, 0.2)),
    part(box(0.38, 0.05, 0.62), '#f3c98a', { p: [0, 0.2, -0.08], ao: 0 }), part(box(0.34, 0.22, 0.2), '#b9693a', { p: [0, 0.3, -0.44] }),
    part(cyl(0.028, 0.035, 0.95, 5), '#7a3b26', { p: [0, 0.62, 0.02] }), part(cyl(0.022, 0.03, 0.62, 5), '#7a3b26', { p: [0, 0.48, 0.36] }), part(cyl(0.02, 0.03, 0.45, 5), '#7a3b26', { p: [0, 0.3, 0.76], r: [1.1, 0, 0] }),
  ];
  const sail = (w, h, y, z, c) => part(slab([[-w * 0.8, h], [w * 0.8, h], [w, h * 0.3], [w * 0.92, 0], [w * 0.3, h * 0.12], [0, -h * 0.05], [-w * 0.5, h * 0.2], [-w, 0]], 0.05, 0.01), c, { p: [0, y, z], r: [-0.22, 0, 0], ao: 0 });

  rig.put(ship, [...wreck, sail(0.33, 0.36, 0.42, 0.08, '#fff7e4'), sail(0.24, 0.24, 0.8, 0.06, '#ffe7c4'), sail(0.22, 0.3, 0.36, 0.41, '#fff7e4'), part(plate([[0, 0], [0.3, 0.06], [0, 0.16]], 0.03), ROSE, { p: [0, 1.04, 0.02], r: [0, 0.5, 0], ao: 0 })]);

  const [open, fan] = SIDES.map((s) => {
    const { hand } = arm(rig, { s, from: waist, shoulder: [0.38, 0.55, 0.02], hand: s > 0 ? [0.82, 0.12, 0.42] : [0.5, 0.3, 1.02], r: [0.1, 0.095, 0.07], color: IVORY, sleeve: '#cfeedd', bend: [0.18, -0.16, -0.14] });
    rig.put(hand, [
      part(ico(0.1, 0), IVORY, { s: [1, 0.7, 1.2], ao: 0 }),
      ...(s > 0 ? [] : [-1, 0, 1, 2].map((f) => part(tube([[f * 0.045, 0, 0.06], [f * 0.075, 0.01, 0.2], [f * 0.085, 0.07, 0.3]], 0.03, { sides: 4, steps: 3 }), IVORY, { ao: 0 }))),
      part(folds(7, [[0.1, 0.1], [0, 0.2], [-0.05, 0.22]], 0.2), SHELL, { p: [0, 0, -0.12], r: [-Math.PI / 2, 0, 0], ao: 0 }),
    ]);
    return hand;
  });
  // A scallop for a fan, big as a shield and sharp at the rim.
  const leaf = rig.joint(fan, 0, 0.02, 0.08);
  const ray = (k, r) => [Math.sin(k) * r, Math.cos(k) * r];
  rig.put(leaf, [
    ...Array.from({ length: 7 }, (_, i) => {
      const k = (i - 3) * 0.36;
      return part(slab([ray(k - 0.07, 0.08), ray(k - 0.19, 0.8), ray(k, 0.9), ray(k + 0.19, 0.8), ray(k + 0.07, 0.08)], 0.05, 0.012), i % 2 ? '#ff9a8c' : IVORY, { r: [Math.PI / 2, 0, 0], ao: 0 });
    }),
    part(tube([-3, -2, -1, 0, 1, 2, 3].map((i) => { const [x, z] = ray(i * 0.36, 0.62); return [x, 0.03, z]; }), 0.035, { sides: 4, steps: 10 }), GOLD, { ao: 0 }),
    part(ico(0.1, 0), GOLD, { p: [0, 0, 0.04], ao: 0 }),
  ]);
  return [
    // A waltz: one long step and two short ones, always turning. Only the gown turns; she keeps her eyes on you.
    (a) => {
      const t = a.stride / 1.5;
      a.turns = t;
      a.sway = Math.sin(t * TAU) * a.go;
      base.position.x += a.shake + Math.sin(a.time * 0.9) * 0.05 * a.calm;
      base.position.y += Math.abs(Math.sin(t * Math.PI * 1.5)) * 0.07 * a.go + a.fly * 0.2;
      base.position.z += (a.strike + a.slam) * 0.32 - (a.wind + a.rise) * 0.22 - a.hit * 0.18;
      base.rotation.z += a.sway * 0.1;
      base.rotation.x += a.go * 0.08 - (a.wind + a.rise) * 0.1 + (a.strike + a.slam) * 0.16 - a.hit * 0.14;
      // However she leans, the slip lies on the floor.
      slip.rotation.x -= base.rotation.x;
      slip.rotation.z -= base.rotation.z;
      gown.rotation.y += a.stride * 1.1 + a.time * 0.25 + (a.strike * 2.2 - a.wind * 1.1 + a.slam * 2.6 - a.rise * 1.3);
    },
    stretch(gown, { wind: [-0.1, 0.05], strike: [0.14, -0.06], rise: [-0.26, 0.12], slam: [0.26, -0.24], go: [0.05, 0], guard: [0.1, -0.12], hit: [0.08, -0.05], death: [0.42, -0.84] }),
    stretch(slip, { rise: [-0.2, 0.1], slam: [0.1, -0.2], guard: [0, -0.1], death: [0.3, -0.9] }),
    threads.map(({ j, out }, i) => (a) => {
      const k = Math.sin(a.time * 2.2 - i * 0.8) * 0.18 * a.live + a.strike * 0.7 + a.slam * 0.9 + a.go * 0.25 - a.rise * 0.2;
      j.rotation.x -= out[1] * k;
      j.rotation.z += out[0] * k;
      j.position.y += a.slam * 0.12 + a.death * 0.4;
    }),
    threads.map(({ j, out }) => above(j, [out[0] * 0.26, -0.32, out[1] * 0.26], 0.06)),
    // It ends as every dance does.
    pose(waist, { wind: [-0.1, 0.85, 0.12], strike: [0.34, -0.75, -0.1, 0, -0.08, 0.1], rise: [-0.3, 0, 0, 0, 0.16], slam: [0.62, 0, 0, 0, -0.42, 0.15], hit: [-0.3, 0.3], guard: [0.26, 0, 0, 0, -0.16], death: [0.55, 0, 0, 0, -1.26, 0.1] }),
    swing(waist, [0.02, 0.05, 0.03], 1.2), inStep(waist, [0, 0.12, -0.12]),
    pose(head, { rest: [-0.5], wind: [0, -0.7], strike: [0, 0.55], rise: [-0.2], slam: [-0.1], hit: [-0.3, 0.3], guard: [0.3], death: [0.8] }), glance(head, { wide: 0.16, speed: 0.4 }), inStep(head, [0, 0, 0.08]),
    pose(wig, { rest: [0.34], wind: [-0.06, 0, 0.1], strike: [0.1, 0, -0.1], slam: [0.16], hit: [-0.2, 0, 0.2], death: [1.25, 0.2, 0.1, 0, 0.05, 0.5] }), swing(wig, [0.02, 0, 0.035], 1.2, 0.9), inStep(wig, [0, 0, -0.1], { lag: 0.8 }),
    pose(ship, { rest: LIST, hit: [0.2, 0, -0.3], death: [0.3, 0.6, -0.4, 0.25, -0.1, 0.1] }), swing(ship, [0.08, 0, 0.1], 0.9),
    pose(fan, { rest: [0, 0.5, 0.1], wind: [-0.2, 0.9, 0.5, 0.2, 0.55, -0.6], strike: [0.2, -1.5, -0.25, -1.1, 0.16, 0.8], rise: [-0.6, -0.5, 0.3, -0.36, 1.35, -0.3], slam: [0.6, -0.3, 0, 0.35, 0.05, 0.65], hit: [0, 0.4, 0, 0.1, 0.2, -0.2], guard: [-1.2, -0.7, 0, -0.75, 0.3, 0.3], death: [0.2, 0.4, 0, 0.4, 0, 0.1] }), swing(fan, [0.25, 0, 0.1, 0, 0.04, 0], 2.1), above(fan, [0, 0, 0.95], 0.1), above(fan, [0.6, 0, 0.6], 0.1), above(fan, [-0.6, 0, 0.6], 0.1),
    pose(open, { rest: [-0.1], wind: [0, 0, 0, 0.1, -0.1, 0.1], strike: [0, -0.5, 0, -0.5, 0.15, -0.9], rise: [-1, 0, 0, 0.3, 1.2, -0.85], slam: [0.4, 0, 0, -0.5, 0, 0.05], hit: [-0.4, 0, 0, 0, 0.3, -0.3], guard: [-0.6, 0, 0, 0.2, 0.2, -0.4], death: [0.1, 0, 0, -0.3, 0, 0.3] }), swing(open, [0.12, 0, 0, 0, 0.05, 0.03], 1.2, 1),
    eyes(rig, head, [0.17, 0.23, 0.405], { look: 'slit', r: 0.12, color: '#fff0a0', socket: DARK, turn: 0.32, tilt: -0.4 }),
  ];
}, { size: 0.92, light: 1.35, rough: 0.6, height: 4.2, throws: { tint: '#ff9ab0', spark: '#fff0c8', size: 1, trail: 2, mouth: [1.9, 0.9] } });

const VARNISH = '#e8792e';
const EBONY = '#33202e';

/** The other players went home, or did not. It has gone on to the end of the piece, and begins again. */
export const loneCello = creature((rig) => {
  const base = rig.joint();
  const body = rig.joint(base, 0, 0.3, 0.12);
  const half = [[0, 0], [0.26, 0.02], [0.44, 0.14], [0.49, 0.32], [0.42, 0.47], [0.29, 0.55], [0.26, 0.68], [0.31, 0.8], [0.4, 0.88], [0.38, 1.05], [0.24, 1.17], [0.09, 1.2]];
  const outline = [...half, ...half.slice(1).reverse().map(([x, y]) => [-x, y])];
  const wood = (k) => (x, y, z) => grade(shade(VARNISH, 0.72 * k), shade(VARNISH, 1.08 * k), 0, 1.4)(x, y, z);
  rig.put(body, [
    part(slab(outline, 0.34, 0.05), belly('#8c3a20', '#a84a24', -0.1, 0.1), { ao: 0.2 }),
    part(slab(outline.map(([x, y]) => [x * 1.06, (y - 0.6) * 1.04 + 0.6]), 0.09, 0.03), wood(1), { p: [0, 0, 0.17], ao: 0.1 }),
    part(slab(outline.map(([x, y]) => [x * 1.06, (y - 0.6) * 1.04 + 0.6]), 0.09, 0.03), wood(0.86), { p: [0, 0, -0.17], ao: 0.1 }),
    // The bridge, and the tailpiece that is a mouth when it opens.
    part(slab([[-0.17, 0], [-0.09, 0.03], [0.09, 0.03], [0.17, 0], [0.12, 0.13], [0, 0.17], [-0.12, 0.13]], 0.09, 0.02), '#ffdf9c', { p: [0, 0.5, 0.26], ao: 0 }),
    part(cyl(0.05, 0.02, 0.3, 6), '#e9e2ee', { p: [0, -0.14, 0], ao: 0 }), part(ico(0.075, 0), EBONY, { p: [0, 0, 0], ao: 0 }),
  ]);
  const tail = rig.joint(body, 0, 0.06, 0.23);
  rig.put(tail, [part(slab([[-0.09, 0], [0.09, 0], [0.13, 0.34], [-0.13, 0.34]], 0.08, 0.02), EBONY, { p: [0, 0, 0.02], ao: 0 })]);
  const neck = rig.joint(body, 0, 1.14, 0.1);
  rig.put(neck, [
    part(taper(0.13, 0.17, 0.92, 0.12, 0.15), '#a84a24', { p: [0, 0.4, 0] }),
    part(taper(0.14, 0.2, 1.05, 0.07, 0.07), EBONY, { p: [0, 0.24, 0.12], ao: 0 }),
    // Scroll and pegs.
    part(tube([[0, 0.8, 0.02], [0, 1.02, -0.06], [0, 1.14, 0.06], [0, 1.06, 0.18], [0, 0.98, 0.1]], (t) => 0.1 - t * 0.035, { sides: 6, steps: 10 }), VARNISH, { s: [1.3, 1, 1], ao: 0 }),
    ...SIDES.flatMap((s) => [0.76, 0.92].map((y, i) => part(taper(0.13, 0.07, 0.2, 0.06, 0.05), EBONY, { p: [s * 0.19, y + (s > 0 ? 0.03 : 0), 0], r: [0, 0, -s * 1.57], ao: 0 }))),
  ]);
  rig.put(neck, [-0.05, 0, 0.05].map((x) => part(box(0.022, 1.02, 0.022), '#fff6dc', { p: [x, 0.28, 0.175], ao: 0 })));
  rig.put(body, [-0.05, 0, 0.05].map((x) => part(box(0.022, 0.86, 0.022), '#fff6dc', { p: [x, 0.8, 0.33], r: [0.03, 0, 0], ao: 0 })));
  // The f-holes are its eyes.
  const lids = SIDES.map((s) => {
    const j = rig.joint(body, s * 0.245, 0.62, 0.235);
    const f = [[0.1, 0.24], [0.02, 0.27], [-0.045, 0.2], [-0.03, 0.06], [0.0, -0.06], [-0.01, -0.17], [-0.1, -0.2], [-0.03, -0.27], [0.055, -0.21], [0.075, -0.06], [0.045, 0.06], [0.03, 0.17]].map(([x, y]) => [x * -s * 0.95, y * 0.95]);
    rig.put(j, [part(plate(f.map(([x, y]) => [x * 1.45, y * 1.14]), 0.02), EBONY, { ao: 0 })]);
    rig.shine(j, [lit(plate(f, 0.02), '#ffe08a', { p: [0, 0, 0.016] })]);
    return j;
  });
  const [press, bowHand] = SIDES.map((s) => {
    const { hand } = arm(rig, { s, from: body, shoulder: [0.34, 1.0, 0.02], hand: s > 0 ? [0.62, 0.66, 0.6] : [0.17, 1.62, 0.32], r: [0.1, 0.1, 0.075], color: '#4a3a6e', bend: s > 0 ? [0.3, 0.05, 0] : [0.36, -0.12, 0.05] });
    rig.put(hand, [part(ico(0.125, 0), IVORY, { s: [1, 0.85, 1.1], ao: 0 }), part(cyl(0.11, 0.12, 0.08, 7), '#ffffff', { p: [0, 0, -0.11], r: [Math.PI / 2, 0, 0], ao: 0 })]);
    return hand;
  });
  const bow = rig.joint(bowHand);
  rig.put(bow, [
    part(tube([[0, 0.05, -0.2], [0, 0.11, 0.4], [0, 0.08, 1.0], [0, 0.0, 1.36]], (t) => 0.045 - t * 0.015, { sides: 5, steps: 6 }), '#8c3a20', { ao: 0 }),
    part(box(0.05, 0.035, 1.42), '#ffffff', { p: [0, -0.045, 0.6], ao: 0 }), part(box(0.07, 0.13, 0.14), EBONY, { p: [0, 0, -0.1], ao: 0 }),
  ]);
  return [
    hop(rig, { base, far: 0.85, high: 0.2, squash: 0.05, pound: 0.42, lean: 0.12, rear: 0.22, w: 0.3, d: 0.3, fall: 'back' }),
    pose(body, { rest: [-0.38], strike: [0.1, 0.3], wind: [0, -0.5, 0.1], rise: [-0.12], slam: [0.3], guard: [0.1], go: [0.06], death: [0, 0, 0, 0, 0, 0.2] }), swing(body, [0.03, 0.1, 0.07], 1.7), inStep(body, [0, 0, 0.1], { twice: true }),
    // Bow in hand it plays; bow straight out it stabs.
    pose(bowHand, { rest: [0, -1.5, 0], wind: [0, 1.3, 0, 0.3, 0.35, -0.75], strike: [0.35, 1.5, 0, -0.1, 0.1, 0.75], rise: [-0.9, 1.5, 0.2, 0.05, 0.95, -0.2], slam: [0.5, 1.4, 0, -0.1, -0.15, 0.5], hit: [0, 0.4, 0, 0.2, 0.2], guard: [0, 0, 0.6, -0.1, 0.4], death: [0, 0.9, 0, 0.35, 0, -0.1] }),
    (a) => {
      const k = Math.sin(a.time * 2.1 + Math.sin(a.time * 0.7) * 0.8) * (a.calm + a.go * 0.7);
      bowHand.position.x += k * 0.3;
      bowHand.position.y -= k * 0.05;
      press.position.y += Math.sin(Math.floor(a.time * 2.6) * 2.1) * 0.2 * (a.calm + a.go * 0.7);
      press.position.x += Math.sin(a.time * 22) * 0.02 * a.calm;
      const shut = Math.max(a.time % 4.7 < 0.18 ? 1 : 0, a.hit * 0.8, a.death > 0.6 ? 1 : 0);
      for (const lid of lids) lid.scale.x = Math.max(0.12, 1 - shut) * (1 + a.tense * 0.35);
    },
    pose(press, { hit: [0, 0, 0, -0.2, 0, 0.2], rise: [0, 0, 0, 0, 0.1, 0], death: [0, 0, 0, -0.35, -0.5, 0.1] }),
    pose(tail, { rise: [-0.2], slam: [0.1] }),
    // The neck goes first, with everything that was strung on it.
    pose(neck, { hit: [-0.12], death: [1.9, 0, 0.7, 0, 0.05, 0.1] }),
  ];
}, { size: 1.22, light: 1.35, rough: 0.45, metal: 0.05 });


/** It has stood at the side since the first dance. Somebody could still ask. */
export const wallflower = creature((rig) => {
  const base = rig.joint();
  const wall = rig.joint(base, 0, 0.12, 0.05);
  // Torn out of the ballroom, a little of everything it was made of.
  const torn = [[-0.78, 0], [0.8, 0], [0.84, 0.5], [0.72, 0.62], [0.8, 1.02], [0.6, 1.16], [0.56, 1.44], [0.26, 1.38], [0.1, 1.58], [-0.2, 1.5], [-0.34, 1.66], [-0.62, 1.56], [-0.6, 1.24], [-0.8, 1.12], [-0.74, 0.72], [-0.86, 0.54]];
  const paper = (x) => stripe[Math.floor((x + 3) / 0.17) % 2];
  const stripe = ['#8fd6b4', '#fff1cf'].map((c) => grade(c, c, 0, 1)());
  rig.put(wall, [
    part(slab(torn, 0.3, 0.03), '#b4573f', { ao: 0.25, vary: 0.2 }),
    // Wallpaper in strips, so that every stripe has a clean edge.
    ...Array.from({ length: 9 }, (_, i) => {
      const x = -0.68 + i * 0.17;
      const top = [1.5, 1.5, 1.52, 1.4, 1.46, 1.42, 1.3, 1.34, 0.98][i];
      const low = 0.42;
      return part(box(0.17, top - low, 0.05), i % 2 ? '#fff1cf' : '#7cc9a6', { p: [x, (top + low) / 2, 0.16], ao: 0.08 });
    }),
    part(box(1.56, 0.34, 0.07), '#a8583a', { p: [0, 0.2, 0.17] }), ...[-0.52, 0, 0.52].map((x) => part(box(0.38, 0.2, 0.05), '#cf7f4c', { p: [x, 0.2, 0.21], ao: 0 })),
    part(box(1.66, 0.09, 0.14), GOLD, { p: [0, 0.42, 0.2], ao: 0 }),
    // Bricks on the side nobody was meant to see.
    ...Array.from({ length: 11 }, (_, i) => part(box(0.36, 0.16, 0.08), ['#d9785a', '#c26048', '#e8967a'][i % 3], { p: [-0.5 + (i % 3) * 0.42 + (Math.floor(i / 3) % 2) * 0.16, 0.2 + Math.floor(i / 3) * 0.32, -0.17], ao: 0 })),
  ]);
  rig.put(base, [part(box(1.76, 0.16, 0.56), '#8a4630', { p: [0, 0.08, 0] }), part(box(1.8, 0.07, 0.6), '#d08a54', { p: [0, 0.16, 0], ao: 0 })]);
  const stem = rig.joint(wall, -0.02, 0.86, 0.16);
  const bloom = rig.joint(stem, 0, 0.06, 0.42);
  rig.span(stem, [0, 0, 0], bloom, [0, 0, 0], 0.27, 0.2, '#b52f78', { seg: 8 });
  rig.put(stem, [part(torus(0.27, 0.09, 9), '#8f2766', { p: [0, 0, 0.03], ao: 0 })]);
  rig.put(bloom, [part(turned([[-0.12, 0.2], [0, 0.31], [0.1, 0.3], [0.17, 0.16]], 10), belly('#c43a80', '#ffd37a', -0.02, 0.1), { r: [Math.PI / 2, 0, 0], ao: 0 })]);
  const petals = Array.from({ length: 12 }, (_, i) => {
    const j = rig.joint(bloom, 0, 0, 0.02);
    j.rotation.order = 'ZXY';
    const inner = i % 2;
    rig.put(j, [
      inner
        ? part(tube([[0, 0.28, 0], [0, 0.4, 0.07], [0, 0.52, 0.12], [0, 0.6, 0.24]], (t) => 0.07 - t * 0.025, { sides: 5, steps: 4 }), '#ffc0d8', { ao: 0 })
        : part(hull([[0.16, 0, 0.09, 0.08], [0.4, 0, 0.2, 0.09], [0.66, -0.02, 0.21, 0.08], [0.86, -0.07, 0.12, 0.06], [0.94, -0.1, 0.03, 0.03]], 6), (x, y, z) => grade('#ff9ac6', '#d22f80', 0.2, 0.95)(0, y), { r: [-Math.PI / 2, 0, 0], ao: 0 }),
      part(ico(inner ? 0.09 : 0.05, 0), '#fff0c0', { p: [0, inner ? 0.61 : 0.94, inner ? 0.26 : 0.1], ao: 0 }),
    ]);
    return { j, turn: (i / 12) * TAU, inner };
  });
  const face = rig.joint(bloom, 0, 0.02, 0.17);
  rig.put(face, [
    part(tube([[-0.08, -0.15, 0], [0, -0.11, 0.015], [0.08, -0.15, 0]], 0.022, { sides: 4, steps: 4 }), '#8f2050', { ao: 0 }),
    ...SIDES.map((s) => part(plate(disc(0.055, 6), 0.02), '#ff8f8f', { p: [s * 0.21, -0.08, -0.03], r: [0, s * 0.3, 0], ao: 0 })),
  ]);
  const pollen = Array.from({ length: 12 }, (_, i) => part(ico(0.06 + (i % 3) * 0.02, 0), i % 2 ? '#ffd37a' : '#ff9ac6', { p: [Math.sin(i * 0.52) * (0.5 + (i % 3) * 0.2), Math.cos(i * 0.9) * 0.25, Math.cos(i * 0.52) * (0.5 + (i % 3) * 0.2)], ao: 0 }));
  return [
    march(rig, { base, w: 1.7, d: 0.56, step: 0.42, rock: 0.1, turn: 0.22, bow: 0.4, jump: 0.2, fall: 'back' }),
    pose(wall, { rest: [-0.24] }),
    pose(stem, { draw: [-1.1, 0, 0, 0, 0.3, 0.05], loose: [0.05, 0, 0, 0, 0.04, 0.1], death: [-0.2] }),
    // It shuts, thinks better of it, and lets everything out at once.
    pose(bloom, { rest: [-0.42, 0, 0, 0, 0.06], wind: [0, 0, 0, 0, 0, -0.2], strike: [0.3, 0, 0, 0, 0, 0.4], draw: [0.1, 0, 0, 0, 0, 0.12], loose: [-0.25, 0, 0, 0, 0.1, 0.45, 0.22], hit: [0.3, 0.3, 0, 0, 0, -0.2], guard: [0.3, 0, 0, 0, 0, -0.26], death: [0.3, 0, 0.6, 0.1, -0.1, 0] }),
    swing(bloom, [0.06, 0.08, 0.1], 1.3), inStep(bloom, [0.1, 0, 0.12]), glance(bloom, { wide: 0.3, speed: 0.4 }),
    petals.map(({ j, turn, inner }, i) => (a) => {
      const shut = Math.max(a.tense, a.guard * 0.9, a.hit * 0.5);
      j.rotation.z -= turn;
      j.rotation.x += (inner ? 0.2 : 0.16) + shut * (inner ? 1.0 : 1.12) - a.burst * 0.45 + Math.sin(a.time * 1.6 - i * 1.1) * 0.1 * a.live - ease(a.death) * (0.75 + (i % 3) * 0.12);
    }),
    pose(face, { draw: [0, 0, 0, 0, 0, -0.06], wind: [0, 0, 0, 0, 0, -0.06] }),
    eyes(rig, face, [0.115, 0.04, 0.05], { look: 'sad', r: 0.1, color: '#ffe48a', socket: '#5a1440', turn: 0.12, tilt: -0.08 }),
    spray(rig, pollen, { at: [0, 0.9, 0.9], to: [0, 0.2, 0.5] }),
  ];
}, { size: 1.12, light: 1.3, rough: 0.85, throws: { tint: '#ff9ac6', spark: '#ffe9a0', size: 0.95, trail: 1, mouth: [1.1, 0.8], lands: 'spores' } });
