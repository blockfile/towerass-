import {
  FLAT, SIDES, TAU, above, along, arm, box, coat, creature, cyl, disc, eyes, fourLegs, glance, grade, hand, hop, hull, ico, inStep, lit, octa, part, plate, pose, remains, rough, shade, slab, stretch, swing, torus, trail, tube, turned, twoLegs,
} from './kit.js';

/**
 * The trap caught it once. It got away, and took the trap along, with the cheese. The bow is still set: it snaps when
 * the rat leaps, and once more in the end.
 */
export const cellarRat = creature((rig) => {
  const FUR = '#6a5566';
  const PINK = '#f59a94';
  const body = rig.joint(null, 0, 0.46, -0.06);
  const fur = coat('#e8c9b4', shade(FUR, 1.12), FUR, -0.26, 0.2);
  rig.put(body, [part(rough(hull([[-0.72, 0.02, 0.16, 0.16], [-0.5, 0.02, 0.36, 0.33], [-0.14, 0.02, 0.4, 0.35], [0.2, 0.0, 0.32, 0.29], [0.44, 0.02, 0.2, 0.2]], 9), 0.012, 3), fur)]);

  const head = rig.joint(body, 0, 0.08, 0.4);
  rig.put(head, [
    part(rough(hull([[-0.16, 0, 0.2, 0.2], [0.04, 0.02, 0.29, 0.25], [0.26, -0.03, 0.2, 0.17], [0.5, -0.09, 0.09, 0.08]], 9), 0.008, 4), fur),
    ...SIDES.map(s=>part(ico(.123,1),'#e5c5a8',{p:[s*.089,-.093,.408],s:[1,.78,1]})),
    part(ico(0.085, 1), PINK, { p: [0, -0.07, 0.54] }),
    ...SIDES.flatMap((s) => [-0.12, 0.1].map((a) => part(tube([[s * 0.07, -0.08, 0.44], [s * 0.24, -0.06 + a, 0.52], [s * 0.4, -0.08 + a * 2, 0.5]], 0.014, { sides: 3, steps: 3 }), '#fff1de', { ao: 0 }))),
    part(box(0.1, 0.13, 0.03), '#fff6dc', { p: [0, -0.2, 0.47], r: [0.2, 0, 0], ao: 0 }),
  ]);
  const ears = SIDES.map((s) => {
    const j = rig.joint(head, s * 0.2, 0.17, -0.02);
    rig.put(j, [
      part(ico(.25,2), FUR, { p: [s*.13,.13,0], r: [-.6,s*.3,0], s:[1,1.08,.33] }),
      part(ico(.19,2), grade('#af5d67',PINK,.03,.29), { p:[s*.15,.16,.053], r:[-.6,s*.3,0], s:[1,1.08,.28], ao:0 }),
    ]);
    return j;
  });

  const tail = [[0, 0.02, -0.66], [0, 0, -0.34], [0, 0, -0.34], [0, 0, -0.32]].reduce((list, p) => [...list, rig.joint(list.at(-1) ?? body, ...p)], []);
  const stops = [-0.66, -1.0, -1.34, -1.66];
  rig.soft(body, [part(tube([[0, 0.02, -0.62], [0, 0.06, -0.95], [0, 0.0, -1.35], [0, 0.04, -1.75], [0, 0.1, -1.98]], (t) => 0.085 * (1 - t * 0.72), { sides: 5, steps: 10 }), PINK)], along(2, tail, stops));

  // The trap: a board with its spring in the middle, the bow drawn back over the tail, the cheese in front.
  const trap = rig.joint(body, 0, 0.42, -0.14);
  rig.put(trap, [
    part(slab([[-0.42, -0.62], [0.42, -0.62], [0.42, 0.62], [-0.42, 0.62]], 0.12, 0.025), '#ecc98d', { r: FLAT }),
    ...[-0.24, 0.02, 0.26].map((x) => part(box(0.02, 0.01, 1.1), '#c99a5e', { p: [x, 0.062, 0], ao: 0 })),
    part(cyl(0.075, 0.075, 0.78, 7), '#d9822e', { p: [0, 0.1, 0.02], r: [0, 0, Math.PI / 2] }),
    ...[-0.3, -0.2, -0.1, 0.1, 0.2, 0.3].map((x) => part(torus(0.08, 0.02, 7), '#ffd070', { p: [x, 0.1, 0.02], r: [0, Math.PI / 2, 0] })),
    part(slab([[-0.2, -0.2], [0.2, -0.2], [0, 0.22]], 0.2, 0.03), '#ffd23f', { p: [0, 0.2, 0.36], r: FLAT }),
    ...[[-0.06, 0.3, 0.26], [0.07, 0.3, 0.28], [0.0, 0.3, 0.42]].map((p, i) => part(plate(disc(0.045 - i * 0.008, 6), 0.02), '#d98a1c', { p, r: FLAT, ao: 0 })),
    // Two turns of its own string keep it on.
    ...[-0.4, 0.5].map((z) => part(tube([[-0.42, 0.02, z], [-0.4, -0.4, z * 0.8], [0, -0.8, z * 0.7], [0.4, -0.4, z * 0.8], [0.42, 0.02, z]], 0.028, { sides: 4, steps: 10 }), '#5fb0c4')),
  ]);
  const bow = rig.joint(trap, 0, 0.1, 0.02);
  rig.put(bow, [part(tube([[-0.36, 0, 0], [-0.37, 0.02, -0.3], [-0.34, 0.03, -0.56], [0, 0.03, -0.6], [0.34, 0.03, -0.56], [0.37, 0.02, -0.3], [0.36, 0, 0]], 0.045, { sides: 5, steps: 16 }), '#ffc24a')]);

  const paw = (s, front) => part(hull([[-0.08, 0.05, 0.07, 0.05], [0.06, 0.055, 0.1, 0.055], [0.18, 0.035, 0.07, 0.035]], 6, 0.9), PINK, { p: [0, 0, front > 0 ? 0 : 0.03] });
  // In death they part: the board drops flat, the rat turns over in the air and lands on it, and the bow shuts.
  const ended = (a) => {
    if (!a.death) return;
    const k = Math.min(1, a.death / 0.62);
    const air = Math.sin(k * Math.PI) * 0.75;
    body.position.y += air + 1.08 * k;
    body.position.z -= 0.1 * k;
    body.rotation.x -= k * Math.PI;
    // Round the end of the board and over its belly.
    const shut = Math.min(1, Math.max(0, (a.death - 0.5) / 0.2));
    bow.rotation.x -= shut * 1.72;
    bow.scale.setScalar(1 + shut * 0.45);
  };
  return [
    fourLegs(rig, { body, front: { hip: [0.2, -0.12, 0.3], foot: [0.24, 0.34] }, back: { hip: [0.26, -0.1, -0.4], foot: [0.36, -0.36] }, leg: [0.12, 0.08, 0.06], color: shade(FUR, 1.05), shin: PINK, shoe: paw, step: 0.62, lift: 0.18, bob: 0.06, bend: [0.06, 0.04, 0.08, -1.4], rear: 0.5, push: 0.4, sink: 0.12, fall: 'none' }),
    pose(head, { rest: [-0.12], wind: [-0.5, 0, 0, 0, 0.12, -0.06], strike: [0.42, 0, 0, 0, 0, 0.12], crouch: [0.15], fly: [-0.25], hit: [-0.4], guard: [0.3], death: [0.5] }), glance(head, { wide: 0.5, jerky: true }), inStep(head, [0.08], { twice: true }), above(head, [0, -0.2, 0.5], 0.06),
    ears.map((j, i) => [pose(j, { wind: [-0.5, 0, -SIDES[i] * 0.2], strike: [-0.7], crouch: [-0.7], fly: [-0.9], guard: [-0.9], death: [0.3] }), swing(j, [0, 0, 0.1], 2.6, i * 2)]),
    trail(tail, { sway: [0, 0.22, 0], speed: 2.4, lag: 0.8, drag: 0.04, whip: [0, 0.3, 0], limp: [0.05, 0.25, 0] }), pose(tail[0], { rest: [0.12], crouch: [0.4], fly: [-0.3], wind: [0.5] }),
    inStep(trap, [0.04, 0, 0.05], { lag: 0.5 }), pose(trap, { hit: [0, 0.2, 0.15, 0, 0.08] }),
    // Snap: over to the cheese, and the rat is thrown.
    pose(bow, { rest: [0.16], wind: [0.3], strike: [0.1], crouch: [-0.1], fly: [2.6], hit: [0.6] }), swing(bow, [0.03], 9),
    ended,
    eyes(rig, head, [0.15, 0.14, 0.2], { look: 'round', r: 0.075, color: '#ffe27a', socket: '#2a1c30', turn: 0.6, tilt: -0.7 }),
  ];
}, { size: 1, light: 1.25 });

