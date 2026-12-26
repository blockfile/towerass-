import {
  FLAT, SIDES, TAU, above, along, cloth, creature, cyl, disc, dodeca, eyes, fourLegs, grade, hop, hull, ico, inStep, lit, loft, manyLegs, part, plate, pose, remains, rough, shade, spray, stretch, swing, taper, torus, trail, tube, turned,
} from './kit.js';

/** Outline of its jaws, seen from above: as wide as they are long, a little square, `k` times as far out. */
const JAW = 18;
const jaw = (i, k = 1) => {
  const a = (i / JAW) * TAU;
  const soft = (n) => Math.sign(n) * Math.abs(n) ** 0.72;
  return [soft(Math.sin(a)) * 1.62 * k, 0.3 + soft(Math.cos(a)) * 1.66 * k];
};
const HINGE = -1.2;

/**
 * The wind of the whole desert goes in here. Hardly more than a mouth on four feet, and it has never been out: before it
 * does anything it draws breath, and the sand runs to it and the coals turn white. When it dies the lid falls shut.
 */
export const embermaw = creature((rig) => {
  const CRUST = '#54404c';
  const BONE = '#f7e6c4';
  const EMBER = '#ff7a2a';
  const body = rig.joint(null, 0, 0.92, -0.1);
  const layer = (y, k, dz = 0) => Array.from({ length: JAW }, (_, i) => { const [x, z] = jaw(i, k); return [x, y, z + dz]; });
  const crust = grade(shade(CRUST, 0.6), CRUST, -0.5, 0.35);
  const tooth = (i, k, y, long, wide, up, dz = 0) => {
    const [x, z] = jaw(i, k);
    return part(up ? taper(wide * 0.3, wide, long, wide * 0.3, wide * 0.8) : taper(wide, wide * 0.25, long, wide * 0.8, wide * 0.25), BONE, { p: [x, y + (up ? long / 2 : -long / 2), z + dz], r: [0, Math.atan2(x, z - 0.3), 0], ao: 0.12 });
  };

  // The lower jaw: a pan of coals with a lip of bone.
  rig.put(body, [
    part(rough(loft([layer(-0.5, 0.6), layer(-0.28, 0.88), layer(0.1, 1.0), layer(0.3, 0.98)]), 0.03, 5), crust),
    part(plate(layer(0, 0.88).map(([x, , z]) => [x, z]), 0.03), '#2a1018', { p: [0, 0.32, 0], r: FLAT, ao: 0 }),
    part(tube(layer(0.34, 0.97), 0.13, { sides: 6, steps: 34, closed: true }), grade(shade(BONE, 0.72), BONE, 0.24, 0.44)),
    ...[-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].map((i) => tooth((i + JAW) % JAW, 0.95, 0.38, i % 2 ? 0.52 : 0.36, i % 2 ? 0.34 : 0.28, true)),
  ]);
  // Coals: the dark ones on top.
  const bed = Array.from({ length: 30 }, (_, i) => {
    const [r, w] = [Math.sqrt((i + 0.6) / 30) * 0.8, i * 2.4];
    return [Math.sin(w) * r * 1.62, 0.3 + Math.cos(w) * r * 1.6, 0.19 + ((i * 0.37) % 1) * 0.12];
  });
  bed.forEach(([x, z, r], i) => {
    const g = rough(dodeca(r), 0.03, i);
    const o = { p: [x, 0.36 + (i % 3) * 0.03, z], r: [i, i * 2, 0], s: [1.1, 0.7, 1.1], ao: 0 };
    if (i % 3 === 2) rig.put(body, [part(g, '#3a2430', o)]);
    else rig.shine(body, [lit(g, i % 2 ? EMBER : '#ff9d3a', o)]);
  });
  // White hot: these only come up when it draws breath.
  const hot = rig.joint(body, 0, 0.42, 0.3);
  rig.shine(hot, bed.filter((_, i) => i % 3 === 0).map(([x, z, r], i) => lit(ico(r * 0.8, 0), '#ffe2a0', { p: [x * 0.86, 0.06, (z - 0.3) * 0.86], r: [i, i, 0], s: [1, 0.75, 1] })));

  // The upper jaw, hinged behind like the lid of a stove.
  const lid = rig.joint(body, 0, 0.42, HINGE);
  const dz = -HINGE;
  const dome = [layer(0.04, 1.03, dz), layer(0.34, 1.0, dz), layer(0.6, 0.76, dz), layer(0.72, 0.42, dz)];
  rig.put(lid, [
    // What shines between the plates of the crust.
    part(loft(dome.map((ring) => ring.map(([x, y, z]) => [x * 0.985, y - 0.03, z]))), '#e8642c', { ao: 0 }),
    part(plate(layer(0, 0.9, dz).map(([x, , z]) => [x, z]), 0.03), '#3a1420', { p: [0, 0.0, 0], r: FLAT, ao: 0 }),
    // Ribs of its palate.
    ...[0.75, 1.3, 1.85, 2.4].map((z, i) => part(tube([[-1.2 + i * 0.08, -0.02, z - 0.1], [0, -0.1, z + 0.12], [1.2 - i * 0.08, -0.02, z - 0.1]], 0.06, { sides: 4, steps: 6 }), '#7a2f38', { ao: 0 })),
    part(tube(layer(0.09, 1.03, dz), 0.135, { sides: 6, steps: 34, closed: true }), BONE),
    ...[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((i) => tooth((i + JAW) % JAW, 0.94, 0.0, i % 2 ? 0.34 : 0.46, 0.3, false, dz)),
  ]);
  for (let n = 0; n < dome.length - 1; n++) for (let i = 0; i < JAW; i += n > 1 ? 2 : 1) {
    const k = n > 1 ? 2 : 1;
    const next = (i + k) % JAW;
    const mid = (i + 1) % JAW;
    const face = k > 1 ? [dome[n][i], dome[n][mid], dome[n][next], dome[n + 1][next], dome[n + 1][mid], dome[n + 1][i]] : [dome[n][i], dome[n][next], dome[n + 1][next], dome[n + 1][i]];
    const c = face.reduce((m, p) => m.map((v, q) => v + p[q] / face.length), [0, 0, 0]);
    const out = [c[0] * 0.4, 1, (c[2] - 1.5) * 0.4].map((v) => (n === 0 ? v * [1.4, 0.3, 1.4][0] : v));
    const far = Math.hypot(...out);
    const skin = (shrink, up) => face.map((p) => p.map((v, q) => c[q] + (v - c[q]) * shrink + (out[q] / far) * up));
    rig.put(lid, [part(loft([skin(0.98, -0.02), skin(0.84, 0.09)]), shade(CRUST, 0.95 + ((i * 5 + n) % 4) * 0.08), { vary: 0.1 })]);
  }
  // The middle of the back stays in one piece, with a ridge of bone on it.
  rig.put(lid, [
    part(rough(loft([layer(0.7, 0.4, dz), layer(0.86, 0.32, dz)]), 0.03, 8), shade(CRUST, 1.08)),
    ...[[0.95, 0.4, 0.2], [1.35, 0.56, 0.24], [1.78, 0.44, 0.2]].map(([z, h, w]) => part(turned([[0, w], [h * 0.6, w * 0.6], [h, 0]], 5), grade(shade(BONE, 0.7), BONE, 0, 0.4), { p: [0, 0.82, z], r: [-0.35, 0, 0] })),
  ]);
  // Brows over its eyes, at the edge of the lid, where they see over the fire.
  const face = rig.joint(lid, 0, 0.26, 3.1);
  rig.put(face, SIDES.map((s) => part(hull([[-0.42, 0, 0.16, 0.12], [-0.1, 0.06, 0.32, 0.22], [0.12, 0.03, 0.28, 0.16], [0.22, -0.02, 0.14, 0.08]], 7), grade(shade(BONE, 0.75), BONE, 0, 0.3), { p: [s * 0.66, 0.2, 0.0], r: [0.1, 0, -s * 0.3] })));
  // The pins it turns on.
  rig.put(body, SIDES.map((s) => part(cyl(0.3, 0.3, 0.3, 9), BONE, { p: [s * 1.36, 0.36, HINGE + 0.12], r: [0, 0, Math.PI / 2] })));
  rig.put(body, [part(rough(hull([[-1.9, -0.12, 0.06, 0.06], [-1.6, -0.06, 0.24, 0.2], [-1.2, 0, 0.62, 0.36], [-0.9, 0, 0.8, 0.4]], 8), 0.03, 2), crust)]);

  const pillar = (s, front) => [
    part(rough(turned([[0, 0.46], [0.16, 0.45], [0.34, 0.36], [0.6, 0.38]], 8), 0.025, 3 + s + front), grade(shade(CRUST, 0.75), shade(CRUST, 1.1), 0, 0.5)),
    ...[-0.6, 0, 0.6].map((a) => part(dodeca(0.17), BONE, { p: [Math.sin(a) * 0.42, 0.12, Math.cos(a) * 0.42], s: [1, 0.85, 1.2] })),
  ];

  // Sand on its way in.
  const streaks = Array.from({ length: 12 }, (_, i) => {
    const j = rig.joint(null, 0, 0.5, 2);
    rig.hidden.add(j.userData.bone);
    rig.put(j, [part(turned([[-0.55, 0], [0.1, 0.075], [0.3, 0]], 4), i % 3 ? '#ffdca0' : '#fff4dc', { r: [-Math.PI / 2, 0, 0], ao: 0 })]);
    return { j, way: -1.25 + (i / 11) * 2.5, lag: (i * 0.618) % 1 };
  });
  const sparks = Array.from({ length: 16 }, (_, i) => lit(ico(0.09 + (i % 3) * 0.05, 0), i % 2 ? EMBER : '#ffd070', { p: [((i % 5) - 2) * 0.42, (i % 4) * 0.2, 0.2 + (i % 6) * 0.3] }));
  const ash = [
    part(rough(turned([[0, 1.0], [0.1, 0.84], [0.26, 0.46], [0.38, 0.12], [0.4, 0]], 11), 0.05, 4), grade('#8d8288', '#ddd4d0', 0, 0.35), { s: [1.25, 1, 0.8] }),
    ...Array.from({ length: 7 }, (_, i) => part(rough(dodeca(0.1), 0.03, i), i % 2 ? '#b9afb2' : '#6b5a62', { p: [Math.sin(i * 2.4) * 1.3, 0.05, Math.cos(i * 2.4) * 0.9] })),
  ];
  return [
    fourLegs(rig, { body, gait: 'amble', front: { hip: [1.12, -0.3, 0.95], foot: [1.28, 1.0] }, back: { hip: [1.0, -0.3, -0.75], foot: [1.16, -0.85] }, leg: [0.4, 0.38, 0.36], color: shade(CRUST, 0.9), shoe: pillar, step: 0.7, lift: 0.24, bend: [0.02, 0, 0.04, 1], rear: 0.62, push: 0.45, sink: 0.26, roll: 0.05, bob: 0.05, fall: 'none' }),
    pose(body, { rise: [-0.12, 0, 0, 0, 0.3], slam: [-0.2, 0, 0, 0, 0.12], strike: [-0.1], loose: [-0.1], crouch: [-0.12], death: [0, 0, 0.03, 0, -0.42, 0] }),
    // Shut is the exception.
    pose(lid, { rest: [-0.68], wind: [-0.5], strike: [0.62], rise: [-0.42], slam: [0.64], crouch: [-0.42], fly: [0.3], draw: [-0.52], loose: [-0.25], hit: [0.3], guard: [0.6], go: [0.06] }), swing(lid, [0.05], 1.6), inStep(lid, [0.06], { twice: true, lag: 0.8 }),
    (a) => {
      const k = Math.min(1, a.death / 0.62);
      const shut = k < 0.8 ? (k / 0.8) ** 2.2 : 1 - Math.sin(((k - 0.8) / 0.2) * Math.PI) * 0.12;
      lid.rotation.x += shut * 0.68;
      hot.scale.setScalar(Math.max(0.001, a.tense + a.burst * 0.5));
      hot.position.y += a.tense * 0.06;
      // Its breath: from far in front into the middle of the fire, for as long as it holds it.
      streaks.forEach(({ j, way, lag }) => {
        const t = (a.time * 1.7 + lag) % 1;
        const far = 1.1 + (1 - t) ** 1.4 * 2.6;
        const show = Math.min(1, a.tense * 1.4) * Math.sin(Math.min(1, t * 1.15) * Math.PI);
        j.position.set(Math.sin(way) * far, 0.35 + (1 - (far - 1.1) / 2.6) * 1.1, 0.3 + Math.cos(way) * far);
        j.rotation.set(0, way, 0);
        j.scale.setScalar(Math.max(0.001, show * 1.3));
      });
    },
    spray(rig, sparks, { at: [0, 1.5, 1.0], to: [0, 0.35, 1.3], light: true }),
    remains(rig, ash, { at: [0, 1.95], from: 0.42, till: 0.85 }),
    eyes(rig, face, [0.64, 0.02, 0.17], { look: 'angry', r: 0.23, color: '#ffd35a', socket: '#2a1018', turn: 0.15, tilt: -0.12 }),
  ];
}, { size: 1.06, light: 0.95, rough: 0.95, height: 2.9, throws: { tint: '#ff8a3a', spark: '#ffd9a0', size: 1.35, trail: 1.6, mouth: [1.6, 1.4] } });

const CREAM = '#fff0cf';
const TEAL = '#2f9c94';
const GOLD = '#f2b84a';
const CARPET = '#c8303c';

/**
 * A caravan pitched it for one night, in a place that breathed. It has kept its pegs, its ropes and its best carpet, and
 * it always has room for one more.
 */
export const hungryTent = creature((rig) => {
  const body = rig.joint(null, 0, 0.2, 0);
  const [PEAK, EAVE] = [1.62, 0.62];
  const DOOR = Math.PI / 6;
  // The roof hangs from the pole and is held out at six corners, one every sixth of a turn, with the door between two.
  const reach = (a) => (Math.round((a - DOOR) / DOOR) % 2 ? 1.0 : 1.2);
  const roof = (a0, a1, v0, v1, out = 1) => (u, v) => {
    const a = a0 + (a1 - a0) * u;
    const t = v0 + (v1 - v0) * v;
    const r = (0.07 + (reach(a) - 0.07) * t) * out;
    const y = EAVE + (reach(a) > 1.1 ? 0.12 : -0.02) * t + (PEAK - EAVE) * (1 - t) ** 1.55;
    return [Math.sin(a) * r, y, Math.cos(a) * r * 0.95];
  };
  const stripe = (i) => (i % 2 ? grade(shade(TEAL, 0.72), shade(TEAL, 1.12), EAVE, PEAK) : grade('#dcc094', CREAM, EAVE, PEAK));
  rig.put(body, [
    // Inside there is only dark.
    part(turned([[0, 0.92], [0.46, 0.9], [0.58, 0.8], [0.74, 0.5], [1.05, 0.2], [1.3, 0.04]], 12), '#2b1024', { ao: 0 }),
    ...Array.from({ length: 12 }, (_, i) => {
      const a = i * DOOR;
      const front = i === 0 || i === 11;
      return [
        part(cloth(roof(a, a + DOOR, 0, front ? 0.42 : 1), 1, front ? 2 : 4), stripe(i), { ao: 0 }),
        // Walls, but not where the door is.
        front ? null : part(cloth((u, v) => {
          const b = a + DOOR * u;
          const r = reach(b) * (0.9 + v * 0.1);
          return [Math.sin(b) * r, EAVE + (reach(b) > 1.1 ? 0.1 : -0.04) - v * (EAVE + 0.02 + (Math.round(u) + i) % 2 * 0.06), Math.cos(b) * r * 0.95];
        }, 1, 2), i % 2 ? '#1f6f70' : '#d8b684', { ao: 0.2 }),
      ];
    }).flat().filter(Boolean),
    part(cyl(0.06, 0.07, 0.5, 6), '#a8683a', { p: [0, PEAK + 0.12, 0] }),
    // Where something tried to leave by the back.
    part(plate(disc(0.24, 5), 0.05), CARPET, { p: [0.2, 0.98, -0.62], r: [Math.PI + 0.85, 0.2, 0.3], ao: 0 }),
  ]);
  const flag = rig.joint(body, 0, PEAK + 0.36, 0);
  rig.put(flag, [part(dodeca(0.11), GOLD), part(cloth((u, v) => [(0.5 - v) * 0.3 * (1 - u), Math.sin(u * 5) * 0.03, -u * 0.72], 3, 1), CARPET, { p: [0, 0.02, -0.06], r: [0, 0, 0.7], ao: 0 })]);
  // The front of the roof is the upper lip, and the pegs that were left over are the teeth.
  const lip = rig.joint(body, 0, 1.06, 0.4);
  const at = (f) => (u, v) => { const [x, y, z] = f(u, v); return [x, y - 1.06, z - 0.4]; };
  rig.put(lip, [
    part(cloth(at(roof(0, DOOR, 0.4, 1.04)), 1, 3), stripe(0), { ao: 0 }), part(cloth(at(roof(-DOOR, 0, 0.4, 1.04)), 1, 3), stripe(11), { ao: 0 }),
    ...[-0.46, -0.23, 0, 0.23, 0.46].map((x, i) => part(taper(0.13, 0.02, i % 2 ? 0.24 : 0.32, 0.09, 0.02), '#fff8e4', { p: [x, -0.5 + Math.abs(x) * 0.22 - (i % 2 ? 0.05 : 0.1), 0.6 + Math.abs(x) * 0.02], ao: 0 })),
    ...[-1, 1].map((s) => part(cyl(0.035, 0.035, 0.62, 5), GOLD, { p: [s * 0.3, -0.38, 0.62], r: [0, 0, s * (Math.PI / 2 - 0.22)], ao: 0 })),
  ]);
  // The carpet comes out of the door and lies on the ground by itself.
  const floor = rig.joint(null, 0, 0.07, 0.78);
  const rug = [0, 1, 2, 3].reduce((list, i) => [...list, rig.joint(list[i - 1] ?? floor, 0, 0, i ? 0.34 : 0)], []);
  rug.forEach((j, i) => rig.put(j, [
    part(taper(0.62, 0.62, 0.05, 0.36, 0.36), CARPET, { p: [0, 0, 0.17], ao: 0 }),
    ...SIDES.map((s) => part(taper(0.07, 0.07, 0.03, 0.36, 0.36), GOLD, { p: [s * 0.23, 0.03, 0.17], ao: 0 })),
    part(plate([[0, 0.13], [0.12, 0], [0, -0.13], [-0.12, 0]], 0.03), i % 2 ? CREAM : TEAL, { p: [0, 0.03, 0.17], r: FLAT, ao: 0 }),
    ...(i === 3 ? [-0.24, -0.08, 0.08, 0.24].map((x) => part(taper(0.09, 0.05, 0.04, 0.16, 0.16), CREAM, { p: [x, 0, 0.42], ao: 0 })) : []),
  ]));
  const sand = Array.from({ length: 12 }, (_, i) => part(rough(dodeca(0.1 + (i % 3) * 0.05), 0.03, i), i % 2 ? '#ffd9a0' : '#e0a468', { p: [((i % 5) - 2) * 0.3, (i % 3) * 0.16, 0.3 + (i % 4) * 0.35], ao: 0 }));
  return [
    manyLegs(rig, {
      body, ring: 6, hip: [1.14, EAVE + 0.06], foot: 1.72, leg: [0.045, 0.04, 0.045], color: '#ffe3ae', step: 0.5, lift: 0.3, bend: [0, -0.05, 0], bob: 0.06, rear: 0.1, push: 0.22, sink: 0.2, fall: 'none',
      // A peg, driven in at a slant.
      shoe: () => [part(taper(0.13, 0.05, 0.4, 0.13, 0.05), '#a8683a', { p: [0, 0.17, 0] }), part(taper(0.2, 0.2, 0.08, 0.2, 0.2), GOLD, { p: [0, 0.36, 0] })],
    }),
    pose(body, { rise: [-0.16, 0, 0, 0, 0.24, -0.1], slam: [0.12, 0, 0, 0, 0, 0.2], draw: [-0.06, 0, 0, 0, 0.12], loose: [0.12, 0, 0, 0, -0.1], death: [0, 0.3, 0, 0, -0.18] }), inStep(body, [0.03, 0, 0.07]),
    // It draws breath like any cloth in the wind.
    (a) => { const k = Math.sin(a.time * 1.9) * 0.025 * a.live; body.scale.x *= 1 + k; body.scale.z *= 1 + k; body.scale.y *= 1 - k * 1.2; },
    stretch(body, { draw: [0.14, 0.14], loose: [-0.06, -0.24], rise: [-0.04, 0.12], slam: [0.1, -0.26], guard: [0.05, -0.25], death: [0.22, -0.84] }),
    ...SIDES.flatMap((s) => [1, -1].map((f) => above(body, [s * 0.6, -0.08, f * 1.02], 0.03))),
    pose(lip, { rest: [-0.42], rise: [-0.75], slam: [0.62], draw: [0.36], loose: [-0.5], hit: [-0.4], guard: [0.4], death: [0.42] }), swing(lip, [0.07], 1.9), inStep(lip, [0.12], { twice: true }), above(lip, [0, -0.78, 0.6], 0.04),
    pose(floor, { rise: [0, 0, 0, 0, 0.12, -0.86], slam: [0, 0, 0, 0, 0, 0.75], draw: [0, 0, 0, 0, 0.12, -0.7], loose: [0, 0, 0, 0, 0, 0.3], guard: [0, 0, 0, 0, 0.05, -0.7], hit: [0, 0, 0, 0, 0, -0.3] }), stretch(floor, { rise: [-0.5], draw: [-0.4], guard: [-0.4] }),
    rug.map((j, i) => (a) => {
      // A wave runs along it; it is a tongue, after all.
      const w = Math.sin(a.time * 3.2 - i * 1.3) * (0.09 * a.calm + 0.14 * a.go) + (i === 3 ? -0.22 * a.live : 0);
      j.rotation.x += w * (i ? 1 : 0);
      j.position.y += i ? 0 : 0.05 * a.live;
      j.rotation.y += Math.sin(a.time * 1.7 - i) * 0.08 * a.live;
    }),
    pose(flag, { death: [0.4, 0, 1, 0.1, -0.2] }), swing(flag, [0, 0.4, 0], 4),
    eyes(rig, body, [0.3, 1.14, 0.38], { look: 'angry', r: 0.13, color: '#ffc04a', socket: '#2b1024', turn: 0.4, tilt: -0.72 }),
    spray(rig, sand, { at: [0, 0.4, 1.0], to: [0, 0.1, 0.9] }),
  ];
}, { size: 0.78, light: 1.45, rough: 0.9, height: 2.2, throws: { tint: '#ffcf8a', spark: '#fff0cf', size: 1.1, trail: 2, mouth: [0.7, 1.1] } });

const RED = '#e2402f';

/** It shows which way the desert is breathing. Until today it had never turned round to see who was there. */
export const turnedWindsock = creature((rig) => {
  const base = rig.joint();
  const mast = rig.joint(base, 0, 0.3, 0);
  const yoke = rig.joint(mast, 0, 1.62, 0);
  // The mast came out of the ground with the stone it stood in.
  rig.put(base, [part(rough(turned([[0, 0.4], [0.16, 0.5], [0.36, 0.42], [0.46, 0.2]], 8), 0.05, 7), grade('#8c6a5c', '#e8c49a', 0, 0.45))]);
  rig.put(mast, [
    part(cyl(0.065, 0.1, 1.7, 6), grade('#8a5434', '#e0a468', 0, 1.6), { p: [0, 0.78, 0] }),
    ...[0.5, 1.0].map((y) => part(cyl(0.105, 0.11, 0.16, 6), RED, { p: [0, y, 0] })),
  ]);
  rig.put(yoke, [part(dodeca(0.13), GOLD, { p: [0, 0.02, 0] })]);
  // Five stripes from the hoop to the tail; it narrows as it goes.
  const stops = [0.62, 0.22, -0.2, -0.62, -1.04, -1.46];
  const wide = [0.58, 0.55, 0.49, 0.42, 0.35, 0.27];
  const sock = stops.reduce((list, z, i) => [...list, rig.joint(list[i - 1] ?? yoke, 0, i ? 0 : 0.42, i ? z - stops[i - 1] : z)], []);
  const N = 11;
  const ring = (r, z) => Array.from({ length: N }, (_, k) => { const f = r * (k % 2 ? 0.94 : 1.02); return [Math.sin((k / N) * TAU) * f, Math.cos((k / N) * TAU) * f, z - stops[0]]; });
  const weigh = along(2, sock, stops.map((z) => z - stops[0]));
  rig.soft(sock[0], stops.slice(1).map((z, i) => {
    const mid = (z + stops[i]) / 2;
    return part(loft([ring(wide[i], stops[i]), ring((wide[i] + wide[i + 1]) / 2 + 0.02, mid), ring(wide[i + 1], z)], false), i % 2 ? grade('#d9bd98', '#fffaf0', -0.4, 0.4) : grade(shade(RED, 0.7), shade(RED, 1.08), -0.4, 0.4), { ao: 0 });
  }), weigh);
  // Hoop, bridle, and the throat of the desert at the end of it.
  rig.put(sock[0], [
    part(torus(0.6, 0.075, 12), GOLD, { p: [0, 0, 0.02] }),
    part(plate(disc(0.55, 11), 0.03), '#2b1024', { p: [0, 0, -0.1], ao: 0 }),
  ]);
  const ember = rig.joint(sock[0], 0, 0, -0.06);
  rig.shine(ember, [lit(plate(disc(0.26, 9), 0.03), '#ff8a2e'), lit(plate(disc(0.15, 7), 0.03), '#ffd070', { p: [0, 0, 0.02] })]);
  const tails = [-1, 0, 1].map((k) => {
    const j = rig.joint(sock[5], k * 0.14, 0, 0);
    rig.put(j, [part(cloth((u, v) => [(u - 0.5) * 0.17 + k * v * 0.14, Math.sin(v * 6 + k) * 0.05, -v * (0.62 - Math.abs(k) * 0.12)], 1, 4), k ? CREAM : RED, { ao: 0 })]);
    return j;
  });
  return [
    hop(rig, { base, far: 0.8, high: 0.34, squash: 0, pound: 0.3, lean: 0.2, rear: 0.12, w: 0.8, fall: 'side' }),
    pose(mast, { rest: [-0.08], draw: [-0.3], loose: [0.4], wind: [-0.35], strike: [0.6], crouch: [-0.35], fly: [0.75], hit: [-0.25], guard: [-0.2], death: [0, 0, 0.1] }), swing(mast, [0.02, 0, 0.03], 1.7),
    pose(yoke, { rest: [-0.2], draw: [-0.35], loose: [0.12], wind: [-0.3], strike: [0.2], crouch: [-0.2], fly: [-0.5], hit: [-0.3], guard: [0.5], death: [1.42, 0, 0] }), swing(yoke, [0.05, 0.16, 0.05], 1.5), inStep(yoke, [0.12, 0, 0], { lag: 1 }),
    // Full from the hoop to the tail, and then empty from the tail to the hoop.
    sock.map((j, i) => (a) => {
      if (!i) return void j.scale.multiplyScalar(1 + a.draw * 0.1 + a.loose * 0.12);
      const flap = Math.sin(a.time * 5.2 - i * 1.1) * 0.12 * a.live * (1 - a.tense);
      j.rotation.x += flap + 0.05 * a.go - 0.05 * a.calm - a.death * 0.1 + a.loose * 0.06 - a.fly * 0.05 + a.draw * 0.1;
      j.rotation.y += Math.sin(a.time * 2.3 - i * 0.8) * 0.13 * a.live * (1 - a.tense * 0.8);
      const full = i === 1 ? 1 + a.draw * 0.34 - a.loose * 0.28 : i === 2 ? 1 + a.draw * 0.14 - a.loose * 0.05 : 1 - a.draw * 0.06;
      j.scale.x *= full * (1 - (i === 1 ? a.death * 0.7 : 0));
      j.scale.y *= full;
    }),
    tails.map((j, i) => trail([j], { sway: [0.3, 0.2, 0], speed: 6 + i, lag: i })),
    pose(ember, { rest: [0, 0, 0, 0, 0, 0, -0.35], draw: [0, 0, 0, 0, 0, 0.02, 1.4], loose: [0, 0, 0, 0, 0, 0.1, 1.1], wind: [0, 0, 0, 0, 0, 0, 0.4] }),
    eyes(rig, sock[0], [0.3, 0.52, -0.16], { look: 'wide', r: 0.13, color: '#ffd878', socket: '#2b1024', turn: 0.35, tilt: -0.75 }),
  ];
}, { size: 1.02, light: 1.35, rough: 0.85, height: 2.7, throws: { tint: '#ff9a4a', spark: '#fff0cf', size: 1, trail: 1, mouth: [2.0, 0.9] } });
