import { BufferAttribute } from 'three';
import { snail } from '../monsters/cellar.js';
import { keep } from './keep.js';
import {
  FLAT, SIDES, TAU, along, box, coat, creature, dodeca, eyes, fourLegs, glance, grade, hop, hull, ico, inStep, lerp, lit, loft, octa, part, pose, remains, rough, shade, stretch, swing, taper, torus, tube, turned,
} from './kit.js';

export const drainSnail = keep(snail, { size: 1.25 });

const IRON = '#7f8ba6';
const BRASS = '#e2a94c';
const HEART = '#d9382f';
const BONE = '#efe2c2';

/** A heart as children draw it, `k` times as large, at depth z. */
const outline = (k, z) => Array.from({ length: 14 }, (_, i) => {
  const t = ((i + 0.5) / 14) * TAU;
  return [k * Math.sin(t) ** 3, (k * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))) / 16, z];
});

/** Water that sits on the ground: a ball with a wide flat foot. */
function drop(r, high) {
  const g = rough(ico(r, 4), r * 0.02, 8);
  const at = g.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const y = at.getY(i) / r;
    const wide = 1 + Math.max(0, 0.4 - y) * 0.26;
    at.setXYZ(i, at.getX(i) * wide, Math.max(-0.42, y) * high, at.getZ(i) * wide);
  }
  return g;
}

/**
 * It sat on the drain for so long that the drain came along. It has the plug too, on its chain, and does not mean to
 * give it back. When the plug comes out in the end, so does all the rest.
 */
