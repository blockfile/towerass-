import { ease } from '../kit.js';
import {
  FLAT, SIDES, TAU, above, along, box, cone, creature, cyl, disc, eyes, float, glance, grade, hull, ico, inStep, lerp, lit, loft, octa, part, plate, pose, shade, slab, spray, stretch, swing, torus, trail, tube, turned, twoLegs,
} from './kit.js';

const clamp = (k) => Math.min(1, Math.max(0, k));
const GONE = 0.001;

const [DOWN, SEA, DEEP, GOLD, THROAT] = ['#fff8ea', '#38c8bf', '#1a5f96', '#ffc247', '#c22a3e'];

/** Nine singers who stood so close and sang so well together that one throat is enough for all of them now. */
export const ninefold = creature((rig) => {
  const N = 9;
  const body = rig.joint(null, 0, 1.45, 0);
  const ring = rig.joint(body);
  rig.put(ring, [
    part(turned([[-1.0, 0.02], [-0.78, 0.2], [-0.4, 0.48], [-0.08, 0.66], [0.12, 0.6], [0.2, 0.4]], 9), grade(SEA, DOWN, -0.95, -0.25), { ao: 0 }),
    // A tail like a shuttlecock's.
    ...Array.from({ length: 6 }, (_, i) => part(slab([[0, 0.1], [0.13, -0.2], [0.1, -0.55], [0, -0.78], [-0.1, -0.55], [-0.13, -0.2]], 0.06, 0.02), grade(DEEP, SEA, -0.75, 0), { p: [Math.sin((i / 6) * TAU) * 0.34, -0.45, Math.cos((i / 6) * TAU) * 0.34], r: [-0.35, (i / 6) * TAU, 0], ao: 0 })),
  ]);
  const vane = [[-0.14, -0.05], [-0.27, 0.45], [-0.22, 0.95], [0.0, 1.4], [0.24, 1.72], [0.26, 1.38], [0.42, 1.46], [0.4, 1.08], [0.55, 1.1], [0.5, 0.74], [0.6, 0.66], [0.48, 0.34], [0.3, 0.05], [0.12, -0.08]];
  const feather = (x, y, z) => {
    const k = Math.hypot(x, z);
    return k < 0.9 ? grade(DOWN, SEA, 0.35, 0.95)(0, k) : grade(SEA, DEEP, 0.95, 1.6)(0, k);
  };
  const wings = Array.from({ length: N }, (_, i) => {
    const j = rig.joint(ring, 0, 0.06, 0);
    j.rotation.order = 'YXZ';
    const root = rig.joint(j, 0, 0, 0.5);
    rig.put(root, [
      part(slab(vane, 0.07, 0.02), feather, { r: FLAT, ao: 0, vary: 0.05 }),
      part(slab([[-0.13, -0.08], [-0.24, 0.4], [-0.12, 0.8], [0.08, 0.94], [0.12, 0.72], [0.28, 0.76], [0.28, 0.48], [0.42, 0.44], [0.3, 0.1], [0.1, -0.08]], 0.12, 0.04), DOWN, { p: [0, 0.07, 0], r: FLAT, ao: 0 }),
    ]);
    // One mask each, and no two of one mind.
    const look = [-0.5, -0.65, -0.8][i % 3];
    const mask = (geo, c, [x, y, z], o = {}) => part(geo, c, { p: [x, 0.27 + y * Math.cos(look) - z * Math.sin(look), 0.04 + y * Math.sin(look) + z * Math.cos(look)], r: [look, 0, o.r ?? 0], s: o.s ?? [1, 1, 1], ao: 0 });
    const oval = (k) => Array.from({ length: 9 }, (_, n) => [Math.sin((n / 9) * TAU) * 0.225 * k, Math.cos((n / 9) * TAU) * 0.29 * k - 0.02]);
    const brow = [[0.35, 0.1], [-0.3, 0.1], [0, 0.12]][i % 3][0];
    rig.put(root, [
      mask(slab(oval(1.18), 0.09, 0.03), GOLD, [0, 0, 0]), mask(slab(oval(1), 0.1, 0.03), '#fffdf4', [0, 0, 0.04]),
      ...SIDES.map((s) => mask(box(0.13, 0.045, 0.03), '#3a2348', [s * 0.095, 0.07, 0.1], { r: s * brow })),
      mask(plate(disc(0.095, 8), 0.02), '#3a2348', [0, -0.12, 0.1]),
    ]);
    const mouth = rig.joint(root, 0, 0.27 - 0.12 * Math.cos(look) - 0.12 * Math.sin(look), 0.04 - 0.12 * Math.sin(look) + 0.12 * Math.cos(look));
    rig.shine(mouth, [lit(plate(disc(0.065, 8), 0.02), '#fff0a8', { r: [look, 0, 0] })]);
    return { j, root, mouth, i, at: (i / N) * TAU };
  });

  // The one throat, open like a nestling's.
  const throat = rig.joint(body, 0, 0.12, 0);
  const inside = (x, y, z) => (Math.hypot(x, z) < 0.16 + Math.max(0, y - 0.45) * 0.72 ? grade('#5a1030', '#ff5a5a', 0.4, 1.05)(0, y) : grade(DOWN, GOLD, 0.35, 0.95)(0, y));
  rig.put(throat, [part(turned([[0, 0.36], [0.3, 0.24], [0.6, 0.27], [0.9, 0.46], [1.02, 0.54], [1.0, 0.44], [0.74, 0.22], [0.45, 0.1]], 10), inside, { ao: 0 })]);
  const gullet = rig.joint(throat, 0, 0.62, 0);
  rig.shine(gullet, [lit(ico(0.12, 0), '#ffd45a', { s: [1, 1.4, 1] })]);
  const lips = Array.from({ length: 4 }, (_, i) => {
    const w = (i / 4) * TAU;
    const j = rig.joint(throat, Math.sin(w) * 0.47, 1.0, Math.cos(w) * 0.47);
    j.rotation.order = 'YXZ';
    rig.put(j, [part(slab([[-0.36, -0.03], [0.36, -0.03], [0.24, 0.24], [0, 0.5], [-0.24, 0.24]], 0.1, 0.03), GOLD, { ao: 0 }), part(plate([[-0.27, 0], [0.27, 0], [0.17, 0.2], [0, 0.38], [-0.17, 0.2]], 0.03), '#ff6a5e', { p: [0, 0, -0.06], ao: 0 })]);
    return { j, w };
  });

  return [
    float(rig, { body, bob: 0.09, lean: 0.2, rear: 0.24, push: 0.35, sink: 0.25, fall: 'none' }),
    (a) => {
      const k = ease(clamp(a.death * 1.7 - 0.2));
      const spin = a.time * 0.35 * a.live + a.draw * 0.9 - a.loose * 1.6 + a.wind * 0.6 - a.strike * 0.5;
      ring.rotation.y += spin;
      const bud = Math.max(a.wind, a.rise, a.guard * 0.8, a.crouch);
      for (const { j, root, mouth, i, at } of wings) {
        // The beat runs round the ring and never stops at anybody.
        const beat = Math.sin(a.time * (2.6 + a.go * 2.4) - i * (TAU / 9) * 2);
        const calm = 0.22 + beat * (0.17 + a.go * 0.14);
        let up = lerp(calm, 1.38, bud);
        up = lerp(up, 0.78 + beat * 0.12, a.draw);
        up = lerp(up, -0.16, Math.max(a.strike, a.slam, a.loose));
        up = lerp(up, 0.9, a.hit * 0.6);
        j.rotation.y += at;
        j.rotation.x -= lerp(up, 0.03, k);
        root.rotation.x -= (bud * 0.32 + (beat * 0.1 + 0.05) * a.live) * (1 - k);
        root.rotation.y += bud * 0.25 + a.draw * 0.3 - a.loose * 0.2;
        root.position.z += (a.loose + a.strike) * 0.1;
        // They sing in turn, and all together when it matters.
        const loud = Math.max(0, Math.sin(a.time * 3.4 - i * 2.8));
        mouth.scale.setScalar(Math.max(0.1, 0.55 + loud * 0.45 + (a.tense + a.burst) * 0.6));
        // Petals: they drop, one after the other.
        const fall = ease(clamp(a.death * 2.3 - 0.25 - ((i * 4) % 9) * 0.07));
        root.position.z += fall * (0.35 + (i % 3) * 0.22);
        j.position.y -= fall * 0.42 * (1 - k) + k * 0.05;
        root.rotation.y += fall * ((i % 2 ? 1 : -1) * 0.45);
        root.rotation.z += Math.sin(fall * Math.PI) * 0.8 * (i % 2 ? 1 : -1);
        j.position.y += Math.sin(fall * Math.PI) * 0.3;
      }
      body.position.y -= k * 0.9;
      for (const { j, w } of lips) {
        j.rotation.y += w;
        const gape = lerp(0.42 + a.breath * 0.08, -0.62, Math.max(bud, clamp(a.death * 2)));
        j.rotation.x += lerp(gape, 1.0, Math.max(a.draw, a.loose, a.strike));
      }
    },
    pose(ring, { death: [0, 0, 0, 0, -0.1] }), stretch(ring, { death: [0.12, -0.52] }),
    pose(throat, { rest: [0.5], wind: [-0.4, 0, 0, 0, -0.35], strike: [0.65, 0, 0, 0, 0.1, 0.25], rise: [-0.4, 0, 0, 0, -0.35], draw: [-0.45, 0, 0, 0, 0.3, 0, 0.12], loose: [0.15, 0, 0, 0, 0.12, 0.05, 0.25], guard: [-0.3, 0, 0, 0, -0.4], hit: [-0.5, 0.4], death: [0.95, 0.5, 0.2, 0, -0.02] }), swing(throat, [0.06, 0, 0.08], 1.7), glance(throat, { wide: 0.3 }),
    pose(gullet, { tense: [0, 0, 0, 0, 0.2, 0, 0.6], burst: [0, 0, 0, 0, 0.4, 0, 0.9] }),
    spray(rig, Array.from({ length: 9 }, (_, i) => part(slab([[0, -0.2], [0.09, 0], [0.05, 0.2], [0, 0.3], [-0.05, 0.2], [-0.09, 0]], 0.04, 0.01), i % 2 ? DOWN : SEA, { p: [Math.sin((i / 9) * TAU) * 1.6, (i % 3) * 0.3, Math.cos((i / 9) * TAU) * 1.6], r: [1.2, i, 0.4], ao: 0 })), { at: [0, 1.9, 0], to: [0, 0.3, 0.2] }),
  ];
}, { size: 1, light: 1.35, rough: 0.7, height: 2.9, throws: { tint: '#ffe08a', spark: '#fffdf4', size: 1.1, trail: 2, mouth: [2.4, 0.5] } });

