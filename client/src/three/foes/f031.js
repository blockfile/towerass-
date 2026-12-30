import {
  SIDES, TAU, above, along, coat, cone, creature, disc, eyes, fourLegs, glance, grade, hop, hull, ico, inStep, lit, octa, part, plate, pose, rough, slab, spray, stretch, swing, taper, trail, tube, turned,
} from './kit.js';

const SNOW = '#fff8ec';
const SHADE = '#8d9fd4';
const RIME = '#8fdcf4';
const FROST = '#eefcff';
const WARM = '#ff9a3a';

/** A blade of ice from the origin up, `long` high, leaning back by `back` and out by `out`. */
const shard = ([x, y, z], long, r, back, out = 0, colors = ['#4aa6d8', FROST]) => part(cone(r, long, 4).translate(0, long * 0.46, 0), grade(colors[0], colors[1], y, y + long * 0.75), { p: [x, y, z], r: [-back, 0, -out], s: [1, 1, 0.8], ao: 0 });
const icicle = (from, to, r, colors = [FROST, '#5fc4ee']) => part(tube([from, from.map((n, i) => (n + to[i]) / 2 + (i === 2 ? 0.05 : 0)), to], (t) => r * (1 - t) ** 0.8 + 0.006, { sides: 5, steps: 5 }), grade(colors[1], colors[0], to[1], from[1]), { ao: 0 });

/** Of what was made last: it stays on the ground while the body sinks onto it. */
const onGround = (rig, mover) => {
  rig.stay.push(rig.joints.at(-1));
  return mover;
};

/**
 * An ermine that grew all winter, and winter has been long. The wind blew at it so steadily that the rime stands off its
 * back like feathers. What glows in its throat is the last name it swallowed, not quite cold yet.
 */
