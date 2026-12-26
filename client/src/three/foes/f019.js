import {
  FLAT, SIDES, TAU, above, box, creature, cyl, disc, eyes, glance, grade, hull, ico, inStep, lit, loft, manyLegs, part, plate, pose, rough, slab, spray, stretch, swing, taper, torus, trail, tube, turned,
} from './kit.js';

const WAX = '#f3b23e';
const HONEY = '#ffa928';
const CREAM = '#ffe9bf';
const DARK = '#4a2430';

/** A bee no bigger than a fist: gold, one dark stripe, two wings. */
const bee = () => [
  part(hull([[-0.17, 0, 0.03, 0.03], [-0.08, 0.01, 0.09, 0.08], [0.06, 0.01, 0.1, 0.09], [0.16, 0, 0.05, 0.05]], 6), WAX, { ao: 0.1 }),
  part(torus(0.09, 0.03, 6), DARK, { p: [0, 0.01, -0.02] }),
  ...SIDES.map((s) => part(plate([[0, 0], [s * 0.2, 0.06], [s * 0.22, -0.07], [s * 0.05, -0.09]], 0.015), '#ffffff', { p: [s * 0.04, 0.09, 0.02], r: [-Math.PI / 2 + 0.3, 0, 0], ao: 0 })),
];

/**
 * The mesa hums because it is lived in, and it moved because she did: the table mountain is the rest of her. The cells
 * are lit all the way up, and nine hundred daughters come and go.
 */