/**
 * It gives no heat, only light, and even that is cold. It stands in the candlestick it was carried in, whose handle
 * nobody has dared to take since.
 */
export const coldCandle = creature((rig) => {
  const BRASS_LOW = '#a8641f';
  const WAX = '#f3e3c4';
  const base = rig.joint();
  rig.put(base, [
    part(turned([[0, 0.3], [0.05, 0.42], [0.1, 0.52], [0.22, 0.62], [0.25, 0.6], [0.15, 0.48], [0.12, 0.3], [0.13, 0.26]], 12), grade(BRASS_LOW, '#ffc85a', 0, 0.22)),
    part(turned([[0.1, 0.27], [0.2, 0.31], [0.3, 0.27], [0.33, 0.32], [0.38, 0.32]], 10), grade(BRASS_LOW, '#ffc85a', 0.05, 0.34)),
    // The handle.
    part(torus(0.25, 0.065, 11), '#f2ad3c', { p: [0, 0.36, -0.82], r: [0, Math.PI / 2, 0] }),
    part(box(0.2, 0.06, 0.26), '#ffc85a', { p: [0, 0.62, -0.82] }),
  ]);
  const low = rig.joint(base, 0, 0.34, 0);
  const mid = rig.joint(low, 0.02, 0.44, 0.02);
  const top = rig.joint(mid, 0, 0.4, 0);
  const wax = grade('#b98f74', '#e6c59c', 0.1, 1.0);
  const column = [[0, 0.255], [0.3, 0.24], [0.52, 0.27], [0.78, 0.3], [1.02, 0.31], [1.12, 0.29], [1.1, 0.17], [1.04, 0]];
  const tear = (x, y, z, long, r) => part(turned([[-long, 0], [-long + r * 0.7, r], [-long * 0.45, r * 0.66], [0, r * 0.95], [r * 0.6, 0]], 6), WAX, { p: [x, y, z], ao: 0.08 });
  const crown = Array.from({ length: 6 }, (_, i) => { const w = 1.05 + (i / 5) * (TAU - 2.1); return tear(Math.sin(w) * 0.3, 1.09, Math.cos(w) * 0.3, [0.42, 0.74, 0.38, 0.86, 0.6, 0.4][i], 0.085); });
  rig.soft(low, [part(rough(turned(column, 10), 0.012, 5), wax, { ao: 0.06 }), part(torus(0.24, 0.08, 9), WAX, { p: [0, 1.1, 0], r: FLAT }), ...crown], along(1, [low, mid, top], [0.1, 0.46, 0.86]));
  // An old face: brows and a beard of what has run down.
  const face = rig.joint(top, 0, -0.06, 0.26);
  rig.put(face, [
    ...SIDES.map((s) => part(tube([[s * 0.04, 0.17, 0.08], [s * 0.16, 0.2, 0.06], [s * 0.3, 0.08, -0.04], [s * 0.33, -0.04, -0.08]], (t) => 0.06 * (1 - t * 0.5), { sides: 5, steps: 6 }), WAX)),
    ...[[-0.13, 0.32], [0, 0.56], [0.13, 0.4]].map(([x, long]) => tear(x, -0.2, 0.05 - Math.abs(x) * 0.25, long, 0.1)),
    part(turned([[-0.12, 0], [-0.08, 0.07], [0.06, 0.045], [0.12, 0]], 6), '#f2b88e', { p: [0, 0.02, 0.09], r: [-0.3, 0, 0] }),
  ]);
  const mouth = rig.joint(face, 0, -0.17, 0.1);
  rig.put(mouth, [part(plate(disc(0.08, 7), 0.03), '#2a1c30', { r: [-0.3, 0, 0], ao: 0 })]);

  const wick = rig.joint(top, 0, 0.16, 0);
  rig.put(wick, [part(tube([[0, -0.1, 0], [0.01, 0.04, 0], [0.04, 0.14, 0]], 0.025, { sides: 4, steps: 3 }), '#2a1c30')]);
  const lick = rig.joint(wick, 0, 0.34, 0);
  const flame = coat('#1a3cff', '#2f9cff', '#8fe4ff', 0.02, 0.6);
  rig.soft(wick, [lit(turned([[0.02, 0], [0.08, 0.13], [0.2, 0.2], [0.36, 0.16], [0.56, 0.08], [0.76, 0]], 7), flame)], along(1, [wick, lick], [0.1, 0.45]));

  return [
    hop(rig, { base, far: 0.75, high: 0.24, squash: 0.08, lean: 0.1, rear: 0.12, w: 0.9, fall: 'none' }),
    pose(low, { wind: [-0.4], strike: [0.6, 0, 0, 0, 0, 0.05], draw: [-0.35, 0, 0, 0, -0.04], loose: [0.35], hit: [-0.4], guard: [0.3, 0, 0, 0, -0.1] }), stretch(low, { draw: [0.16, -0.14], loose: [-0.06, 0.12], guard: [0.1, -0.2], death: [0.35, -0.9] }), inStep(low, [0.1, 0, 0.06], { lag: 1.2 }), swing(low, [0, 0, 0.05], 1.3),
    pose(mid, { rest: [-0.2, 0, 0.1], wind: [-0.35], strike: [0.6], draw: [-0.3], loose: [0.45], hit: [-0.3, 0, 0.2], guard: [0.3], death: [0.3, 0, 0.3] }), inStep(mid, [0.12, 0, 0.1], { lag: 2 }), swing(mid, [0, 0, 0.05], 1.3, 0.8),
    pose(top, { rest: [-0.5, 0, 0.06], wind: [-0.2], strike: [0.6], draw: [-0.15], loose: [0.5], hit: [-0.2], death: [0.5] }), glance(top, { wide: 0.5 }),
    pose(mouth, { tense: [0, 0, 0, 0, 0, 0, 0.9], burst: [0, 0, 0, 0, 0, 0, 1.2], hit: [0, 0, 0, 0, 0, 0, 0.5] }),
    // It stands up straight whatever is below it, hangs back on the way, and is spent for a moment after a throw.
    (a) => {
      const lean = low.rotation.x + mid.rotation.x + top.rotation.x + base.rotation.x;
      const spent = a.loose * (1 - a.past);
      wick.rotation.x -= lean * 0.8 + a.go * 0.4 - (a.strike + a.loose) * 0.7;
      lick.rotation.x += Math.sin(a.time * 5.3) * 0.14 - a.go * 0.3 + a.strike * 0.4;
      lick.rotation.z += Math.sin(a.time * 6.7) * 0.16;
      wick.scale.setScalar(Math.max(0.001, a.live ** 3 * (1 + a.draw * 0.75 + a.wind * 0.3 - spent * 0.7 - a.hit * 0.4)));
      wick.scale.y *= 1 + Math.sin(a.time * 9.1) * 0.08;
    },
    remains(rig, [part(rough(turned([[0.0, 0.62], [0.07, 0.6], [0.16, 0.42], [0.22, 0]], 11), 0.03, 9), WAX), part(rough(turned([[0, 0.16], [0.05, 0.15], [0.08, 0]], 7), 0.01, 3), WAX, { p: [0.5, 0, 0.5], s: [1.6, 1, 1.2] })], { from: 0.15, till: 0.8 }),
    eyes(rig, face, [0.145, 0.05, 0.045], { look: 'round', r: 0.085, color: '#6fd0ff', socket: '#2a1c30', turn: 0.45, tilt: -0.2 }),
  ];
}, { size: 0.98, light: 1.45, rough: 0.55, throws: { tint: '#58b4ff', spark: '#c4f0ff', size: 1.05, trail: 1.1, mouth: [1.4, 0.5], lands: 'spores' } });