export const rimefang = creature((rig) => {
  const body = rig.joint(null, 0, 1.1, -0.8);
  const waist = rig.joint(body, 0, 0.36, 0.74);
  const chest = rig.joint(body, 0, 0.04, 1.42);
  const neck = rig.joint(chest, 0, 0.26, 0.26);
  const head = rig.joint(neck, 0, 0.62, 0.46);
  const jaw = rig.joint(head, 0, -0.14, 0.02);
  const fur = coat(SHADE, '#e3e6f4', SNOW, -0.5, 0.55);

  rig.soft(body, [part(rough(hull([[-0.5, 0, 0.2, 0.22], [-0.28, 0.06, 0.48, 0.48], [0.1, 0.16, 0.56, 0.52], [0.5, 0.3, 0.5, 0.45], [0.9, 0.32, 0.48, 0.45], [1.25, 0.16, 0.55, 0.54], [1.6, 0.08, 0.52, 0.55], [1.86, 0.12, 0.28, 0.36]], 9), 0.02, 4), fur)], along(2, [body, waist, chest], [0.1, 0.74, 1.35]));
  rig.put(body, SIDES.map((s) => part(rough(ico(0.44, 1), 0.02, 7), fur, { p: [s * 0.34, -0.14, 0.02], s: [0.6, 1.05, 1.15] })));
  rig.put(chest, SIDES.map((s) => part(rough(ico(0.38, 1), 0.02, 8), fur, { p: [s * 0.36, -0.12, 0.02], s: [0.6, 1.05, 1] })));
  rig.span(neck, [0, -0.2, -0.2], head, [0, 0.02, -0.1], 0.46, 0.36, coat(SHADE, '#e3e6f4', SNOW, 0.9, 2.2), { seg: 9 });

  const mask = coat('#a9b5de', '#efeef6', SNOW, -0.2, 0.32);
  rig.put(head, [
    part(hull([[-0.46, 0.02, 0.26, 0.26], [-0.2, 0.08, 0.5, 0.38], [0.14, 0.06, 0.48, 0.32], [0.46, -0.01, 0.31, 0.21], [0.76, -0.04, 0.2, 0.15], [0.86, -0.04, 0.1, 0.09]], 9, 0.6), mask),
    part(ico(.123, 1), '#2c2440', { p: [0,.019,.85], s: [1.3,.84,.96], ao: 0 }),
    ...SIDES.flatMap(s => [
      part(ico(.034), '#141327', { p: [s*.065,.021,.944], s: [1,.61,.6] }),
      part(ico(.216), SNOW, { p: [s*.38,.37,-.21], s: [.94,1.12,.63], r: [-.41,s*.33,-s*.43] }),
      part(ico(.148), '#76658c', { p: [s*.411,.415,-.134], s: [.94,1.09,.45], r: [-.41,s*.33,-s*.43] }),
      // Swept cheeks frame the eyes without hiding them behind the muzzle.
      ...[0,1,2].map(i=>part(tube([
        [s*.31,.07-i*.084,.28], [s*.49,.1-i*.11,.06], [s*(.66-i*.044),.2-i*.17,-.2],
      ],t=>.112*(1-t)+.007,{sides:6,steps:4}),i===1 ? '#b6d9ef' : SNOW)),
    ]),
    // The lips are drawn up over them. They would not fit under any lip.
    ...SIDES.map((s) => part(ico(0.15, 0), '#e9ebf8', { p: [s * 0.2, -0.1, 0.58], s: [1, 0.9, 1.3], ao: 0 })),
    part(hull([[-0.1, -0.15, 0.3, 0.04], [0.5, -0.17, 0.2, 0.04], [0.78, -0.15, 0.08, 0.03]], 6), '#6d2747', { ao: 0 }),
    ...SIDES.flatMap((s) => [icicle([s * 0.3, -0.12, 0.34], [s * 0.31, -0.42, 0.36], 0.06), icicle([s * 0.07, -0.14, 0.74], [s * 0.07, -0.36, 0.78], 0.05)]),
  ]);
  const fangs = SIDES.map((s) => {
    const j = rig.joint(head, s * 0.21, -0.1, 0.56);
    rig.put(j, [icicle([0, 0.06, 0], [s * 0.05, -1.42, 0.08], 0.19, ['#ffffff', '#b4ecff']), icicle([s * 0.1, 0.02, -0.1], [s * 0.15, -0.5, -0.08], 0.09)]);
    return j;
  });
  rig.put(jaw, [
    part(hull([[-0.2, -0.06, 0.26, 0.14], [0.24, -0.1, 0.24, 0.1], [0.56, -0.1, 0.12, 0.07]], 8), mask), part(hull([[-0.1, 0.02, 0.2, 0.03], [0.5, -0.02, 0.09, 0.03]], 6), '#c7556a', { ao: 0 }),
    ...[-0.12, 0.12].map((x) => icicle([x, -0.1, 0.4], [x * 1.1, -0.42, 0.42], 0.06)),
  ]);
  const name = rig.joint(head, 0, -0.17, 0.3);
  rig.shine(name, [lit(ico(0.15, 1), WARM, { s: [1.2, 0.7, 1.5] })]);

  // Rime grows in rows, longest in the middle, and always the same way.
  const row = (z, y, long, back, w = 1) => [
    shard([0, y, z], long, 0.17, back), ...SIDES.flatMap((s) => [shard([s * 0.24 * w, y - 0.06, z + 0.08], long * 0.8, 0.15, back, s * 0.42), shard([s * 0.42 * w, y - 0.22, z + 0.12], long * 0.55, 0.12, back, s * 0.85)]),
  ];
  const crests = [[body, [[-0.12, 0.42, 0.75, 1.1], [0.26, 0.52, 0.9, 1.0]]], [waist, [[-0.12, 0.3, 1.0, 0.92], [0.24, 0.32, 1.05, 0.85]]], [chest, [[-0.14, 0.5, 1.1, 0.8], [0.14, 0.56, 1.05, 0.72]]]].map(([on, rows]) => {
    const [, y] = rows[0];
    const j = rig.joint(on, 0, y - 0.1, 0);
    rig.put(j, rows.flatMap(([z, h, long, back]) => row(z, h - y + 0.1, long, back)));
    return j;
  });
  const mane = rig.joint(neck, 0, 0.34, 0);
  rig.put(mane, [-1.15, -0.7, -0.25, 0.25, 0.7, 1.15].map((k, i) => shard([Math.sin(k) * 0.38, Math.cos(k) * 0.12 + 0.02, -0.02 - Math.cos(k) * 0.24], 0.85 - Math.abs(k) * 0.22, 0.15, 0.85, k * 0.75, i % 2 ? ['#4aa6d8', FROST] : [RIME, FROST])));

  const tail = [rig.joint(body, 0, 0.06, -0.38)];
  tail.push(rig.joint(tail[0], 0, 0.06, -0.42));
  tail.push(rig.joint(tail[1], 0, 0.22, -0.4));
  const tip = grade(SNOW, '#241c38', 0.28, 0.42);
  rig.soft(tail[0], [part(rough(hull([[0.1, 0, 0.16, 0.16], [-0.3, 0.02, 0.18, 0.18], [-0.6, 0.14, 0.2, 0.2], [-0.82, 0.3, 0.25, 0.25], [-1.06, 0.56, 0.25, 0.25], [-1.28, 0.92, 0.05, 0.05]], 8), 0.015, 2), tip, { ao: 0.05 })], along(2, tail, [0, -0.42, -0.82]));

  const paw = (s, front) => [
    part(taper(0.26, 0.36, 0.17, 0.28, 0.46), SNOW, { p: [0, 0.085, 0.07], ao: 0.1 }),
    ...[-0.11, 0, 0.11].map((x) => part(cone(0.05, 0.2, 4), front > 0 ? '#5fc4ee' : '#6a5f8c', { p: [x, 0.06, 0.36], r: [Math.PI / 2 + 0.2, 0, 0], ao: 0 })),
  ];
  // What stays behind of it: two icicles in the floor.
  const left = SIDES.map((s) => {
    const j = rig.joint(null, s * 0.5 - 0.1, 0, 1.95 + s * 0.12);
    rig.hidden.add(j.userData.bone);
    rig.stay.push(j);
    rig.put(j, [icicle([0, 1.36, 0], [0, 0, 0.08], 0.22, ['#ffffff', '#7fd4f4'])]);
    return { s, j };
  });
  return [
    fourLegs(rig, {
      body, chest, gait: 'bound', step: 1.15, bob: 0.34, lift: 0.34, arch: 0.42, rear: 0.7, push: 0.32, sink: 0.42, shoe: paw, leg: [0.25, 0.18, 0.13], color: '#dfe3f3', shin: SNOW,
      front: { hip: [0.34, -0.26, 0.04], foot: [0.42, 0.74] }, back: { hip: [0.36, -0.28, -0.02], foot: [0.46, -0.84] }, bend: [0.08, 0, 0.2, -1.2],
    }),
    (a) => {
      // The back arches when it gathers itself and is a straight line when it flies.
      const w = Math.cos((a.turns - 0.1) * TAU) * a.go;
      waist.position.y += -w * 0.22 + (a.crouch + a.guard) * 0.2 + (a.wind + a.rise) * 0.12 - a.fly * 0.3 - a.strike * 0.16 + a.breath * 0.015 - a.death * 0.2;
      crests.forEach((j, i) => {
        j.rotation.x += Math.max(a.tense, a.guard) * 0.62 - a.burst * 0.2 - a.go * 0.12 + Math.sin(a.time * 2.2 - i * 0.7) * 0.025 * a.live;
        j.scale.setScalar(1 + a.draw * 0.35 - a.loose * 0.3);
      });
    },
    pose(body, { strike: [-0.25, 0, 0, 0, -0.1], slam: [-0.62, 0, 0, 0, -0.1] }),
    pose(chest, { wind: [-0.1, 0.15], strike: [0.1, -0.2], crouch: [0.1], fly: [-0.1], draw: [-0.15, 0, 0, 0, 0.1], death: [0.1, 0.35] }),
    pose(neck, { wind: [-0.55, 0.45], strike: [0.75, -0.4, 0, 0, -0.1, 0.2], rise: [-0.75], slam: [1.0, 0, 0, 0, -0.1, 0.25], crouch: [0.55, 0, 0, 0, -0.15, 0.1], fly: [0.75, 0, 0, 0, -0.1, 0.25], draw: [-0.45], loose: [0.4, 0, 0, 0, 0, 0.1], hit: [-0.4, 0.2], guard: [0.5], death: [0.4, 0.5] }), inStep(neck, [0.12], { lag: 1 }),
    pose(head, { rest: [0.02], wind: [0.1, 0, 0.35], strike: [0.1, 0, -0.3], rise: [0.25], slam: [0.15], crouch: [-0.5], fly: [-1.5], draw: [-0.35], loose: [-0.1], hit: [-0.2, 0, 0.3], guard: [0.1], death: [0.1, 0.2, 0.3] }), glance(head, { wide: 0.35, speed: 0.6 }),
    pose(jaw, { rest: [0.28], tense: [0.38], strike: [0.1], draw: [0.35], hit: [0.35], death: [0.1] }), swing(jaw, [0.05], 2),
    pose(name, { rest: [0, 0, 0, 0, 0, 0, -0.25], tense: [0, 0, 0, 0, 0, 0.12, 0.5], draw: [0, 0, 0, 0, 0, 0.12, 0.5], death: [0, 0, 0, 0, 0, 0, -1] }),
    pose(mane, { tense: [0.7], burst: [-0.2], go: [-0.15] }),
    SIDES.map((s) => above(head, [s * 0.26, -1.52, 0.64], 0.03)), above(head, [0, 0, 0.92], 0.14), above(head, [0, 0.45, 0.1], 0.1),
    trail(tail, { sway: [0.04, 0.16, 0], speed: 1.8, drag: 0.12, whip: [-0.22, 0.1, 0], limp: [-0.25, 0.3, 0] }),
    // They break off and stay where they struck.
    (a) => {
      const off = a.death > 0.22;
      if (off) for (const j of fangs) j.scale.setScalar(0.001);
      for (const { s, j } of left) {
        const k = Math.min(1, (a.death - 0.22) / 0.25);
        j.scale.setScalar(off ? 1 : 0.001);
        j.position.y += off ? (1 - k * k) * 0.75 : 0;
        j.rotation.z += -s * 0.3;
        j.rotation.x += 0.12 + (off && k === 1 ? Math.sin(a.death * 50) * 0.05 * (1 - a.death) : 0);
      }
    },
    eyes(rig, head, [.245, .177, .365], { look: 'angry', r: .127, color: '#ffb052', socket: '#2c2440', turn: .62, tilt: -.54 }),
    // The cold comes out of the floor in a ring round it.
    onGround(rig, spray(rig, Array.from({ length: 18 }, (_, i) => {
      const w = (i / 18) * TAU;
      const r = 2.1 + (i % 3) * 0.22;
      return shard([Math.sin(w) * r, 0.06, Math.cos(w) * r], 0.6 + (i % 2) * 0.35, 0.2, -Math.cos(w) * 0.45, Math.sin(w) * 0.45, ['#4aa6d8', FROST]);
    }), { at: [0, 0, 0], to: [0, 0, 0] })),
  ];
}, { size: 1, light: 1.5, rough: 0.8, height: 2.9, throws: { tint: RIME, spark: FROST, size: 1.1, trail: 2, mouth: [1.9, 1.7] } });