const toad = creature((rig) => {
  const GREEN = '#5fae4c';
  const body = rig.joint(null, 0, 0.42, -0.04);
  const skin = coat('#f4e6b0', GREEN, '#3f8a4a', -0.3, 0.42);
  rig.put(body, [
    part(rough(hull([[-0.74, -0.06, 0.26, 0.2], [-0.5, 0.0, 0.58, 0.36], [-0.08, 0.06, 0.74, 0.46], [0.32, 0.03, 0.66, 0.38], [0.58, -0.04, 0.46, 0.24], [0.7, -0.08, 0.24, 0.12]], 11, 0.8), 0.012, 6), skin),
    // A wide mouth, shut on a chain.
    part(tube([[-0.6, 0.0, 0.42], [-0.34, -0.07, 0.68], [0, -0.09, 0.76], [0.34, -0.07, 0.68], [0.6, 0.0, 0.42]], 0.035, { sides: 4, steps: 10 }), '#2c5a3c', { ao: 0 }),
    ...[[0.52, 0.34, 0.1], [0.44, 0.36, -0.36], [0.6, 0.12, -0.14]].flatMap(([x, y, z], i) => SIDES.map((s) => part(dodeca(0.09 - i * 0.015), '#b9d65a', { p: [s * x, y, z] }))),
  ]);
  // The grating.
  const lid = rig.joint(body, 0, 0.5, -0.16);
  rig.put(lid, [
    part(turned([[-0.06, 0.42], [0.04, 0.46], [0.08, 0.4]], 12), grade(shade(BRASS, 0.7), BRASS, -0.06, 0.08)),
    part(turned([[0.07, 0.33], [0.085, 0.3]], 12), '#1d2638', { ao: 0 }),
    ...[-0.2, 0, 0.2].map((x) => part(box(0.09, 0.07, 0.72 - Math.abs(x)), BRASS, { p: [x, 0.1, 0], ao: 0 })),
    part(torus(0.4, 0.05, 12), shade(BRASS, 1.12), { p: [0, 0.08, 0], r: FLAT, ao: 0 }),
  ]);
  const head = rig.joint(body, 0, 0.2, 0.36);
  rig.put(head, SIDES.map((s) => part(rough(ico(0.2, 1), 0.01, 3), GREEN, { p: [s * 0.34, 0.14, 0], s: [1, 1, 0.95] })));
  const throat = rig.joint(body, 0, -0.12, 0.4);
  rig.put(throat, [part(ico(0.34, 1), '#fbeebc', { s: [1.1, 0.7, 0.8], ao: 0.1 })]);

  // Plug and chain: at rest it dangles from the lip, in a blow it goes as far as the chain does.
  const plug = rig.joint(null, 0.12, 0.33, 0.98);
  const round = { r: [Math.PI / 2, 0, 0] };
  rig.put(plug, [
    part(turned([[-0.12, 0.2], [0.02, 0.23], [0.1, 0.28], [0.17, 0.27]], 11), '#f7f2e8', round),
    part(turned([[-0.135, 0.13], [-0.115, 0.15]], 9), '#c8443a', { ...round, ao: 0 }),
    part(torus(0.09, 0.03, 8), '#c9d2de', { p: [0, 0, -0.17], r: [0, Math.PI / 2, 0] }),
  ]);
  const LINKS = 9;
  const links = Array.from({ length: LINKS }, (_, i) => {
    const j = rig.joint(null, 0.1, 0.3, 0.8);
    rig.put(j, [part(torus(0.075, 0.026, 7), i % 2 ? '#dfe6ee' : '#a9b4c6', { r: [0, i % 2 ? Math.PI / 2 : 0, Math.PI / 2], s: [1, 1.35, 1], ao: 0 })]);
    return j;
  });
  const foot = (s, front) => [
    part(hull([[-0.12, 0.05, 0.08, 0.05], [0.06, 0.06, 0.15, 0.06], [0.2, 0.04, 0.14, 0.04]], 6, 0.9), GREEN, { p: [0, 0, 0] }),
    ...[-0.6, 0, 0.6].map((a) => part(ico(0.07, 0), '#b9d65a', { p: [Math.sin(a) * 0.24, 0.05, 0.08 + Math.cos(a) * (front > 0 ? 0.18 : 0.22)] })),
  ];
  return [
    fourLegs(rig, { body, gait: 'bound', front: { hip: [0.46, -0.06, 0.34], foot: [0.66, 0.5] }, back: { hip: [0.5, 0.0, -0.36], foot: [0.86, -0.34] }, leg: [0.17, 0.12, 0.09], color: GREEN, shoe: foot, step: 0.6, lift: 0.22, bob: 0.4, arch: 0.35, bend: [0.24, 0.2, 0.12, -0.6], rear: 0.11, push: 0.26, sink: 0.16, fall: 'none' }),
    pose(body, { wind: [-0.1, 0, 0, 0, 0.08], strike: [0.1], crouch: [0.08], fly: [-0.2], death: [0, 0, 0, 0, -0.18] }), stretch(body, { wind: [0.07, 0.12], strike: [-0.02, -0.08], crouch: [0.1, -0.2], fly: [-0.08, 0.14], hit: [0.08, -0.14], guard: [0.1, -0.25], death: [0.24, -0.86] }),
    stretch(throat, { rest: [-0.25, -0.2], wind: [0.75, 0.9], crouch: [0.3, 0.3], strike: [-0.2, -0.3], death: [-0.5, -0.5] }), pose(throat, { wind: [0, 0, 0, 0, 0.02, 0.18] }), (a) => { throat.scale.multiplyScalar(1 + Math.max(0, Math.sin(a.time * 3)) * 0.14 * a.calm); },
    pose(lid, { wind: [-0.1, 0, 0, 0, 0.04], fly: [-0.5, 0, 0, 0, 0.14], hit: [-0.4, 0, 0.2, 0, 0.12], death: [0, 0.8, 0] }), swing(lid, [0, 0, 0.03], 3),
    glance(head, { wide: 0.16 }),
    pose(plug, { wind: [-0.4, 0, 0, -0.12, 0.16, -0.24], strike: [0, 0, 0, -0.12, 0.2, 3.6], crouch: [0, 0, 0, 0, 0.06, -0.14], fly: [0.8, 0, 0, 0, 0.3, -0.05], hit: [0.5, 0, 0.4, 0.1, 0.1, 0.1], death: [1.4, 0.6, 0, 0.5, -0.02, 0.7] }), swing(plug, [0.1, 0.2, 0.2, 0.05, 0.03, 0.02], 2.3), inStep(plug, [0.3, 0, 0, 0, 0.08], { twice: true, lag: 1 }),
    (a) => {
      const lip = [0.06, body.position.y - 0.1 + a.wind * 0.1, body.position.z + 0.74 - a.death * 0.15];
      const end = [plug.position.x, plug.position.y, plug.position.z - 0.2 * (1 - a.death)];
      const taut = Math.max(a.strike, a.fly);
      links.forEach((j, i) => {
        const k = (i + 0.5) / LINKS;
        j.position.set(lerp(lip[0], end[0], k), Math.max(0.05, lerp(lip[1], end[1], k) - Math.sin(k * Math.PI) * 0.12 * (1 - taut)), lerp(lip[2], end[2], k));
        j.rotation.x += Math.atan2(lip[1] - end[1], Math.max(0.05, end[2] - lip[2]));
        // Most of it stays in the mouth until it is wanted.
        j.scale.setScalar(i % 3 && a.strike < 0.15 && !a.death ? 0.001 : 1);
        j.scale.z *= 1 + a.strike * 1.6;
      });
    },
    remains(rig, [part(rough(turned([[0, 1.05], [0.05, 0.96], [0.08, 0]], 12), 0.02, 5), '#5fc9bc', { ao: 0 }), ...[[1.2, 0.3, 0.14], [-1.05, 0.6, 0.11], [0.4, -1.15, 0.12]].map(([x, z, r]) => part(ico(r, 0), '#8fe4d4', { p: [x, 0.03, z], s: [1.2, 0.5, 1], ao: 0 }))], { from: 0.1, till: 0.7 }),
    eyes(rig, head, [0.355, 0.255, 0.155], { look: 'round', r: 0.11, color: '#ffd54a', socket: '#22402c', turn: 0.3, tilt: -0.75 }),
  ];
}, { size: 1.05, light: 1.25, rough: 0.6 });
/** The chain goes further than creature() reckons with, and would be gone as soon as the toad itself is off the screen. */
export const cisternToad = () => {
  const model = toad();
  model.object.traverse((o) => { if (o.boundingSphere) o.boundingSphere.radius *= 1.9; });
  return model;
};