export const mesaQueen = creature((rig) => {
  const body = rig.joint(null, 0, 0.98, 0);
  const head = rig.joint(body, 0, 0.18, 1.16);
  const hill = rig.joint(body, 0, 0.02, -0.62);
  const middle = rig.joint(hill, 0, 0.62, 0);
  const table = rig.joint(middle, 0, 0.56, 0);

  // What is insect about her: a collar of fur, a narrow waist.
  rig.put(body, [
    part(hull([[-0.5, 0, 0.3, 0.3], [0, 0.08, 0.36, 0.34], [0.36, 0.14, 0.5, 0.46], [0.74, 0.14, 0.42, 0.4], [0.94, 0.12, 0.24, 0.24]], 9), grade(DARK, '#8a4636', -0.3, 0.4)),
    part(rough(torus(0.42, 0.2, 10), 0.05, 3), CREAM, { p: [0, 0.16, 0.72], s: [1.05, 1, 1] }),
  ]);
  rig.put(head, [
    part(hull([[-0.3, 0.02, 0.22, 0.22], [-0.05, 0.04, 0.42, 0.34], [0.22, 0, 0.4, 0.3], [0.46, -0.1, 0.22, 0.18], [0.56, -0.14, 0.1, 0.08]], 8), grade('#7a3a30', WAX, -0.2, 0.3)),
    part(plate([[-0.12, 0.1], [0.12, 0.1], [0.2, -0.12], [0, -0.26], [-0.2, -0.12]], 0.05), CREAM, { p: [0, 0.2, 0.3], r: [-1.05, 0, 0] }),
  ]);
  const jaws = SIDES.map((s) => {
    const j = rig.joint(head, s * 0.2, -0.12, 0.42);
    rig.put(j, [part(tube([[0, 0, 0], [s * 0.2, -0.02, 0.2], [s * 0.18, -0.06, 0.46], [-s * 0.04, -0.08, 0.6]], (t) => 0.1 - t * 0.075, { sides: 5, steps: 6 }), CREAM)]);
    return pose(j, { tense: [0, s * 0.55, 0], burst: [0, -s * 0.2, 0], hit: [0, s * 0.4, 0], death: [0, s * 0.5, 0] });
  });
  const feelers = SIDES.map((s) => {
    const a = rig.joint(head, s * 0.16, 0.3, 0.1);
    const b = rig.joint(a, s * 0.34, 0.52, 0.1);
    rig.put(a, [part(tube([[0, 0, 0], [s * 0.2, 0.3, 0], [s * 0.34, 0.52, 0.1]], 0.055, { sides: 5, steps: 3 }), DARK)]);
    rig.put(b, [part(tube([[0, 0, 0], [s * 0.14, 0.06, 0.3], [s * 0.18, -0.02, 0.62]], (t) => 0.05 + t * 0.03, { sides: 5, steps: 4 }), WAX)]);
    return [trail([a, b], { sway: [0.08, 0, 0.08], speed: 2.3, lag: 1 + s * 0.4, drag: -0.15, whip: [0.4, 0, 0] })];
  });
  const wings = SIDES.map((s) => {
    const j = rig.joint(body, s * 0.3, 0.52, 0.52);
    for (const [l, w, turn, y] of [[1.35, 0.3, 0.42, 0.05], [0.95, 0.24, 0.95, 0]]) rig.put(j, [part(slab([[0, 0], [l * 0.35, w * 0.8], [l * 0.8, w], [l, w * 0.2], [l * 0.8, -w * 0.5], [l * 0.3, -w * 0.4]].map(([x, z]) => [s * x, z]), 0.04, 0.01), grade('#e8f0ff', '#ffffff', 0, 1), { p: [0, y, 0], r: [-Math.PI / 2, 0, -s * turn], ao: 0 })]);
    return [pose(j, { rest: [0, 0, s * 0.28], tense: [0, 0, s * 0.5], burst: [0, 0, -s * 0.35], fly: [0, 0, s * 0.6], death: [0, 0, -s * 0.4] }), (a) => { j.rotation.z += Math.sin(a.time * 38 + s) * (0.03 + 0.12 * Math.max(a.tense, a.fly)) * a.live; }];
  });

  // The mountain: three steps of layered rock, not quite round, flat on top.
  const N = 11;
  const rock = (y0, y1, r0, r1, seed, bands) => {
    const all = bands.reduce((sum, [, h]) => sum + h, 0);
    const wide = (k, y) => (r0 + ((r1 - r0) * (y - y0)) / (y1 - y0)) * (0.87 + ((k * 7 + seed) % 5) * 0.065);
    let low = y0;
    return bands.map(([c, h], b) => {
      const from = low;
      low += ((y1 - y0) * h) / all;
      const to = low;
      const ring = (y, out) => Array.from({ length: N }, (_, k) => [Math.sin((k / N) * TAU) * (wide(k, y) + out), y, Math.cos((k / N) * TAU) * (wide(k, y) + out) * 1.04]);
      const lip = b % 2 ? 0.05 : -0.02;
      return part(loft([ring(from, lip), ring(to, lip)]), c, { ao: 0.12, vary: 0.07 });
    });
  };
  const [RUST, SAND, CLAY, WINE] = ['#d4552e', '#ffdfa8', '#f08a48', '#a33a34'];
  rig.put(hill, rock(-0.38, 0.6, 1.52, 1.16, 1, [[WINE, 1.2], [SAND, 0.5], [RUST, 2.4], [CLAY, 1]]));
  rig.put(middle, rock(0, 0.54, 1.12, 1.06, 1, [[RUST, 2], [SAND, 0.7], [WINE, 1.6]]));
  rig.put(table, rock(0, 0.44, 1.04, 1.06, 1, [[RUST, 1.8], [CLAY, 0.8], [SAND, 0.9]]));
  // Comb on the table, where the sky sees it: three in five are lit.
  const HEX = 0.215;
  const cells = [];
  for (let q = -2; q <= 2; q++) for (let p = -2; p <= 2; p++) {
    if (Math.abs(q + p) > 2) continue;
    cells.push([HEX * 1.78 * (p + q / 2), HEX * 1.55 * q]);
  }
  rig.put(table, cells.flatMap(([x, z], i) => [
    part(cyl(HEX, HEX * 1.02, 0.12, 6), i % 5 === 1 ? CREAM : WAX, { p: [x, 0.49, z], ao: 0 }),
    i % 5 === 1 ? null : part(cyl(HEX * 0.72, HEX * 0.72, 0.03, 6), i % 5 === 3 ? DARK : '#b8541c', { p: [x, 0.55, z], ao: 0 }),
  ]).filter(Boolean));
  rig.shine(table, cells.filter((_, i) => i % 5 !== 1 && i % 5 !== 3).map(([x, z]) => lit(cyl(HEX * 0.62, HEX * 0.62, 0.03, 6), HONEY, { p: [x, 0.565, z] })));
  // Windows down the cliffs, and the light that shows when the storeys come apart.
  const window = (a, y, r) => lit(plate(disc(0.12, 6), 0.05), HONEY, { p: [Math.sin(a) * r, y, Math.cos(a) * r * 1.04], r: [0, a, 0] });
  rig.put(hill, [0.6, 1.5, 2.5, 3.5, 4.5, 5.6].map((a) => part(plate(disc(0.18, 6), 0.05), DARK, { p: [Math.sin(a) * 1.33, 0.06, Math.cos(a) * 1.38], r: [0, a, 0], ao: 0 })));
  rig.shine(hill, [...[0.6, 1.5, 2.5, 3.5, 4.5, 5.6].map((a) => window(a, 0.06, 1.355)), lit(cyl(0.95, 0.95, 0.5, 11), '#ff9a20', { p: [0, 0.4, 0] })]);
  rig.shine(middle, [lit(cyl(0.88, 0.88, 0.5, 11), '#ff9a20', { p: [0, 0.36, 0] })]);

  const daughters = Array.from({ length: 7 }, (_, i) => {
    const hub = rig.joint(null, 0, 2.5 + (i % 3) * 0.22, -0.5);
    const one = rig.joint(hub, 0, 0, 1.0 + (i % 2) * 0.35);
    rig.put(one, bee());
    return [
      (a) => { hub.rotation.y += i * 0.9 + a.time * (0.9 + (i % 3) * 0.2) * a.live; one.rotation.y += Math.PI / 2; one.rotation.z += Math.sin(a.time * 30 + i) * 0.12 * a.live; },
      swing(one, [0.1, 0, 0, 0, 0.12], 3.1, i * 1.3),
      pose(one, { draw: [0, 0, 0, 0, 0.35, -0.6], loose: [0, -Math.PI / 2, 0, 0, -0.7, 1.1, 0.4], fly: [0, 0, 0, 0, 0.3, 0.2], death: [0.5, 0, 2.6, 0, -2.42 - (i % 3) * 0.22, 0.4 + (i % 4) * 0.2] }),
    ];
  });

  return [
    manyLegs(rig, {
      body, hips: [[0.4, 0.02, 0.62], [0.62, -0.1, 0.1], [0.72, -0.16, -0.62]], foot: [0.86, 1.65], leg: [0.17, 0.15, 0.06], color: '#8a4636', shin: WAX, step: 0.7, lift: 0.26, bend: [0.16, 0.5, 0], bob: 0.05, rear: 0.12, push: 0.3, sink: 0.42, fall: 'none',
      shoe: () => [part(taper(0.13, 0.2, 0.12, 0.13, 0.24), DARK, { p: [0, 0.06, 0.03] })],
    }),
    pose(body, { death: [0.06, 0, 0.05, 0, -0.52] }),
    pose(head, { rest: [0.05, 0, 0, 0, 0.04, 0.12, 0.28], wind: [-0.3], strike: [0.4], draw: [-0.35, 0, 0, 0, 0.1], loose: [0.4], crouch: [-0.3], hit: [-0.2], guard: [0.1], death: [0.05, 0.4, 0.1, 0, 0.22] }), glance(head, { wide: 0.22, speed: 0.6 }), inStep(head, [0.05], { twice: true }), above(head, [0, -0.2, 0.9], 0.12),
    jaws, feelers, wings,
    // It hums before it lets go: the storeys lift off each other, and come down as one. For a leap they are pressed
    // into each other first, and only part in the air.
    pose(middle, { tense: [0.03, 0.12, 0, 0, 0.34], rise: [0, 0, 0, 0, 0.04], burst: [0, 0, 0, 0, -0.03], crouch: [-0.03, -0.12, 0, 0, -0.76], fly: [0.04, 0.2, 0, 0, 0.45], death: [0.2, 0.5, 0.34, -0.72, -0.44, -0.2] }),
    pose(table, { tense: [0.05, -0.3, 0.03, 0, 0.42], burst: [0, 0, 0, 0, -0.04], crouch: [-0.05, 0.3, -0.03, 0, -0.84], fly: [0.06, -0.45, 0.04, 0, 0.55], death: [0.55, 0.3, -0.6, 1.6, -0.52, 1.1] }),
    (a) => { const k = Math.sin(a.time * 24) * 0.012 * (a.calm + a.tense * 1.6); middle.position.y += k + (Math.sin(a.time * 1.6) * 0.03 + 0.03) * a.calm; table.position.y -= k - (Math.sin(a.time * 1.6 - 0.6) * 0.04 + 0.04) * a.calm; },
    pose(hill, { go: [0.03] }), inStep(hill, [0, 0, 0.05]), stretch(hill, { crouch: [0.1, -0.18], fly: [-0.1, 0.12], burst: [0.05, -0.08], death: [0.08, -0.2] }),
    daughters,
    eyes(rig, head, [0.3, 0.16, 0.16], { look: 'wide', r: 0.17, color: '#ffc04a', socket: DARK, turn: 0.75, tilt: -0.5 }),
    spray(rig, Array.from({ length: 16 }, (_, i) => part(ico(0.1 + (i % 3) * 0.04, 0), i % 2 ? '#ee9550' : CREAM, { p: [Math.sin(i * 0.393) * 1.7, (i % 3) * 0.14, Math.cos(i * 0.393) * 1.7], ao: 0 })), { at: [0, 0.4, -0.5], to: [0, 0.3, 0], heavy: true }),
  ];
}, { size: 1.02, light: 1.3, rough: 0.8, height: 3, throws: { tint: '#ffb63a', spark: '#fff0c0', size: 1, trail: 2, mouth: [2.4, 0.8] } });