const LINE = '#26335e';
const ICE = '#d6f3fb';

/**
 * Somebody said something up here, and it froze before anybody could hear it. It has been wanting to finish ever since.
 */
export const lastWord = creature((rig) => {
  const base = rig.joint();
  const lean = rig.joint(base, 0, 0.56, 0);
  // Round corners, a point to stand on, and the crack along which it will break: outer corners, then the way back along the cut.
  const [W, H] = [0.86, 0.52];
  const mid = H + 0.12;
  const corner = (sx, sy) => [[1, 0.42], [0.93, 0.76], [0.76, 0.96], [0.5, 1]].map(([x, y]) => [sx * W * x, mid + sy * H * y]);
  const back = (list) => [...list].reverse();
  const cut = [[0.12, mid + H], [0.02, mid + 0.26], [0.2, mid + 0.06], [0.06, mid - 0.2], [0.16, mid - H]];
  const pieces = [
    { s: -1, outline: [[-0.02, mid - H], [-0.2, -0.24], [-0.58, -0.56], [-0.5, -0.2], [-0.5, mid - H], ...back(corner(-1, -1)).slice(1), ...corner(-1, 1)], way: cut },
    { s: 1, outline: [...back(corner(1, 1)), ...corner(1, -1)], way: back(cut) },
  ].map(({ s, outline, way }) => {
    const j = rig.joint(lean);
    // The same a little further in. The point keeps its thickness.
    const near = (k) => outline.map(([x, y]) => (y < 0 ? [-0.3 + (x + 0.3) * 0.62, y * 0.7 + 0.04] : y === mid - H ? [x + (x > -0.3 ? -k : k), y + k] : [x * (1 - k / W), mid + (y - mid) * (1 - k / H)]));
    rig.put(j, [
      part(slab([...outline, ...way], 0.42, 0.03), LINE, { ao: 0 }),
      part(slab([...near(0.09), ...way.map(([x, y]) => [x, mid + (y - mid) * (1 - 0.09 / H)])], 0.56, 0.05), grade('#8ccdf0', ICE, 0.1, 1.1), { ao: 0, vary: 0.05 }),
    ]);
    return { s, j };
  });
  // Snow on top of it, and what has dripped since.
  const [l, r] = pieces.map((p) => p.j);
  rig.put(l, [part(rough(hull([[-0.2, 0, 0.36, 0.07], [0, 0.03, 0.4, 0.13], [0.2, 0, 0.34, 0.07]], 8, 0.3), 0.015, 3), '#dfe8f5', { p: [-0.34, mid + H, 0], ao: 0 }), icicle([-0.7, mid - H + 0.08, 0.1], [-0.7, mid - H - 0.24, 0.1], 0.07)]);
  rig.put(r, [part(rough(hull([[-0.2, 0, 0.26, 0.06], [0, 0.02, 0.3, 0.11], [0.2, 0, 0.24, 0.06]], 8, 0.3), 0.015, 5), '#dfe8f5', { p: [0.42, mid + H, 0], ao: 0 }), ...[[0.4, 0.2], [0.62, 0.38]].map(([x, long]) => icicle([x, mid - H + 0.04, 0.1], [x, mid - H - long, 0.1], 0.075))]);
  const dark = [];
  const dots = [-0.44, 0, 0.44].map((x, i) => {
    const socket = rig.joint(i > 1 ? r : l, x, mid, 0);
    rig.put(socket, [part(turned([[-0.31, 0.18], [0.31, 0.18]], 8), LINE, { r: [Math.PI / 2, 0, 0], ao: 0 })]);
    const j = rig.joint(i > 1 ? r : l, x, mid, 0);
    rig.shine(j, [0.27, -0.27].map((z) => lit(turned([[-0.07, 0.12], [0.07, 0.12]], 8), '#ffc24a', { p: [0, 0, z], r: [Math.PI / 2, 0, 0] })));
    dark.push(socket);
    return j;
  });
  // The stroke that makes a shout of it.
  const shout = rig.joint(l, 0.0, mid + 0.02, 0);
  rig.hidden.add(shout.userData.bone);
  const stroke = (k) => [[-0.13 * k, 0.4], [0.13 * k, 0.4], [0.07 * k, -0.1], [-0.07 * k, -0.1]];
  rig.put(shout, [part(slab(stroke(1.7).map(([x, y]) => [x, y * 1.16 - 0.01]), 0.63, 0.01), LINE, { ao: 0 })]);
  rig.shine(shout, [lit(slab(stroke(1), 0.67, 0.01), '#ff6a3a')]);
  return [
    hop(rig, { base, w: 0.3, d: 0.3, far: 1, high: 0.36, squash: 0.08, pound: 0.4, lean: 0.12, rear: 0.36, fall: 'none' }),
    pose(lean, { rest: [-0.3], wind: [-0.1, 0, 0.25], strike: [0.55, 0, -0.2], fly: [0.45], draw: [-0.2, 0, 0.15, 0, 0.05, 0, 0.12], loose: [0.42, 0, 0, 0, 0, 0.1, 0.06], hit: [-0.2, 0, 0.25], guard: [-0.35], death: [0.1] }), swing(lean, [0.03, 0.06, 0.08], 1.5), inStep(lean, [0, 0, 0.14]),
    stretch(lean, { tense: [0.08, 0.12], burst: [0.06, -0.06] }), above(lean, [-0.58, -0.56, 0.18], 0), above(lean, [-0.58, -0.56, -0.18], 0),
    (a) => {
      const cry = Math.min(1, Math.max(a.wind, a.crouch, a.strike, a.fly, a.rise, a.slam) * 1.6);
      shout.scale.setScalar(Math.max(0.001, cry));
      dots.forEach((j, i) => {
        const side = i - 1;
        // Waiting for the rest of the sentence, one after the other.
        const wait = Math.max(0, Math.sin(a.time * 3.2 - i * 0.9)) ** 3 * a.calm;
        j.position.y += wait * 0.1 - cry * 0.28 * (side ? 0 : 1);
        dark[i].position.y = j.position.y;
        j.scale.setScalar(Math.max(0.001, (1 + wait * 0.15) * (side ? 1 - cry : 1) + a.draw * 0.35));
        dark[i].scale.set(j.scale.x, j.scale.x, 1);
        // As shots they leave, and it has to think of new ones.
        const out = a.loose * (a.past ? Math.max(0, 1 - a.past * 1.2) : 1);
        j.position.z += out * 0.5;
        j.position.x += side * out * 0.12;
      });
      for (const { s, j } of pieces) {
        const k = Math.min(1, a.death * 1.7) ** 2;
        j.position.x += s * k * (0.42 + (s > 0 ? 0.1 : 0));
        j.position.y -= k * (s > 0 ? 0.46 : 0.08);
        j.rotation.z += -s * k * (s > 0 ? 0.9 : 0.55);
        j.rotation.x -= k * (s > 0 ? 1.05 : 0.95);
        j.position.z += k * (s > 0 ? 0.25 : -0.1);
      }
    },
  ];
}, { size: 1.05, light: 1.35, rough: 0.35, height: 1.75, throws: { tint: '#ffc24a', spark: '#fff2c8', size: 1.1, trail: 1, mouth: [1.05, 0.4] } });