const PAINT = '#2f9a80';
const TIMBER = '#d9a566';
const IRON = '#3b3650';
const STEEL = '#8f8cab';
const BRASS = '#f4b63c';
const CLOTH = '#a83a34';

/** Half the width of the door, and where its edge is at `x`: the arch is ahead, over the shoulders. */
const HALF = 1.12;
const arch = (x) => -0.32 + 0.98 * Math.sqrt(Math.max(0, 1 - (x / (HALF + 0.03)) ** 2));
const SILL = -2.2;

/**
 * Nobody ever told it that the war was over, only that the door had to be moved. It carries the door on its back and
 * still guards it. When it dies the door falls shut, on top of it.
 */
export const gatekeeper = creature((rig) => {
  const body = rig.joint(null, 0, 1.08, 0);
  const plateMail = grade(IRON, STEEL, -0.1, 0.85);
  rig.put(body, [
    part(turned([[-0.3, 0.44], [-0.16, 0.6], [0.02, 0.56], [0.36, 0.76], [0.7, 0.78], [0.95, 0.5]], 10), plateMail, { s: [1.12, 1, 0.86] }),
    part(torus(0.6, 0.07, 10), BRASS, { p: [0, -0.02, 0], r: FLAT, s: [1.1, 0.86, 1] }),
    part(slab([[-0.34, 0.1], [0.34, 0.1], [0.4, -0.52], [0.2, -0.44], [0, -0.6], [-0.2, -0.44], [-0.4, -0.52]], 0.07, 0.02), CLOTH, { p: [0, -0.06, 0.58], r: [-0.16, 0, 0] }),
    part(slab([[-0.34, 0.1], [0.34, 0.1], [0.38, -0.48], [-0.38, -0.48]], 0.07, 0.02), shade(CLOTH, 0.7), { p: [0, -0.06, -0.54], r: [0.16, 0, 0] }),
    // Crown-shaped gorget and a recessed lock over the breastbone.
    ...SIDES.flatMap(s=>[
      part(tube([[s*.57,.38,.34],[s*.33,.18,.56],[0,.11,.64]],.045,{sides:7,steps:6}),BRASS),
      part(tube([[s*.6,.28,.28],[s*.39,.075,.49],[0,-.055,.61]],.035,{sides:6,steps:5}),shade(BRASS,.73)),
    ]),
    part(torus(.142,.033,17),BRASS,{p:[0,.14,.662]}),
    part(ico(.119,1),'#1a2238',{p:[0,.14,.661],s:[1,1,.46]}),
    part(plate([[0,.098],[.057,.022],[0,-.085],[-.057,.022]],.04),'#ffca63',{p:[0,.14,.724]}),
    // What the door hangs by.
    ...SIDES.map((s) => part(tube([[s * 0.44, 0.96, -0.4], [s * 0.45, 1.04, 0.1], [s * 0.42, 0.72, 0.62], [s * 0.3, 0.2, 0.68], [s * 0.24, 0, 0.6]], 0.085, { sides: 4, steps: 10, squash: 0.6 }), '#7c4328')),
    ...SIDES.map((s) => part(box(0.26, 0.2, 0.1), BRASS, { p: [s * 0.38, 0.52, 0.71], r: [-0.3, 0, s * 0.15] })),
  ]);

  // A helmet like the top of a wall.
  const head = rig.joint(body, 0, 0.86, 0.66);
  rig.put(head, [
    part(turned([[-0.12, 0.3], [0.0, 0.42], [0.42, 0.4], [0.5, 0.5], [0.62, 0.5]], 9), grade(shade(STEEL, 0.55), STEEL, -0.1, 0.5)),
    part(turned([[.53,.485],[.68,.41],[.81,.28],[.89,.13],[.918,0]],16),grade(IRON,STEEL,.5,.91)),
    part(torus(.485,.044,18),BRASS,{p:[0,.548,0],r:FLAT}),
    part(slab([[0,.36],[-.125,.55],[0,.86],[.125,.55]],.072,.018),BRASS,{p:[0,0,.49]}),
    part(octa(.065),'#ff6622',{p:[0,.55,.56],s:[1,1.55,.8]}),
    ...SIDES.flatMap(s=>[
      part(tube([[s*.36,.42,.12],[s*.58,.59,.09],[s*.69,.86,-.07],[s*.7,1.06,-.27]],
        t=>.155*(1-.96*t),{sides:9,steps:9}),grade(BRASS,'#fff4c5',.51,1.07)),
      part(tube([[s*.035,.33,.446],[s*.24,.414,.372],[s*.43,.42,.16]],.045,{sides:7,steps:6}),shade(BRASS,.85)),
    ]),
    // The bars it speaks through.
    part(box(0.5, 0.2, 0.1), '#1f1a2c', { p: [0, 0.07, 0.36] }),
    ...[-0.18, -0.06, 0.06, 0.18].map((x) => part(cyl(0.028, 0.028, 0.24, 4), BRASS, { p: [x, 0.07, 0.42] })),
  ]);

  // The door. Built lying flat, its painted side up.
  const door = rig.joint(body, 0, 0.98, -0.34);
  const planks = [-2, -1, 0, 1, 2].map((i) => {
    const [a, b] = [i - 0.5, i + 0.5].map((n) => (n / 5) * 2 * HALF);
    const edge = [0, 0.25, 0.5, 0.75, 1].map((t) => { const x = a + (b - a) * t; return [x, arch(x)]; });
    return part(slab([[a + 0.012, SILL + (i % 2) * 0.05], [b - 0.012, SILL + (i % 2) * 0.05], ...edge.reverse()], 0.2, 0.02), i % 2 ? PAINT : shade(PAINT, 0.78), { r: FLAT });
  });
  const rim = Array.from({ length: 11 }, (_, i) => { const x = HALF * Math.cos((i / 10) * Math.PI); return [x, 0, arch(x) + 0.01]; });
  const strap = (z) => [
    part(slab([[-HALF - 0.04, -0.1], [HALF - 0.3, -0.13], [HALF - 0.05, 0], [HALF - 0.3, 0.13], [-HALF - 0.04, 0.1]], 0.07, 0.015), IRON, { p: [0, 0.12, z], r: FLAT }),
    ...[-0.94, -0.48, 0.48].map((x) => part(octa(0.07), BRASS, { p: [x, 0.17, z] })),
  ];
  rig.put(door, [
    ...planks, ...strap(-0.42), ...strap(-1.75),
    part(tube([[HALF, 0, SILL], ...rim, [-HALF, 0, SILL]], 0.1, { sides: 5, steps: 22 }), IRON),
    part(box(HALF * 2 + 0.16, 0.24, 0.16), IRON, { p: [0, 0, SILL] }),
    part(slab([[-0.2, -0.32], [0.2, -0.32], [0.26, 0], [0.2, 0.3], [-0.2, 0.3], [-0.26, 0]], 0.07, 0.02), BRASS, { p: [0, 0.13, -1.28], r: FLAT }),
    // The other side, which only those see on whom it is shut.
    ...[-0.42, -1.75].map((z) => part(box(HALF * 1.8, 0.1, 0.26), TIMBER, { p: [0, -0.13, z] })),
    part(box(0.26, 0.1, 2.05), TIMBER, { p: [0, -0.12, -1.08], r: [0, 1.0, 0] }),
  ]);
  rig.shine(door, [
    lit(plate(disc(0.1, 9), 0.03), '#ffb545', { p: [0, 0.18, -1.2], r: FLAT }),
    lit(plate([[-0.035, 0], [0.035, 0], [0.08, -0.24], [-0.08, -0.24]], 0.03), '#ffb545', { p: [0, 0.18, -1.2], r: FLAT }),
  ]);
  const knocker = rig.joint(door, 0, 0.17, -0.5);
  rig.put(knocker, [part(torus(0.27, 0.06, 11), BRASS, { p: [0, 0.03, -0.26], r: FLAT }), part(ico(0.13, 0), BRASS, { p: [0, 0.03, 0] })]);

  const [left, right] = SIDES.map((s) => arm(rig, { s, from: body, shoulder: [0.84, 0.72, 0.1], hand: [1.02, 0.06, 0.62], r: [0.2, 0.17, 0.15], color: STEEL, sleeve: IRON, bend: [0.2, -0.1, -0.12] }).hand);
  rig.put(body, SIDES.map((s) => part(hull([[-0.36, 0, 0.2, 0.16], [-0.12, 0.04, 0.36, 0.3], [0.18, 0.03, 0.36, 0.3], [0.38, -0.02, 0.2, 0.18]], 8), grade(shade(STEEL, 0.6), shade(STEEL, 1.15), 0.5, 1), { p: [s * 0.9, 0.76, 0.1], r: [0, 0, -s * 0.35] })));
  rig.put(left, hand(-1, shade(STEEL, 0.8), { r: 0.2, curl: -0.8 }));
  rig.put(right, [
    ...hand(1, shade(STEEL, 0.8), { r: 0.2, long: 0.6, curl: -1 }),
    part(cyl(0.085, 0.085, 2.0, 7), BRASS, { p: [0, 0, 0.85], r: [Math.PI / 2, 0, 0] }),
    part(torus(0.27, 0.08, 10), BRASS, { p: [0, 0, -0.4], r: FLAT }),
    part(torus(0.12, 0.05, 8), shade(BRASS, 0.7), { p: [0, 0, 0.5] }),
    part(slab([[0, -0.34], [0.52, -0.34], [0.52, -0.16], [0.3, -0.12], [0.3, 0.02], [0.52, 0.06], [0.52, 0.26], [0, 0.26]], 0.15, 0.025), shade(BRASS, 0.92), { p: [0.02, 0, 1.55], r: FLAT }),
  ]);

  const boot = () => [
    part(hull([[-0.26, 0.14, 0.18, 0.14], [0.02, 0.17, 0.22, 0.17], [0.3, 0.12, 0.23, 0.12], [0.46, 0.08, 0.15, 0.08]], 8, 0.7), shade(STEEL, 0.75)),
    part(turned([[0.12, 0.2], [0.4, 0.27], [0.46, 0.27]], 8), STEEL),
    part(torus(.26,.028,14), BRASS,{p:[0,.43,0],r:FLAT}),
    part(torus(.21,.025,14), BRASS,{p:[0,.19,0],r:FLAT}),
  ];
  return [
    twoLegs(rig, { body, hip: [0.3, -0.2, 0], foot: [0.4, 0.04], leg: [0.26, 0.22, 0.2], color: IRON, shoe: boot, step: 0.8, lift: 0.26, bob: 0.08, roll: 0.12, bend: [0.08, 0, 0.14], rear: 0.26, push: 0.3, twist: 0.55, sink: 0.3, fall: 'front' }),
    pose(head, { rest: [-0.32], wind: [-0.1, -0.35], strike: [0.2, 0.4], rise: [-0.35], slam: [0.15], crouch: [0.3, 0, 0, 0, -0.2, -0.1], fly: [-0.3], hit: [-0.3, 0.3], guard: [0.3, 0, 0, 0, -0.2], death: [-0.4, 0.5] }), glance(head, { wide: 0.45, speed: 0.6 }), inStep(head, [0.05], { twice: true, lag: 1 }),
    // Over its head and down: shut.
    pose(door, { rest: [-0.58], wind: [0, 0, 0, 0, 0.05], strike: [0.15], rise: [2.0, 0, 0, 0, 0.75, 0.35], slam: [3.26, 0, 0, 0, -1.4, 1.35], crouch: [0.3, 0, 0, 0, -0.12, 0.3], fly: [0.15, 0, 0, 0, 0.2], guard: [0.4, 0, 0, 0, 0, 0.4], hit: [-0.1], go: [0.05], death: [-0.8, 0, 0, 0, 0.1, -0.2] }),
    inStep(door, [0, 0, 0.05], { lag: 0.6 }),
    swing(knocker, [0.06], 2), inStep(knocker, [0.3], { twice: true }), pose(knocker, { tense: [0.5], burst: [-0.1], hit: [0.8] }),
    pose(right, { rest: [-0.35, 0.3], wind: [-0.25, 1.5, 0, 0.25, 0.4, -0.7], strike: [0.45, -1.5, 0, -0.75, -0.05, 0.55], rise: [-0.9, 0.2, 0, -0.05, 1.5, -0.5], slam: [0.35, 0.35, 0, 0.1, -0.35, 0.5], crouch: [-0.3, 0.9, 0, 0.1, -0.1, -0.5], fly: [0.4, -0.2, 0, 0, 0.7, 0.4], hit: [0, 0.5, 0, 0.2, 0.2], death: [-0.95, 0.5, 0, 0.3, 0.5, -0.35] }), above(right, [0, 0, 1.75], 0.12), above(right, [0, 0, 0], 0.25), swing(right, [0.04, 0.03, 0, 0, 0.03], 1.8),
    pose(left, { wind: [0, 0, 0, 0.1, 0.25, 0.3], strike: [0, 0, 0, -0.25, 0.1, -0.7], rise: [-1.2, 0, 0, 0.05, 1.5, -0.5], slam: [0.3, 0, 0, -0.1, -0.35, 0.5], crouch: [0, 0, 0, -0.1, -0.1, 0.1], fly: [-0.5, 0, 0, -0.2, 0.7, 0.2], hit: [0, 0, 0, -0.2, 0.3], death: [0.2, -0.4, 0, -0.3, 0.6, -0.5] }), above(left, [0, -0.12, 0.42], 0.16), swing(left, [0, 0, 0, 0, 0.04], 1.8, 1), inStep(left, [0, 0, 0, 0, 0, 0.14]),
    eyes(rig, head, [0.18, 0.28, 0.4], { look: 'angry', r: 0.13, color: '#ffb545', socket: '#1f1a2c', turn: 0.35, tilt: -0.1 }),
  ];
}, { size: 1.1, light: 1.3, rough: 0.6, metal: 0.2 });