const [SHELL, FLECK, YOLK, ORANGE] = ['#6fd6de', '#8a5a3c', '#ffd23a', '#ff8a24'];

/** Was told what the early bird gets, and could not wait for the rest of it. */
export const earlyBird = creature((rig) => {
  const body = rig.joint(null, 0, 0.92, 0);
  const SEG = 12;
  const egg = [[-0.52, 0.14], [-0.44, 0.3], [-0.24, 0.44], [0.0, 0.485], [0.22, 0.45], [0.45, 0.33], [0.62, 0.17], [0.68, 0.05]];
  const row = ([y, r], jag = 0) => Array.from({ length: SEG }, (_, i) => [Math.sin((i / SEG) * TAU) * r, y + (i % 2 ? jag : -jag), Math.cos((i / SEG) * TAU) * r]);
  const shell = grade(shade(SHELL, 0.82), shade(SHELL, 1.08), -0.5, 0.5);
  const on = (w, y, k = 1.0) => {
    const i = Math.max(0, egg.findIndex(([h]) => h > y) - 1);
    const r = lerp(egg[i][1], egg[i + 1][1], (y - egg[i][0]) / (egg[i + 1][0] - egg[i][0]));
    return [Math.sin(w) * r * k, y, Math.cos(w) * r * k];
  };
  const fleck = (w, y, r) => part(ico(r, 0), FLECK, { p: on(w, y, 0.97), s: [1, 1, 1], ao: 0 });
  rig.put(body, [
    part(loft([row(egg[0]), row(egg[1]), row(egg[2]), row(egg[3]), row([0.1, 0.475], 0.07)]), shell, { ao: 0 }),
    ...[[1.9, -0.1, 0.055], [2.6, -0.28, 0.045], [3.5, 0.0, 0.06], [4.3, -0.22, 0.05], [0.9, -0.3, 0.05], [5.4, -0.25, 0.045]].map((f) => fleck(...f)),
  ]);
  // The chick is all in there.
  const chick = rig.joint(body, 0, 0.05, 0);
  rig.put(chick, [part(ico(0.36, 1), YOLK, { p: [0, 0.02, 0], ao: 0 }), ...[[-0.09, 0.44, -0.3], [0.03, 0.5, 0.1], [0.1, 0.42, 0.45]].map(([x, y, z]) => part(cone(0.05, 0.2, 4), YOLK, { p: [x, y - 0.06, 0], r: [0, 0, -z], ao: 0 }))]);
  const cap = rig.joint(body, 0, 0.1, -0.3);
  const lift = (g) => g.translate(0, -0.1, 0.3);
  rig.put(cap, [
    part(loft([row([0.11, 0.475], 0.07), row(egg[4]), row(egg[5]), row(egg[6]), row(egg[7])]), shell, { ao: 0 }),
    ...[[1.5, 0.3, 0.05], [2.4, 0.42, 0.055], [3.3, 0.26, 0.06], [4.0, 0.5, 0.045], [4.9, 0.34, 0.055], [2.9, 0.58, 0.04]].map((f) => fleck(...f)),
  ].map(lift));
  // It has pecked itself a window.
  const head = rig.joint(body, 0, 0.2, 0.4);
  rig.put(head, [
    part(slab([[-0.33, -0.02], [-0.24, 0.1], [-0.28, 0.24], [-0.12, 0.2], [-0.02, 0.32], [0.1, 0.2], [0.26, 0.26], [0.24, 0.1], [0.34, -0.03], [0.2, -0.12], [0.1, -0.24], [-0.02, -0.14], [-0.14, -0.24], [-0.2, -0.1]], 0.1, 0.01), '#4a2c3c', { p: [0, 0.03, 0.03], r: [-0.28, 0, 0], ao: 0 }),
  ]);
  const beak = SIDES.map((s) => {
    const j = rig.joint(head, 0, -0.06, 0.06);
    rig.put(j, [part(hull([[0, 0, 0.15, s > 0 ? 0.09 : 0.06], [0.16, 0, 0.1, s > 0 ? 0.07 : 0.045], [0.4, s > 0 ? -0.03 : 0.01, 0, 0]], 6), s > 0 ? ORANGE : '#e0641c', { p: [0, s * 0.045, 0], ao: 0 })]);
    return { s, j };
  });
  const wings = SIDES.map((s) => {
    const j = rig.joint(body, s * 0.44, 0.02, -0.02);
    rig.put(j, [part(slab([[0, 0.12], [0.2, 0.16], [0.42, 0.06], [0.34, -0.02], [0.4, -0.1], [0.26, -0.12], [0.28, -0.22], [0.1, -0.2], [0, -0.12]].map(([x, y]) => [x * s, y]), 0.1, 0.03), YOLK, { ao: 0 }), part(torus(0.13, 0.035, 7), '#4a2c3c', { r: [0, Math.PI / 2, 0], ao: 0 })]);
    return { s, j };
  });
  const shoe = () => [[-0.55, 0.3], [0, 0.36], [0.55, 0.3], [Math.PI, 0.2]].map(([w, long]) => part(hull([[-0.03, 0.05, 0.07, 0.05], [long * 0.6, 0.045, 0.055, 0.045], [long, 0.035, 0.02, 0.03]], 5), ORANGE, { r: [0, w, 0], ao: 0 }));
  return [
    twoLegs(rig, { body, hip: [0.17, -0.4, 0], foot: [0.22, 0.04], leg: [0.075, 0.07, 0.065], color: ORANGE, bend: [0.05, 0.02, -0.16], step: 0.6, lift: 0.26, bob: 0.08, roll: 0.13, rear: 0.4, push: 0.2, sink: 0.42, fall: 'none', shoe }),
    pose(body, { rest: [-0.16], crouch: [-0.1], fly: [1.15, 0, 0, 0, 0.3], strike: [0.05, 0, 0, 0, -0.1, 0.12] }), swing(body, [0, 0, 0.05], 2.3),
    (a) => {
      const k = ease(clamp(a.death * 1.9 - 0.25));
      // Shaking like an egg that is about to: and then it does.
      body.rotation.z += Math.sin(a.time * 40) * 0.05 * (a.tense + (a.death > 0 && a.death < 0.35 ? 1.5 : 0));
      body.position.y -= k * 0.42;
      cap.rotation.x -= k * 2.5;
      cap.position.y += Math.sin(k * Math.PI) * 0.75 - k * 0.42;
      cap.position.z -= k * 0.62;
      head.scale.setScalar(Math.max(GONE, 1 - clamp(a.death * 5 - 1)));
      chick.position.y += k * 0.24;
      chick.scale.multiplyScalar(1 + k * 0.12);
      chick.rotation.z += Math.sin(a.death * 9) * 0.2 * k;
      for (const { s, j } of beak) j.rotation.x -= s * (Math.max(0, Math.sin(a.time * 5.5)) * 0.16 * a.calm + a.tense * 0.42 + a.hit * 0.4) - 0.06;
      for (const { s, j } of wings) j.rotation.z += s * (0.25 + Math.sin(a.time * (6 + a.go * 14) + (s > 0 ? 0.6 : 0)) * (0.18 + a.go * 0.4 + a.tense * 0.3) * a.live + a.fly * 0.5 + a.crouch * 0.4 - k * 0.2);
    },
    pose(head, { wind: [0, 0, 0, 0, 0.05, -0.12], strike: [-0.3, 0, 0, 0, 0, 0.2], crouch: [0, 0, 0, 0, 0, -0.22], fly: [0, 0, 0, 0, 0.1, 0.1], guard: [0, 0, 0, 0, 0, -0.2] }), glance(head, { wide: 0.25, jerky: true }),
    above(body, [0, -0.52, 0], 0.05), above(body, [0, 0.1, 0.85], 0.12),
    eyes(rig, head, [0.115, 0.13, 0.1], { look: 'angry', r: 0.085, color: '#fff3b0', socket: '#4a2c3c', turn: 0.15, tilt: -0.35 }),
  ];
}, { size: 1, light: 1.3, rough: 0.6, height: 1.75 });