const CAP = '#e0394a';
const CREAM = '#fff0d6';

/** It had gone to bed in October. The first frost got in under the leaves, and now it is up, and everybody will hear of it. */
export const lightSleeper = creature((rig) => {
  const body = rig.joint(null, 0, 0.5, 0);
  const coatOf = rig.joint(body, 0, 0.02, -0.06);
  const head = rig.joint(body, 0, -0.06, 0.42);
  const skin = coat('#f0c890', '#c98a55', '#8a5238', -0.35, 0.3);
  rig.put(body, [part(hull([[-0.62, -0.06, 0.2, 0.2], [-0.4, 0, 0.42, 0.36], [0, 0.02, 0.5, 0.42], [0.36, -0.02, 0.4, 0.34], [0.5, -0.04, 0.26, 0.24]], 9, 0.7), skin)]);
  // Quills in a spiral over the back, brown at the root and ice from there on.
  const golden = Math.PI * (3 - Math.sqrt(5));
  const quill = (x, y, z) => grade('#6a3d30', '#c4f0ff', 0.5, 0.82)(0, Math.hypot(x / 1.02, y, z / 1.2));
  rig.put(coatOf, Array.from({ length: 62 }, (_, i) => {
    const y = 1 - (i / 61) * 1.12;
    const w = Math.sqrt(Math.max(0, 1 - y * y));
    return [Math.sin(i * golden) * w, y, Math.cos(i * golden) * w];
  }).filter(([x, y, z]) => z < 0.62 && !(z > 0.3 && y < 0.25)).map(([x, y, z]) => {
    const g = cone(0.105, 0.52, 4);
    g.rotateX(Math.acos(Math.max(-1, Math.min(1, y * 0.9 + 0.05)))).rotateY(Math.atan2(x, z - 0.35));
    return part(g, quill, { p: [x * 0.52, y * 0.44, z * 0.62], ao: 0 });
  }));
  rig.put(head, [
    part(hull([[-0.2, 0.02, 0.32, 0.28], [0.08, 0.02, 0.3, 0.25], [0.3, -0.04, 0.17, 0.14], [0.52, -0.02, 0.07, 0.07]], 9), coat('#fbe0b4', '#e0aa70', '#a8683f', -0.2, 0.2)),
    part(ico(0.085, 0), '#2a1c30', { p: [0, 0.0, 0.56], ao: 0 }),
    ...SIDES.map((s) => part(plate(disc(0.11, 7), 0.06), '#e8b27c', { p: [s * 0.27, 0.2, -0.08], r: [-0.4, s * 0.5, 0], ao: 0 })),
    // Bags under its eyes.
    ...SIDES.map((s) => part(taper(0.15, 0.17, 0.05, 0.04, 0.05), '#8a5a7a', { p: [s * 0.165, 0.04, 0.245], r: [-0.6, s * 0.5, 0], ao: 0 })),
    part(tube([[-0.1, -0.14, 0.32], [0, -0.1, 0.38], [0.1, -0.14, 0.32]], 0.022, { sides: 4, steps: 4 }), '#5a2c34', { ao: 0 }),
  ]);
  // The nightcap has slipped, and hangs over one side.
  const cap = [rig.joint(head, 0, 0.23, -0.17)];
  cap.push(rig.joint(cap[0], 0.06, 0.3, -0.2));
  cap.push(rig.joint(cap[1], 0.3, 0.06, -0.12));
  const line = [[0, 0, 0], [0.02, 0.18, -0.08], [0.1, 0.34, -0.2], [0.26, 0.41, -0.27], [0.42, 0.33, -0.33], [0.54, 0.14, -0.37]];
  const stripes = tube(line, (t) => 0.3 * (1 - t) ** 0.75 + 0.035, { sides: 8, steps: 12 });
  const bands = [];
  const all = stripes.attributes.position.array;
  // Twelve rings of eight sides, two triangles each: every ring has one colour.
  const ring = 8 * 2 * 9;
  for (let i = 0; i < 12; i++) bands.push({ i, at: all.slice(i * ring, (i + 1) * ring) });
  const Shape = stripes.constructor;
  const Attribute = stripes.attributes.position.constructor;
  rig.soft(cap[0], [
    ...bands.map(({ i, at }) => part(new Shape().setAttribute('position', new Attribute(new Float32Array(at), 3)), i % 4 < 2 ? CAP : CREAM, { ao: 0 })),
  ], (x) => along(0, cap, [0.02, 0.12, 0.4])(x, 0, 0));
  rig.put(cap[0], [part(turned([[-0.07, 0.31], [-0.02, 0.36], [0.07, 0.35], [0.1, 0.28]], 9), CREAM, { ao: 0 })]);
  rig.put(cap[2], [part(rough(ico(0.15, 1), 0.02, 3), CREAM, { p: [0.2, -0.24, -0.06], ao: 0 })]);

  const from = rig.joints.length;
  const walk = fourLegs(rig, {
    body, gait: 'trot', step: 0.3, bob: 0.03, roll: 0.07, lift: 0.1, rear: 0.25, sink: 0.1, leg: [0.1, 0.09, 0.08], color: '#c98a55', shoe: (s, front) => part(taper(0.13, 0.18, 0.1, 0.16, 0.26), '#f3c48a', { p: [0, 0.05, 0.05] }),
    front: { hip: [0.26, -0.22, 0.26], foot: [0.3, 0.3] }, back: { hip: [0.28, -0.22, -0.32], foot: [0.32, -0.3] }, bend: [0.05, 0, 0.04],
  });
  const legs = rig.joints.slice(from);
  // Rolled up it has no legs.
  rig.late.push((a) => {
    const in_ = Math.min(1, Math.max(a.crouch, a.fly, a.guard * 0.8) * 1.4);
    if (in_ > 0.05) for (const j of legs) {
      j.position.lerp(body.position, in_);
      j.scale.setScalar(Math.max(0.001, 1 - in_));
    }
  });
  return [
    walk,
    (a) => {
      body.rotation.x += a.crouch * -0.5 + a.fly * TAU * 1.12;
      body.position.y += a.fly * 0.06 + a.crouch * 0.04;
      const out = Math.max(a.draw, a.guard, a.crouch * 0.6);
      coatOf.scale.setScalar(1 + out * 0.2 - a.loose * 0.14 + a.breath * 0.012 - a.death * 0.3);
      coatOf.scale.y *= 1 + a.draw * 0.1;
    },
    pose(head, { rest: [0.05], wind: [-0.4, 0, 0, 0, 0.04, -0.12], strike: [0.25, 0, 0, 0, -0.05, 0.26], crouch: [1.1, 0, 0, 0, -0.08, -0.26], fly: [1.1, 0, 0, 0, -0.08, -0.26], draw: [0.55, 0, 0, 0, -0.06, -0.14], loose: [-0.3, 0, 0, 0, 0.04, 0.08], guard: [0.9, 0, 0, 0, -0.06, -0.22], hit: [-0.2, 0.3], death: [0.5, 0, 0, 0, -0.06, -0.1] }), glance(head, { wide: 0.4, jerky: true }), inStep(head, [0.05, 0.1, 0]),
    above(head, [0, 0, 0.56], 0.09), above(head, [0, -0.2, 0.2], 0.05), above(cap[2], [0.2, -0.24, -0.06], 0.16),
    pose(cap[0], { rest: [-0.26], death: [0.7, 0, 0, 0, -0.02, 0.22] }), trail(cap, { sway: [0.03, 0.05, 0.05], speed: 2.4, drag: -0.05, whip: [-0.22, 0, 0.1] }),
    eyes(rig, head, [0.155, 0.12, 0.2], { look: 'angry', r: 0.095, color: '#ffe07a', socket: '#3a2036', turn: 0.5, tilt: -0.62 }),
  ];
}, { size: 1.18, light: 1.2, rough: 0.7, height: 1.35, throws: { tint: '#9fe6fa', spark: FROST, size: 0.8, trail: 1, mouth: [0.7, 0.2] } });