/** Last to be laid and late to hatch. Until then she wears her cell, and shuts the lid when she is cross. */
export const nineHundredth = creature((rig) => {
  const body = rig.joint(null, 0, 0.74, 0);
  const cell = rig.joint(body, 0, 0.06, 0);
  // Six walls of wax: three hang on each side, and the lid from the ridge in front.
  const [R, L] = [0.66, 1.25];
  const halves = SIDES.map((s) => {
    const half = rig.joint(cell, 0, -R * 0.8, 0);
    const wall = (deg, color) => {
      const a = (s * deg * Math.PI) / 180;
      return part(box(R * 1.03, 0.1, L), color, { p: [Math.sin(a) * R * 0.87, Math.cos(a) * R * 0.87 + R * 0.8, -0.1], r: [0, 0, -a], ao: 0 });
    };
    rig.put(half, [
      wall(30, '#ffc552'), wall(90, '#ea9a30'), wall(150, '#a8581e'),
      part(torus(R, 0.1, 3, Math.PI), CREAM, { p: [0, R * 0.8, L / 2 - 0.1], r: [0, 0, -s * Math.PI / 2], ao: 0 }),
      part(torus(R, 0.075, 3, Math.PI), CREAM, { p: [0, R * 0.8, -L / 2 - 0.08], r: [0, 0, -s * Math.PI / 2], ao: 0 }),
      // What ran over when it was sealed.
      ...[[34, 0.1, 0.42], [62, 0.28, 0.24]].map(([deg, z, l]) => {
        const a = (s * deg * Math.PI) / 180;
        return part(hull([[-l, 0, 0.05, 0.04], [0, 0, 0.09, 0.06], [l * 0.5, 0, 0.12, 0.07], [l * 0.75, 0, 0.05, 0.04]], 6), '#ff8a1c', { p: [Math.sin(a) * R * 0.93, Math.cos(a) * R * 0.93 + R * 0.8, z], r: [0, 0, -a], ao: 0 });
      }),
    ]);
    if (s > 0) rig.put(half, [part(plate(disc(R * 0.95, 6), 0.1), '#ffd98a', { p: [0, R * 0.8, -L / 2 - 0.06], ao: 0 }), part(plate(disc(R * 0.5, 6), 0.1), '#ea9a30', { p: [0, R * 0.8, -L / 2 - 0.1], ao: 0 })]);
    return pose(half, { death: [0, 0, -s * 0.72, s * 0.3, 0.12, 0] });
  });
  const lid = rig.joint(cell, 0, R * 0.98, L / 2 - 0.08);
  rig.put(lid, [part(plate(disc(R * 0.98, 6), 0.1), CREAM, { p: [0, -R, 0], ao: 0 }), part(plate(disc(R * 0.62, 6), 0.06), WAX, { p: [0, -R, 0.07], ao: 0 }), part(plate(disc(R * 0.3, 6), 0.06), CREAM, { p: [0, -R, 0.1], ao: 0 })]);

  // The grub, in rings that slide into each other.
  const rings = [[0.1, 0.44], [0.4, 0.46]].map(([z, r], i) => {
    const j = rig.joint(body, 0, 0.02, z);
    rig.put(j, [part(hull([[-0.3, 0, r * 0.8, r * 0.8], [-0.06, 0, r, r], [0.12, 0, r, r], [0.26, 0, r * 0.82, r * 0.82]], 9), grade('#e8b98a', '#fff3da', -r, r), { ao: 0 }), part(torus(r * 0.86, 0.045, 9), '#e3a578', { p: [0, 0, 0.24] })]);
    return j;
  });
  const head = rig.joint(body, 0, 0.06, 0.74);
  rig.put(head, [
    part(hull([[-0.3, 0, 0.36, 0.36], [-0.08, 0.03, 0.5, 0.48], [0.16, 0.02, 0.48, 0.45], [0.34, -0.03, 0.32, 0.3], [0.42, -0.06, 0.14, 0.13]], 10), grade('#efc49a', '#fff8e8', -0.45, 0.4), { ao: 0 }),
    ...SIDES.map((s) => part(ico(0.09, 0), '#ff9a86', { p: [s * 0.34, -0.1, 0.27], s: [1, 0.7, 0.6], ao: 0 })),
    ...SIDES.map((s) => part(taper(0.03, 0.1, 0.2, 0.03, 0.08), '#d8642a', { p: [s * 0.09, -0.2, 0.4], r: [1.9, 0, s * 0.3], ao: 0 })),
    // A tuft that will be fur one day.
    ...[-0.35, 0, 0.35].map((a) => part(tube([[a * 0.2, 0.44, 0.02], [a * 0.4, 0.62, -0.02], [a * 0.75, 0.66, 0.1]], (t) => 0.05 * (1 - t * 0.7), { sides: 4, steps: 3 }), '#d8642a')),
  ]);

  return [
    manyLegs(rig, {
      body, hips: [[0.34, -0.42, 0.36], [0.4, -0.42, -0.06], [0.34, -0.42, -0.48]], foot: [0.26, 1.3], leg: [0.11, 0.1, 0.06], color: '#d8642a', shin: '#7a3a30', step: 0.42, lift: 0.16, bend: [0.12, 0.12, 0], bob: 0.05, rear: 0.2, push: 0.3, sink: 0.16, fall: 'none',
    }),
    pose(body, { death: [0, 0, 0, 0, -0.52] }), pose(cell, { rest: [-0.12], death: [0.12] }), inStep(cell, [0, 0, 0.07]), swing(cell, [0, 0, 0.02], 2.4), above(cell, [0, -R, -L / 2 - 0.1], 0.1), above(cell, [0, -R, L / 2], 0.1),
    halves,
    // Shut for the blow, and then all of her at once.
    pose(lid, { rest: [-2.25], tense: [2.25], burst: [-0.35], guard: [2.2], crouch: [0], fly: [2.6], hit: [0.6], death: [0.7, 0, 0.3, 0, -0.5, 0.9] }), swing(lid, [0.05], 3), inStep(lid, [0.16], { twice: true }),
    [...rings, head].map((j, i) => [
      pose(j, { rest: [-0.1], tense: [0, 0, 0, 0, 0, -0.12 - i * 0.24], strike: [0.1 + i * 0.14, 0, 0, 0, 0.12 - i * 0.06, 0.16 + i * 0.4], slam: [0.1 + i * 0.14, 0, 0, 0, 0.1 - i * 0.05, 0.16 + i * 0.36], loose: [0, 0, 0, 0, 0, 0.1 + i * 0.3], fly: [0, 0, 0, 0, 0, -0.3 - i * 0.26], guard: [0, 0, 0, 0, 0, -0.12 - i * 0.28], hit: [0, 0, 0, 0, 0, -i * 0.15], death: [0.1, 0, i * 0.15, i * 0.06, -0.05, i * 0.22] }),
      (a) => { j.scale.z *= 1 + (i < 2 ? 0.5 : 0) * Math.max(a.strike, a.slam); },
      swing(j, [0.03, 0.06, 0.05, 0, 0.02], 2.6, i * 0.9), inStep(j, [0, 0.1, 0, 0, 0, 0.05], { lag: i }),
    ]),
    glance(head, { wide: 0.3, jerky: true }),
    eyes(rig, head, [0.21, 0.15, 0.33], { look: 'round', r: 0.13, color: '#ffe08a', socket: '#3a1c28', turn: 0.45, tilt: -0.4 }),
  ];
}, { size: 1, light: 1.25, rough: 0.55, height: 1.75 });