const [RED, GREEN, LINE, WHITE, WOOD, BONE] = ['#d8303a', '#1f7a52', '#ffd23f', '#fff6e6', '#5a3030', '#ffe9c4'];

/** One of the nine voices was asked to leave. This is why. */
export const bagpipeGoose = creature((rig) => {
  const body = rig.joint(null, 0, 0.86, 0);
  const bag = rig.joint(body, 0, 0, -0.05);
  // The tartan: slices of red and green, lines along and across.
  const wide = (z) => 0.6 * Math.sqrt(Math.max(0.02, 1 - (z / 0.76) ** 2));
  const tall = (z) => 0.5 * Math.sqrt(Math.max(0.02, 1 - (z / 0.78) ** 2));
  const up = (z) => 0.02 + z * 0.1;
  const slices = [[-0.74, -0.5, RED], [-0.5, -0.26, GREEN], [-0.26, 0.02, RED], [0.02, 0.26, GREEN], [0.26, 0.52, RED], [0.52, 0.74, GREEN]];
  const strip = (w, r, c) => part(tube(Array.from({ length: 6 }, (_, i) => {
    const z = -0.68 + (i / 5) * 1.36;
    return [Math.sin(w) * wide(z) * 1.0, up(z) + Math.cos(w) * tall(z) * 1.0, z];
  }), r, { sides: 3, steps: 6 }), c, { ao: 0 });
  rig.put(bag, [
    ...slices.map(([z0, z1, c]) => part(hull([z0, z1].map((z) => [z, up(z), wide(z), tall(z)]), 10), c, { ao: 0, vary: 0.05 })),
    ...[-0.38, 0.14, 0.62].map((z) => part(tube(Array.from({ length: 9 }, (_, i) => [Math.sin((i / 9) * TAU) * wide(z) * 1.01, up(z) + Math.cos((i / 9) * TAU) * tall(z) * 1.01, z]), 0.034, { sides: 3, steps: 10, closed: true }), LINE, { ao: 0 })),
    strip(0.75, 0.065, GREEN), strip(-0.75, 0.065, GREEN), strip(0, 0.032, LINE), strip(1.45, 0.032, LINE), strip(-1.45, 0.032, LINE),
    ...[-0.5, 0, 0.5].map((x) => part(hull([[0, 0, 0.13, 0.06], [-0.22, 0.05, 0.12, 0.05], [-0.42, 0.14, 0, 0]], 6), WHITE, { p: [x * 0.3, 0.08, -0.66], r: [0.35, x * 0.7, 0], ao: 0 })),
  ]);
  // Neck: the pipe it is blown through.
  const spot = [[0, 0.16, 0.6], [0, 0.42, 0.12], [0, 0.4, -0.02]];
  const neck = spot.reduce((list, p, i) => [...list, rig.joint(list[i - 1] ?? body, ...p)], []);
  const [low, middle, head] = neck;
  rig.soft(low, [part(tube([[0, -0.12, -0.12], [0, 0.1, 0.06], [0, 0.42, 0.14], [0, 0.72, 0.1], [0, 0.9, 0.1]], (t) => 0.17 - t * 0.05, { sides: 8, steps: 9 }), WHITE, { ao: 0 })], along(1, neck, [0.05, 0.42, 0.82]));
  rig.put(low, [part(torus(0.19, 0.06, 9), BONE, { p: [0, 0.05, 0.02], r: [1.1, 0, 0], ao: 0 }), part(torus(0.2, 0.05, 9), WOOD, { p: [0, -0.02, -0.04], r: [1.1, 0, 0], ao: 0 })]);
  rig.put(head, [part(hull([[-0.2, 0.04, 0.12, 0.13], [0, 0.07, 0.19, 0.18], [0.18, 0.04, 0.15, 0.14], [0.26, 0.02, 0.11, 0.1]], 8), WHITE, { ao: 0 }), part(hull([[0.18, 0.04, 0.12, 0.09], [0.38, 0.03, 0.11, 0.06], [0.6, 0.02, 0.07, 0.03]], 7), ORANGE, { ao: 0 }), part(ico(0.09, 0), ORANGE, { p: [0, 0.15, 0.24], ao: 0 })]);
  const jaw = rig.joint(head, 0, -0.05, 0.2);
  rig.put(jaw, [part(hull([[0, 0, 0.1, 0.05], [0.2, 0, 0.09, 0.04], [0.36, 0.01, 0.05, 0.025]], 6), '#d8601a', { ao: 0 }), part(box(0.1, 0.03, 0.22), '#c22a4a', { p: [0, 0.04, 0.12], ao: 0 })]);
  // Three drones on its back.
  const pipes = [[0, 1.5, 0, -0.12], [-0.26, 1.1, 0.42, 0.0], [0.26, 1.1, -0.42, 0.0]].map(([x, long, side, z], i) => {
    const j = rig.joint(body, x, 0.4, z - 0.05);
    const k = long;
    rig.put(j, [
      part(turned([[-0.08, 0.1], [k * 0.3, 0.085], [k * 0.32, 0.12], [k * 0.4, 0.12], [k * 0.42, 0.075], [k * 0.72, 0.075], [k * 0.75, 0.13], [k * 0.9, 0.15], [k, 0.12]], 6), WOOD, { ao: 0 }),
      ...[0.36, 0.76, 0.97].map((h) => part(cyl(0.165, 0.165, 0.075, 7), BONE, { p: [0, k * h, 0], ao: 0 })),
    ]);
    const top = rig.joint(j, 0, k + 0.01, 0);
    rig.shine(top, [lit(cyl(0.085, 0.085, 0.03, 7), '#ffd86a')]);
    return { j, top, side, i };
  });
  // The cord they are tied with.
  rig.put(bag, [part(tube([[-0.42, 0.62, -0.2], [-0.2, 0.86, -0.3], [0, 0.8, -0.36], [0.2, 0.86, -0.3], [0.42, 0.62, -0.2]], 0.045, { sides: 3, steps: 7 }), LINE, { ao: 0 })]);
  const wings = SIDES.map((s) => {
    const j = rig.joint(body, s * 0.5, 0.16, 0.12);
    rig.put(j, [part(slab([[0.1, 0.12], [-0.3, 0.2], [-0.78, 0.12], [-0.6, 0.0], [-0.7, -0.12], [-0.44, -0.16], [-0.46, -0.28], [-0.12, -0.26], [0.12, -0.08]], 0.09, 0.03), WHITE, { p: [s * 0.08, -0.04, 0], r: [0, Math.PI / 2, s * 0.25], ao: 0 })]);
    return { s, j };
  });
  const shoe = () => [part(plate([[0, -0.1], [0.12, 0.02], [0.24, 0.36], [0.12, 0.31], [0, 0.42], [-0.12, 0.31], [-0.24, 0.36], [-0.12, 0.02]], 0.07), ORANGE, { p: [0, 0.05, 0], r: FLAT, ao: 0 }), part(ico(0.09, 0), '#e0641c', { p: [0, 0.09, 0], ao: 0 })];
  return [
    twoLegs(rig, { body, hip: [0.24, -0.36, -0.02], foot: [0.27, 0.02], leg: [0.1, 0.085, 0.08], color: ORANGE, bend: [0.03, 0, -0.1], step: 0.5, lift: 0.2, bob: 0.05, roll: 0.17, rear: 0.3, push: 0.2, sink: 0.2, fall: 'none', shoe }),
    stretch(bag, { draw: [0.22, 0.32], loose: [-0.12, -0.42], rise: [0.24, 0.34], slam: [0.1, -0.4], death: [0.3, -0.82] }),
    pose(body, { rise: [-0.35, 0, 0, 0, 0.18], slam: [0.1, 0, 0, 0, -0.18], death: [0, 0, 0, 0, -0.6] }),
    pose(low, { wind: [-0.65], strike: [0.95, 0, 0, 0, 0, 0.1], rise: [-0.4], slam: [0.5], draw: [-0.75], loose: [0.95, 0, 0, 0, -0.05, 0.1], guard: [0.5], hit: [-0.5, 0.3], death: [1.15, 0.5, 0.3, 0, -0.1] }),
    pose(middle, { rest: [-0.08], wind: [-0.5], strike: [0.55, 0, 0, 0, 0.08], rise: [-0.35], slam: [0.3], draw: [-0.6], loose: [0.5, 0, 0, 0, 0.1], guard: [0.4], death: [0.35, 0, -0.7] }),
    pose(head, { rest: [0.12], wind: [0.95], strike: [-1.25, 0, 0, 0, 0, 0.06], rise: [0.1], slam: [-0.4], draw: [1.0], loose: [-1.25, 0, 0, 0, 0, 0.05], hit: [-0.2], guard: [-0.6], death: [-1.3, 0.3, 0.7] }), glance(head, { wide: 0.35, jerky: true }),
    inStep(low, [0.14, 0, 0], { twice: true }), inStep(head, [-0.12, 0, 0], { twice: true }), trail([low, middle], { sway: [0, 0, 0.05], speed: 1.6 }),
    pose(jaw, { rest: [0.1], wind: [0.55], strike: [0.05], draw: [0.12], loose: [0.95], rise: [0.6], slam: [0.9], hit: [0.6] }), above(head, [0, 0, 0.6], 0.1),
    pipes.map(({ j, top, side, i }) => [
      pose(j, { rest: [-0.42 - (i ? 0.12 : 0), 0, side], tense: [0.1, 0, side * 0.35], burst: [-0.35, 0, -side * 0.3], hit: [-0.3, 0, side * 0.4] }),
      (a) => {
        // Pumping: it can never quite hold its breath.
        j.position.y += Math.sin(a.time * 2.4 + i) * 0.02 * a.live;
        j.rotation.z += a.sway * 0.12;
        top.scale.setScalar(Math.max(0.2, 0.7 + a.tense * 0.6 + a.burst * 1.2));
        // The wind goes out of it, and they come down.
        const d = ease(clamp(a.death * 1.8 - 0.3 - i * 0.05));
        j.rotation.x -= d * [1.05, 0.95, 0.9][i];
        j.rotation.z += d * [0.25, 0.75, -0.75][i];
        // They stand on the bag, however full it is.
        j.position.y += 0.4 * (a.draw * 0.32 + a.rise * 0.34 - a.loose * 0.42 - a.slam * 0.4 - a.death * 0.8);
        j.position.z -= d * 0.25;
      },
    ]),
    wings.map(({ s, j }) => [pose(j, { rest: [0, s * 0.18, 0], tense: [0, 0, s * 0.95, s * 0.12, 0.1], burst: [0, 0, -s * 0.12, -s * 0.12], death: [0, s * 0.6, s * 0.4, s * 0.1, -0.12] }), swing(j, [0, 0, s * 0.06], 2.4), inStep(j, [0, 0, s * 0.1], { twice: true })]),
    eyes(rig, head, [0.15, 0.13, 0.1], { look: 'angry', r: 0.075, color: '#fff0a0', socket: '#2a1a30', turn: 1.0, tilt: -0.4 }),
    spray(rig, Array.from({ length: 5 }, (_, i) => [part(ico(0.11, 0), i % 2 ? LINE : WHITE, { p: [Math.sin(i * 1.4 - 2.8) * 0.6, (i % 2) * 0.35, i * 0.1], s: [1.25, 0.85, 1], ao: 0 }), part(box(0.05, 0.42, 0.05), i % 2 ? LINE : WHITE, { p: [Math.sin(i * 1.4 - 2.8) * 0.6 + 0.11, (i % 2) * 0.35 + 0.2, i * 0.1], ao: 0 })]).flat(), { at: [0, 1.9, -0.3], to: [0, 0.6, 0.2], heavy: true }),
  ];
}, { size: 0.95, light: 1.3, rough: 0.8, height: 2.1, throws: { tint: '#ffd86a', spark: '#fff6e6', size: 1, trail: 1, mouth: [1.3, 0.9] } });