const beat = (time) => Math.max(0, Math.sin(time)) ** 6 + 0.6 * Math.max(0, Math.sin(time - 0.9)) ** 6;

/**
 * The pump of the cistern. It went on beating when there was no one left to pump for, and drank the water, and the
 * garrison with it. The pipes are its arms now.
 */
export const cisternHeart = (decorate) => {
  let clear, end;
  const water = [];
  const made = creature((rig) => {
    const base = rig.joint();
    const mass = rig.joint(base);
    water.push([mass, [part(drop(1.36, 1.5), grade('#176f80', '#5fdcc4', -0.6, 1.4), { p: [0, 0.66, 0], ao: 0.05, vary: 0.08 })]], [base, [
      part(turned([[0.01, 1.86], [0.07, 1.74]], 13), '#2c8088', { ao: 0 }),
      ...[[1.95, 0.7, 0.2], [-1.86, 0.9, 0.16], [-1.5, -1.35, 0.22], [1.2, -1.6, 0.15]].map(([x, z, r]) => part(ico(r, 0), '#3fa89c', { p: [x, 0.05, z], s: [1, 0.5, 1], ao: 0 })),
    ]]);
    /** Things in the water go up and down with it, but it does not press them flat. */
    const ride = (j) => (a) => { j.position.y *= lerp(mass.scale.y, 1, a.death); };

    // The garrison, as far as it has not been digested.
    const lost = [[-0.78, 0.62, 0.62, 0.5], [0.72, 0.46, 0.72, -0.4], [0.05, 0.56, -0.95, 2.9]].map(([x, y, z, turn], i) => {
      const j = rig.joint(base, x, y, z);
      const put = (p) => ({ p: [Math.cos(turn) * p[0] + Math.sin(turn) * p[2], p[1], Math.cos(turn) * p[2] - Math.sin(turn) * p[0]], r: [0, turn, 0] });
      rig.put(j, [
        part(taper(0.34, 0.26, 0.27, 0.34, 0.3), BONE, put([0, 0, 0])),
        part(taper(0.2, 0.15, 0.12, 0.22, 0.18), BONE, put([0, -0.18, 0.06])),
        ...SIDES.map((s) => part(taper(0.1, 0.09, 0.1, 0.05, 0.05), '#1b1522', put([s * 0.085, 0, 0.165]))),
        part(turned([[0, 0.34], [0.06, 0.3], [0.2, 0.22], [0.32, 0.05]], 8), i === 1 ? '#a8663c' : '#aab2c8', { p: [0, 0.12, 0] }),
      ]);
      rig.shine(j, SIDES.map((s) => lit(octa(0.045), '#a5f6ff', put([s * 0.085, 0, 0.2]))));
      return [ride(j), swing(j, [0.14, 0.2, 0.16, 0.05, 0.06, 0.05], 0.9, i * 2), pose(j, { burst: [0.3, 0, 0, 0, 0.1, 0.2], hit: [0, 0.5, 0, 0, 0.12], death: [0.3, 1, 1.4, x * 0.7, 0.24 - y, z * 0.7] })];
    });
    const bones = rig.joint(base, -0.25, 0.42, 0.1);
    rig.put(bones, [
      ...[0, 1, 2].map((i) => part(torus(0.34 - i * 0.04, 0.042, 9, Math.PI * 1.5), BONE, { p: [0, i * 0.17, 0], r: [Math.PI / 2 + 0.3, 0.2, 0.6] })),
      // Somebody's boot.
      ...[
        [hull([[-0.2, 0.02, 0.14, 0.13], [0.04, 0.02, 0.15, 0.13], [0.3, -0.03, 0.15, 0.09], [0.42, -0.05, 0.09, 0.06]], 7), '#a8663c'],
        [turned([[0.02, 0.15], [0.3, 0.17], [0.52, 0.19], [0.56, 0.15]], 8).translate(0, 0, -0.08), '#a8663c'],
        [turned([[0.44, 0.2], [0.56, 0.21]], 8).translate(0, 0, -0.08), '#e8c78e'],
      ].map(([shape, color]) => part(shape, color, { p: [0.72, 0.28, -0.5], r: [-0.7, 2.2, 0.5] })),
    ]);

    // The heart itself has come up out of the water, and lies on its back.
    const heart = rig.joint(base, 0, 1.98, 0.12);
    const LEAN = -0.88;
    rig.put(heart, [
      part(loft([outline(0.36, -0.42), outline(0.68, -0.28), outline(0.8, 0), outline(0.68, 0.26), outline(0.36, 0.38)]), grade(shade(HEART, 0.4), HEART, -0.6, 0.35), { r: [LEAN, 0, 0], ao: 0 }),
    ]);
    // What still runs in it.
    const vein = (pts) => lit(tube(pts.map(([x, y]) => [x, y, 0.39 - (x * x + y * y) * 0.2]), 0.028, { sides: 4, steps: 5 }), '#ff9a5c', { r: [LEAN, 0, 0] });
    rig.shine(heart, [vein([[0, 0.24], [0.04, 0], [-0.08, -0.22], [0, -0.44]]), vein([[0.03, 0.02], [0.24, 0.12], [0.36, 0.34]]), vein([[-0.05, -0.12], [-0.28, 0.0], [-0.42, 0.24]])]);

    // Two pipes for arms, a third with the wheel nobody can turn any more.
    const arms = SIDES.map((s) => {
      const line = [[0.34, 0.2, -0.3], [0.62, 0.86, -0.34], [1.22, 1.02, -0.06], [1.62, 0.5, 0.26]].map(([x, y, z]) => [s * x, y, z]);
      const chain = line.reduce((list, p, i) => [...list, rig.joint(list[i - 1] ?? heart, ...p.map((n, k) => n - (line[i - 1]?.[k] ?? 0)))], []);
      const xs = line.map((p) => p[0]);
      rig.soft(heart, [part(tube(line, 0.19, { sides: 7, steps: 14 }), grade(shade(IRON, 0.7), shade(IRON, 1.15), 0, 1.2), { ao: 0 })], along(0, chain, xs));
      const collar = (j, r, to) => rig.put(j, [part(turned([[-0.08, r], [0.08, r]], 9), BRASS, { r: to })]);
      collar(chain[0], 0.26, [-0.1, 0, -s * 0.3]);
      collar(chain[2], 0.26, [0.3, 0, -s * 1.45]);
      const mouth = { r: [0.45, 0, s * 2.45] };
      rig.put(chain[3], [part(turned([[-0.12, 0.2], [0.1, 0.24], [0.16, 0.36], [0.28, 0.36]], 9), BRASS, mouth), part(turned([[0.27, 0.27], [0.3, 0.25]], 9), '#1d2638', { ...mouth, ao: 0 })]);
      return { s, chain };
    });
    const wheel = rig.joint(heart, 0, 0.5, -0.74);
    rig.put(heart, [part(tube([[0, 0.05, -0.4], [0, 0.2, -0.62], [0, 0.46, -0.74]], 0.12, { sides: 7, steps: 4 }), IRON)]);
    rig.put(wheel, [
      part(torus(0.4, 0.07, 11), BRASS, { r: FLAT }),
      ...[0, 1, 2].map((i) => part(taper(0.09, 0.09, 0.78, 0.06, 0.06), BRASS, { r: [Math.PI / 2, 0, (i / 3) * Math.PI] })),
      part(dodeca(0.13), shade(BRASS, 1.15)),
    ]);

    const bubbles = Array.from({ length: 6 }, (_, i) => {
      const j = rig.joint(mass, Math.sin(i * 2.4) * 0.8, 0.3, Math.cos(i * 2.4) * 0.8);
      water.unshift([j, [part(ico(0.1 + (i % 3) * 0.04, 0), '#d6fff2', { ao: 0 })]]);
      return (a) => {
        const t = (a.time * 0.3 + i / 6) % 1;
        j.position.y += t * 1.1;
        j.scale.setScalar(Math.max(0.001, Math.sin(t * Math.PI) * a.live));
      };
    });
    // Last, so that all of the rest is seen through it.
    // Keep the solid fins opaque even though they are batched after the water.
    const vertices = () => rig.layers.get(rig.solid).reduce((sum,g)=>sum+g.attributes.position.count,0);
    clear = vertices();
    for (const [j, parts] of water) rig.put(j, parts);
    end = vertices();
    return [
      hop(rig, { base, w: 2.6, far: 1.3, high: 0.28, squash: 0.2, pound: 0.1, rear: 0.1, lean: 0.05, fall: 'none' }),
      // It never quite holds still.
      (a) => {
        const wave = Math.sin(a.time * 2.1) * 0.025 * a.live;
        mass.scale.set(1 + wave, 1 - wave, 1 - wave * 0.6);
        heart.scale.setScalar(1 + beat(a.time * (3.4 + a.tense * 5)) * 0.13 * a.live);
      },
      stretch(mass, { rise: [-0.1, 0.16], slam: [0.16, -0.3], draw: [-0.08, 0.14], loose: [0.12, -0.16], hit: [0.08, -0.1], death: [0.3, -0.9] }),
      ride(heart), pose(heart, { rise: [-0.3, 0, 0, 0, 0.1], slam: [0.5, 0, 0, 0, 0, 0.25], crouch: [-0.2], fly: [0.4, 0, 0, 0, 0.15, 0.1], hit: [-0.3], death: [0.3, 0.3, 0.12, 0.1, -1.28, 0.3] }), inStep(heart, [0.08, 0, 0.05]), swing(heart, [0.03, 0, 0.05], 1.3),
      arms.map(({ s, chain }, i) => [
        pose(chain[0], { rise: [-0.3, 0, s * 0.5], slam: [1.0, 0, 0], crouch: [-0.2, 0, s * 0.4], fly: [0.6, 0, s * 0.1], draw: [-0.2, 0, -s * 0.15], loose: [0.35, 0, -s * 0.2], death: [0, s * 0.3, -s * 0.15] }),
        pose(chain[1], { rise: [0, 0, s * 0.4], slam: [0.15, 0, -s * 0.15], draw: [0, 0, s * 0.5], loose: [0, 0, s * 0.1], death: [0.4, 0, -s * 0.35] }),
        pose(chain[2], { rise: [0, 0, s * 0.6], slam: [-1.15, 0, 0], draw: [0, 0, s * 1.1], loose: [0, 0, s * 0.7], death: [0.2, 0, s * 0.5] }),
        ...chain.slice(0, 3).flatMap((j, n) => [swing(j, [0.05, 0, 0.06], 1.5, n * 0.8 + i * 2), inStep(j, [0.1, 0, 0], { lag: n + i * 3 })]),
      ]),
      pose(wheel, { wind: [0, -3], strike: [0, 2], rise: [0, -3.5], slam: [0, 2], draw: [0, -4], loose: [0, 2], hit: [0, 1] }), (a) => { wheel.rotation.y += a.time * 0.5 * a.live; },
      lost, bubbles, ride(bones), swing(bones, [0.08, 0.15, 0.05, 0, 0.04], 0.7), pose(bones, { death: [0, 0.6, 0, 0, -0.38] }),
    ];
  }, { size: 1.02, light: 1.5, rough: 0.55, metal: 0.15, clear: 1, throws: { tint: '#5fe0c8', spark: '#d6fff2', size: 1.2, trail: 2, mouth: [2.2, 0.6], lands: 'splash' } })(decorate);
  // One surface for all: the water lets half of the rest through.
  const { geometry } = made.object.children.find((o) => o.material === made.materials[0]);
  const { array, count } = geometry.attributes.color;
  geometry.setAttribute('color', new BufferAttribute(Float32Array.from({ length: count * 4 }, (_, i) => (i % 4 < 3 ? array[(i >> 2) * 3 + (i % 4)] : (i >> 2) >= clear && (i >> 2) < end ? 0.46 : 1)), 4));
  return made;
};