/** A pipe as wide as `r`, ribbed like a cactus, open at the top, with a mouth cut into it to speak through. */
const reed = (r, h, low, high, flower) => {
  const n = r > 0.3 ? 14 : 10;
  const ring = (y, k) => Array.from({ length: n }, (_, i) => [Math.sin((i / n) * TAU) * r * k * (i % 2 ? 0.82 : 1), y, Math.cos((i / n) * TAU) * r * k * (i % 2 ? 0.82 : 1)]);
  return [
    part(loft([ring(0, 0.86), ring(h * 0.3, 1), ring(h - 0.12, 1), ring(h, 1.12)]), grade(low, high, 0, h), { ao: 0 }),
    part(torus(r * 0.98, 0.055, r > 0.3 ? 9 : 6), '#fff0c4', { p: [0, h, 0], r: FLAT, ao: 0 }),
    part(plate(disc(r * 0.95, 8), 0.02), '#17342c', { p: [0, h + 0.03, 0], r: FLAT, ao: 0 }),
    ...(flower ? [0, 1, 2, 3].map((i) => part(plate([[-0.03, 0], [0.03, 0], [0.09, 0.16], [0, 0.25], [-0.09, 0.16]], 0.03), i % 2 ? '#ff5a94' : '#ff86b0', { p: [Math.sin(flower) * r, h + 0.05, Math.cos(flower) * r], r: [-0.9, i * 1.571, 0], ao: 0 })) : []),
  ];
};

/** Hollow all the way down. When the wind is wrong it hums, and lately it hums when somebody comes. */
export const organCactus = creature((rig) => {
  const body = rig.joint(null, 0, 0.42, 0);
  rig.put(body, [part(rough(turned([[-0.22, 0.5], [-0.04, 0.72], [0.14, 0.66], [0.26, 0.34]], 10), 0.04, 5), grade('#8a5a3a', '#e8b878', -0.2, 0.25))]);
  const spine = (p, r) => part(taper(0.015, 0.075, 0.24, 0.015, 0.075), '#fff0c4', { p, r, ao: 0 });
  const GREEN = '#3f8f6c';
  // The trunk has a face; behind it stand the short stops.
  const pipes = [
    [0, 0.02, 0.36, 1.9, 0], [-0.42, -0.36, 0.21, 1.42, 0], [0.06, -0.6, 0.21, 1.12, 0], [0.48, -0.32, 0.2, 0.92, 2.6], [-0.42, 0.4, 0.16, 0.42, 0], [0.44, 0.36, 0.17, 0.52, 0.4],
  ].map(([x, z, r, h, flower], i) => {
    const j = rig.joint(body, x, 0.02, z);
    rig.put(j, reed(r, h, GREEN, i % 2 ? '#a4dc94' : '#cdeea2', flower));
    if (i) rig.put(j, [part(taper(r * 1.1, r * 0.7, 0.13, 0.05, 0.05), '#17342c', { p: [0, h * 0.62, r * 0.97], ao: 0 }), part(taper(r * 1.3, r * 1.3, 0.05, 0.08, 0.08), '#fff0c4', { p: [0, h * 0.62 + 0.08, r * 0.96], ao: 0 })]);
    return [
      pose(j, {
        tense: [-z * 0.2, 0, x * 0.2, 0, i ? 0.34 : 0.22], burst: [z * 0.7 + (i ? 0 : 0.12), 0, -x * 0.7, 0, -0.14], guard: [-z * 0.3, 0, x * 0.3, 0, -0.1], hit: [z * 0.3, 0, -x * 0.3],
        rest: i ? undefined : [-0.3], death: [z * 2.6 + (i ? 0 : 1.7), x * 0.3, -x * 2.9, x * 0.35, -0.12, z * 0.35],
      }),
      // A tune for the stops, over and over.
      (a) => { j.position.y += (Math.max(0, Math.sin(a.time * 3.4 - i * 2.1)) ** 2) * (i ? 0.2 : 0.05) * a.calm + Math.max(0, Math.sin((a.turns ?? 0) * TAU * 2 - i * 2.1)) * 0.12 * a.go; },
      inStep(j, [0, 0, 0.05], { lag: i * 0.5 }),
    ];
  });
  const tall = rig.joints.find((j) => j.parent === body && j.position.z === 0.02);
  rig.put(tall, [
    part(tube([[-0.16, 1.12, 0.32], [0, 1.05, 0.38], [0.16, 1.12, 0.32]], 0.055, { sides: 4, steps: 4 }), '#fff0c4', { ao: 0 }), part(plate(disc(0.14, 7, 0.8), 0.04), '#17342c', { p: [0, 0.95, 0.35], ao: 0 }),
    ...[[0.36, 1.7, 1.1], [0.34, 1.0, 1.35], [0.36, 0.45, 1.3]].flatMap(([x, y, a], i) => SIDES.map((s) => spine([s * (x + 0.06), y + (s > 0 ? 0 : 0.12), i % 2 ? 0.08 : -0.05], [0, 0, -s * a]))),
  ]);
  // Two arms like any cactus has, each a pipe with a bell on its end.
  const arms = [[-1, 0.98, 0.98], [1, 0.62, 0.8]].map(([s, y, up]) => {
    const j = rig.joint(tall, s * 0.24, y, 0);
    rig.put(j, [
      part(tube([[0, 0, 0], [s * 0.32, -0.02, 0.02], [s * 0.62, 0.1, 0.05], [s * 0.72, 0.42, 0.06], [s * 0.7, up, 0.04]], (t) => (t > 0.86 ? 0.19 + (t - 0.86) * 0.7 : 0.2 - t * 0.02), { sides: 8, steps: 9 }), grade(GREEN, '#bfe89c', -0.1, up), { ao: 0 }),
      part(torus(0.28, 0.055, 8), '#fff0c4', { p: [s * 0.7, up, 0.04], r: FLAT, ao: 0 }), part(plate(disc(0.27, 8), 0.02), '#17342c', { p: [s * 0.7, up + 0.03, 0.04], r: FLAT, ao: 0 }),
      spine([s * 0.96, 0.34, 0.05], [0, 0, -s * 1.3]), spine([s * 0.7, 0.4, 0.3], [1.3, 0, 0]), spine([s * 0.5, -0.12, 0.05], [0, 0, -s * 2.4]),
    ]);
    if (s < 0) rig.put(j, [0, 1, 2, 3, 4].map((i) => part(plate([[-0.04, 0], [0.04, 0], [0.12, 0.2], [0, 0.3], [-0.12, 0.2]], 0.03), i % 2 ? '#ff5a94' : '#ff86b0', { p: [-0.86, up + 0.06, 0.16], r: [-0.9, i * 1.257, 0], ao: 0 })));
    return [
      pose(j, { tense: [-0.3, 0, s * 0.3, 0, 0.08], wind: [-0.9, 0, s * 0.2, 0, 0.1], rise: [-0.5, 0, s * 0.5, 0, 0.12], strike: [1.5, -s * 0.5, 0], slam: [0.6, 0, -s * 0.8], loose: [0.5, 0, -s * 0.6], guard: [0.5, -s * 0.8, 0], hit: [0, 0, -s * 0.3], death: [0, 0, -s * 0.5] }),
      swing(j, [0.05, 0, 0.06], 1.7, s), inStep(j, [0.2, 0, 0], { lag: s > 0 ? 0 : Math.PI }), above(j, [s * 0.7, up, 0.04], 0.36),
    ];
  });
  const needles = Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * TAU;
    return part(taper(0.012, 0.07, 0.5, 0.012, 0.07), i % 3 ? '#fff0c4' : '#ff86b0', { p: [Math.sin(a) * 1.3, (i % 3) * 0.2, Math.cos(a) * 1.3], r: [Math.PI / 2, 0, -a], ao: 0 });
  });
  return [
    manyLegs(rig, { body, ring: 6, hip: [0.5, -0.02], foot: 0.92, leg: [0.14, 0.11, 0.05], color: '#a8703f', shin: '#d8a468', step: 0.34, lift: 0.12, bend: [0.1, 0.16, 0], bob: 0.04, rear: 0.2, push: 0.24, sink: 0.1, fall: 'none' }),
    pose(body, { rise: [0, 0, 0, 0, 0.1], death: [0, 0, 0, 0, -0.2] }), inStep(body, [0, 0, 0.08]), above(body, [0, -0.1, 0.72], 0.06),
    pipes, arms,
    eyes(rig, tall, [0.17, 1.4, 0.33], { look: 'sad', r: 0.12, color: '#fff2a0', socket: '#17342c', turn: 0.4, tilt: -0.1 }),
    spray(rig, needles, { at: [0, 0.8, 0], to: [0, 0, 0], light: false }),
  ];
}, { size: 1, light: 1.3, rough: 0.8, height: 2.5, throws: { tint: '#ff86b0', spark: '#fff0c4', size: 0.9, trail: 1, mouth: [1.4, 0.5] } });
