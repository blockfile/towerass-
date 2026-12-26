import { Vector3 } from 'three';
import { ease } from '../kit.js';
import {
  FLAT, SIDES, TAU, above, cloth, creature, eyes, flight, float, fourLegs, grade, ico, inStep, lit, loft, part, plate, pose, remains, rough, shade, slab, swing, taper, torus, trail, tube, turned, wingPair,
} from './kit.js';

/** The urn: [y, r]. */
const URN = [[-0.98, 0.36], [-0.86, 0.42], [-0.72, 0.4], [-0.4, 0.8], [0.02, 1.0], [0.38, 0.84], [0.6, 0.5], [0.74, 0.48], [0.94, 0.7]];
const across = new Vector3();

/**
 * They gave their dead to the wind, and it brings this one back. What was burnt has put itself together again, as well
 * as it could, and carries its own urn. When the urn breaks there is nothing left to come home to.
 */
export const ashwing = creature((rig) => {
  const CLAY = '#f3e2c6';
  const PAINT = '#4b4477';
  const EMBER = '#ff6f2e';
  const body = rig.joint(null, 0, 1.85, 0);
  const urn = rig.joint(body);
  const N = 7;
  // Where one shard ends and the next begins, at each height: no crack runs straight.
  const crack = (i, y) => (i / N) * TAU + Math.sin(i * 5.3 + y * 5) * 0.12 + Math.sin(i * 2.1 + y * 13) * 0.06;
  const shell = (i, profile, out, thick, gap) => loft(profile.map(([y, r]) => {
    const [a0, a1] = [crack(i, y) + gap / r, crack(i + 1 === N ? 0 : i + 1, y) + (i + 1 === N ? TAU : 0) - gap / r];
    const at = (a, k) => [Math.sin(a) * k, y, Math.cos(a) * k];
    return [at(a0, r + out), at((a0 + a1) / 2, r + out), at(a1, r + out), at(a1, r + out - thick), at((a0 + a1) / 2, r + out - thick), at(a0, r + out - thick)];
  }));
  // The neck comes off in one piece.
  const neck = rig.joint(urn, 0, 0.66, 0);
  const shards = Array.from({ length: N }, (_, i) => {
    const j = rig.joint(urn);
    rig.put(j, [
      part(shell(i, URN.slice(0, 6), 0, 0.12, 0.028), grade(shade(CLAY, 0.72), i % 3 === 1 ? shade(CLAY, 0.94) : CLAY, -0.9, 0.3), { ao: 0.1, vary: 0.05 }),
      part(shell(i, [[-0.2, 0.93], [0.1, 0.985]], 0.02, 0.05, 0.03), PAINT, { ao: 0 }),
      part(shell(i, [[0.22, 0.94], [0.3, 0.9]], 0.02, 0.05, 0.03), '#c9583c', { ao: 0 }),
    ]);
    rig.put(neck, [
      part(shell(i, URN.slice(5), 0, 0.12, 0.022).translate(0, -0.66, 0), CLAY, { ao: 0.1, vary: 0.05 }),
      part(shell(i, [[0.86, 0.66], [0.96, 0.75]], 0.02, 0.16, 0.018).translate(0, -0.66, 0), PAINT, { ao: 0 }),
    ]);
    return { j, way: ((i + 0.5) / N) * TAU };
  });
  rig.put(neck, SIDES.map((s) => part(tube([[s * 0.5, 0.08, 0.05], [s * 0.9, 0.22, 0.05], [s * 1.1, -0.04, 0.05], [s * 0.9, -0.32, 0.05]], 0.09, { sides: 6, steps: 7 }), CLAY)));
  // It still glows in there.
  const core = rig.joint(urn);
  rig.shine(core, [lit(turned(URN.map(([y, r]) => [y * 0.95, r - 0.09]).slice(0, 7), 9), EMBER)]);
  const mouth = rig.joint(urn, 0, 0.72, 0);
  const gaze = rig.joint(mouth, 0, 0.13, 0.04);
  rig.put(mouth, [part(plate(Array.from({ length: 10 }, (_, i) => [Math.sin((i / 10) * TAU) * 0.6, Math.cos((i / 10) * TAU) * 0.6]), 0.05), '#241726', { p: [0, 0.08, 0], r: FLAT, ao: 0 })]);

  // Feathers of ash. Their ends have not gone out yet.
  const feather = (s, j, x, z, way, long, wide, n) => {
    const outline = (k, from = 0) => [[from, -wide * (from ? 0.95 : 0.35)], [long * 0.62, -wide * k], [long * 0.9, -wide * 0.62 * k], [long * k, 0], [long * 0.86, wide * 0.7 * k], [long * 0.55, wide * k], [from, wide * (from ? 0.95 : 0.35)]];
    const w = s > 0 ? way : Math.PI - way;
    const place = (y) => ({ p: [s * x, y, z], r: [Math.PI / 2, 0, w] });
    rig.put(j, [part(plate(outline(1), 0.05), (px, y, pz) => ash(px, pz, s * x, z, long), { ...place(n * 0.02), ao: 0, vary: 0.12 })]);
    rig.shine(j, [lit(plate(outline(1.07, long * 0.6), 0.03), EMBER, place(n * 0.02 - 0.02))]);
  };
  const tone = grade('#6d6676', '#f0ebe6', 0.05, 0.62);
  const ash = (x, z, x0, z0, long) => tone(0, Math.hypot(x - x0, z - z0) / long);
  const puff = (x, y, z, r, i) => part(rough(ico(r, 1), r * 0.16, i), i % 2 ? '#8d8694' : '#b4adb4', { p: [x, y, z], s: [1.15, 0.8, 1] });
  const wings = wingPair(rig, urn, [0.78, 0.2, -0.1], 1.15);
  for (const { s, arm, tip } of wings) {
    [[0.1, -0.1, -1.5, 1.15, 0.24], [0.42, -0.04, -1.38, 1.4, 0.26], [0.74, 0.02, -1.22, 1.5, 0.27], [1.05, 0.06, -1.05, 1.5, 0.27]].forEach((f, i) => feather(s, arm, ...f, i));
    [[0.12, 0.08, -0.86, 1.5, 0.26], [0.2, 0.12, -0.62, 1.45, 0.25], [0.24, 0.16, -0.36, 1.35, 0.23], [0.24, 0.2, -0.08, 1.15, 0.2], [0.2, 0.22, 0.22, 0.85, 0.17]].forEach((f, i) => feather(s, tip, ...f, i + 4));
    rig.put(arm, [puff(s * -0.05, 0.02, 0, 0.3, 2), puff(s * 0.34, 0.08, 0.04, 0.25, 3), puff(s * 0.7, 0.12, 0.08, 0.22, 4), puff(s * 1.02, 0.15, 0.1, 0.2, 5)]);
    rig.put(tip, [puff(s * 0.12, 0.16, 0.16, 0.2, 6)]);
  }
  // And what runs out below.
  const smoke = [[0, -0.86, -0.34], [0, -0.16, -0.42], [0, 0.0, -0.42], [0, 0.06, -0.36]].reduce((list, p) => [...list, rig.joint(list.at(-1) ?? urn, ...p)], []);
  smoke.forEach((j, i) => rig.put(j, [puff(0, 0, 0, [0.34, 0.27, 0.19, 0.12][i], i + 7), ...(i < 3 ? [puff(i % 2 ? 0.2 : -0.2, 0.05, -0.2, [0.2, 0.16, 0.1][i], i + 12)] : [])]));

  const heap = [
    part(rough(turned([[0, 1.15], [0.14, 0.92], [0.34, 0.5], [0.5, 0.16], [0.54, 0]], 11), 0.05, 4), grade('#8d8694', '#e6e0dc', 0, 0.45)),
    ...Array.from({ length: 9 }, (_, i) => part(plate([[-0.16, 0], [0, 0.07], [0.22, 0], [0, -0.07]], 0.03), i % 2 ? '#d8d2d0' : '#a49ca6', { p: [Math.sin(i * 2.4) * (1.1 + (i % 3) * 0.3), 0.03, Math.cos(i * 2.4) * (1.1 + (i % 3) * 0.3)], r: [Math.PI / 2, 0, i * 1.3], ao: 0 })),
  ];
  return [
    flight(rig, { body, wings, beat: 0.75, spread: 0.42, dive: 0.45, fold: 0, bob: 0.13, rear: 0.22, push: 0.45 }),
    pose(urn, { rest: [0.5], crouch: [-0.85, 0, 0, 0, 0.12], fly: [0.55], draw: [-0.75, 0, 0, 0, 0.1], loose: [0.35], hit: [-0.5, 0, 0.3], guard: [0.2], death: [-0.5] }), swing(urn, [0.05, 0, 0.05], 1.5),
    (a) => {
      // In with it, till it hums; and out.
      const inn = Math.max(a.tense, a.guard * 0.4) * a.live;
      const out = a.burst;
      const gone = ease(Math.min(1, a.death / 0.7));
      for (const { s, arm, tip } of wings) {
        arm.scale.setScalar(Math.max(0.001, (1 - inn * 0.86 + out * 0.16) * (1 - gone)));
        arm.position.x -= s * inn * 0.25;
        tip.rotation.y -= s * inn * 0.8;
      }
      smoke[0].scale.setScalar(Math.max(0.001, (1 - inn * 0.8 + out * 0.2) * (1 - gone)));
      urn.scale.setScalar(1 + inn * 0.12 - out * 0.05);
      core.scale.setScalar(Math.max(0.001, (1 + inn * 0.03) * (1 - ease(Math.min(1, Math.max(0, a.death - 0.3) / 0.25)))));
      mouth.scale.setScalar(a.death > 0.4 ? 0.001 : 1);
      // Down, and to pieces.
      const drop = Math.min(1, a.death / 0.42) ** 2;
      urn.position.y -= drop * 1.0;
      const burst = ease(Math.min(1, Math.max(0, (a.death - 0.4) / 0.26)));
      neck.position.x += burst * 0.55;
      neck.position.y += Math.sin(burst * Math.PI) * 0.35 - burst * 0.5;
      neck.position.z += burst * 1.5;
      neck.rotation.x += burst * 1.15;
      neck.rotation.z -= burst * 0.4;
      shards.forEach(({ j, way }, i) => {
        const open = burst * (1.25 + (i % 3) * 0.12) + inn * 0.05;
        across.set(Math.cos(way), 0, -Math.sin(way));
        j.quaternion.setFromAxisAngle(across, open);
        const far = burst * (0.62 + (i % 2) * 0.35) + inn * 0.05;
        j.position.set(Math.sin(way) * far, burst * 0.12, Math.cos(way) * far);
      });
    },
    trail(smoke, { sway: [0.08, 0.3, 0], speed: 2.2, lag: 0.9, drag: 0.12 }), pose(smoke[0], { rest: [-0.35], fly: [0.5] }),
    remains(rig, heap, { from: 0.42, till: 0.75 }),
    pose(gaze, { rest: [-Math.PI / 2] }),
    eyes(rig, gaze, [0.23, 0, 0], { look: 'angry', r: 0.19, color: '#ffb83e', socket: '#241726', turn: 0, tilt: 0 }),
  ];
}, { size: 1.0, light: 1.35, rough: 0.9, throws: { tint: '#ff7a3c', spark: '#e8e2de', size: 1.1, trail: 2.4, mouth: [2.2, 0.9], lands: 'spores' } });

const BONE = '#f4e6c8';
const FIRE = '#f08436';
const PAPER = '#ffeccb';
const SEA = '#4fa6a0';

/** They tied their dead to the wind, and most of them went. This one has not let go of the string, and takes it for walks. */
export const graveKite = creature((rig) => {
  const body = rig.joint(null, 0, 2.05, -0.55);
  const sail = rig.joint(body);
  // Built upright, facing forward: top, two sides that bend back, and a long lower tip.
  const [top, side, tip, mid] = [[0, 0.95, 0], [0.9, 0.28, -0.26], [0, -1.35, -0.05], [0, 0.16, 0.12]];
  const panel = (s, a, b, color) => {
    const at = (p) => [p[0] * s, p[1], p[2]];
    return part(cloth((u, v) => {
      const [p, q] = [at(a).map((n, i) => n + (at(b)[i] - n) * u), mid];
      return q.map((n, i) => n + (p[i] - n) * v);
    }, 3, 3), color, { ao: 0 });
  };
  rig.put(sail, [
    panel(-1, top, side, FIRE), panel(1, top, side, PAPER),
    panel(-1, side, tip, PAPER), panel(1, side, tip, FIRE),
    // A hem all round, and one spine behind it, bent like a bow.
    ...[[top, side], [side, tip]].flatMap(([a, b]) => SIDES.map((s) => part(tube([[a[0] * s, a[1], a[2]], [((a[0] + b[0]) / 2) * s, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [b[0] * s, b[1], b[2]]], 0.05, { sides: 5, steps: 3 }), '#8a3a2c', { ao: 0 }))),
    part(tube([[0, 1.05, -0.02], [0, 0.1, -0.12], [0, -1.43, -0.08]], 0.05, { sides: 5, steps: 5 }), BONE),
    // A mouth somebody painted on it so that it would look cheerful.
    part(plate([[-0.34, -0.2], [-0.2, -0.3], [-0.1, -0.24], [0, -0.32], [0.1, -0.24], [0.2, -0.3], [0.34, -0.2], [0.24, -0.46], [0.1, -0.42], [0, -0.54], [-0.1, -0.42], [-0.24, -0.46]], 0.04), '#4a1a24', { p: [0, 0.05, 0.12], r: [0.02, 0, 0], ao: 0 }),
    ...SIDES.map((s) => part(plate([[0, 0], [0.16, 0.16], [0.2, -0.16]].map(([x, y]) => [x * s, y]), 0.05), FIRE, { p: [s * 0.88, 0.28, -0.26] })),
  ]);
  // The string, its bows, and who is on the other end.
  const links = [1, 2, 3, 4].map(() => rig.joint());
  const grip = rig.joint(null, 0, 0.28, 0.75);
  const LINE = [new Vector3(0, -1.38, -0.06), new Vector3(0, 0.16, -0.02)];
  const hang = [[0, 0.72, -0.4], [0.12, 0.6, -0.1], [-0.1, 0.5, 0.2], [0.04, 0.45, 0.5]];
  links.forEach((j, i) => { j.position.set(...hang[i]); j.userData.rest.copy(j.position); });
  rig.span(sail, LINE[0].toArray(), links[0], [0, 0, 0], 0.035, 0.035, BONE, { seg: 4 });
  links.slice(1).forEach((j, i) => rig.span(links[i], [0, 0, 0], j, [0, 0, 0], 0.035, 0.035, BONE, { seg: 4 }));
  rig.span(links[3], [0, 0, 0], grip, LINE[1].toArray(), 0.035, 0.035, BONE, { seg: 4 });
  links.slice(0, 3).forEach((j, i) => rig.put(j, [
    ...SIDES.map((s) => part(slab([[0, 0], [s * 0.26, 0.15], [s * 0.3, -0.15]], 0.09, 0.02), i % 2 ? FIRE : SEA, { r: [-0.7, 0, s * 0.1], ao: 0 })),
    part(ico(0.07, 0), BONE),
  ]));
  rig.put(grip, [
    part(taper(0.4, 0.3, 0.2, 0.42, 0.3), BONE, { p: [0, 0.04, 0] }),
    // The cuff it was buried in.
    ...[[0.07, -0.62, 0.07], [-0.08, -0.55, 0.055]].map(([x, z, r]) => part(tube([[x, 0.04, -0.14], [x * 1.1, 0.12, z]], r, { sides: 5, steps: 1 }), BONE)),
    part(turned([[-0.2, 0.28], [0.12, 0.19]], 7), SEA, { p: [0, 0.08, -0.34], r: [Math.PI / 2 + 0.15, 0, 0] }),
  ]);
  // It runs on its fingers.
  const fingers = [[-0.18, 1, 0], [-0.06, 1.12, 2.1], [0.07, 1.08, 4.2], [0.19, 0.94, 1], [0.24, 0.7, 3]].map(([x, long, lag], i) => {
    const j = rig.joint(grip, x, 0.06, i < 4 ? 0.17 : -0.04);
    const out = i < 4 ? x * 0.35 : 0.24;
    rig.put(j, [part(tube([[0, 0, 0], [out * 0.6, 0.17 * long, 0.24 * long], [out, 0.06, 0.44 * long], [out * 1.05, -0.3, 0.46 * long]], (t) => 0.075 - t * 0.02, { sides: 5, steps: 6 }), BONE)]);
    return [
      (a) => { j.rotation.x -= Math.max(0, Math.sin(a.stride * 7 + lag)) * 0.5 * a.go; },
      // Standing about it drums on the ground: it has been a long time.
      (a) => { j.rotation.x -= Math.max(0, Math.sin(a.time * 6 - i * 0.7)) * 0.3 * a.calm; },
      pose(j, { wind: [-0.5, 0, 0], strike: [-0.45, i < 4 ? x * 1.6 : 0.3, 0], crouch: [0.15], fly: [-0.5], death: [-0.35, x * 2.5, 0] }),
    ];
  });
  const [a0, b0] = [new Vector3(), new Vector3()];
  return [
    float(rig, { body, bob: 0.12, lean: -0.12, rear: 0.1, push: 0.35, sink: 0.2, fall: 'none' }),
    pose(body, { crouch: [0, 0, 0, 0, 0.35, -0.3], fly: [0, 0, 0, 0, -1.0, 1.1], wind: [0, 0, 0, 0, 0.1, -0.3], strike: [0, 0, 0, 0, 0.05, -0.1], death: [0, 0, 0, 0.1, -1.85, -0.1] }),
    // It leans on the wind; a dive is what happens when it stops leaning.
    pose(sail, { rest: [-0.14], wind: [-0.65, 0, 0.5], strike: [0.2, 0, -0.25], crouch: [-0.75], fly: [1.25], hit: [-0.7, 0, 0.5], guard: [0.3], death: [-1.42, 0.3, 0.5] }), swing(sail, [0.05, 0.08, 0.14], 1.5),
    (a) => { sail.rotation.z += Math.sin(a.death * 9) * 0.5 * a.live; },
    pose(grip, { wind: [-1.0, 0, 0, 0.55, 1.35, -0.5], strike: [0.1, 0, 0, 0, 0, 1.35], crouch: [0.1, 0, 0, 0, -0.03, 0.1], fly: [0.3, 0, 0, 0, 0.5, -0.7], hit: [-0.2, 0.5], guard: [0, 0, 0, 0, 0, -0.3], death: [0, 0.5, 0.1, 0.25, -0.06, 0.35] }), above(grip, [0, -0.24, 0.6], 0.02), above(grip, [0, -0.1, -0.5], 0.06),
    (a) => { grip.position.y += Math.abs(Math.sin(a.stride * 3.5)) * 0.06 * a.go; grip.rotation.y += Math.sin(a.stride * 3.5) * 0.15 * a.go; },
    fingers,
    (a) => {
      a0.copy(LINE[0]).applyEuler(sail.rotation).add(sail.position).applyEuler(body.rotation).add(body.position);
      b0.copy(LINE[1]).applyEuler(grip.rotation).add(grip.position);
      const slack = (1 - Math.max(a.burst, a.tense, a.fly)) * (1 - a.death * 0.6);
      links.forEach((j, i) => {
        const k = (i + 1) / 5;
        const bow = Math.sin(k * Math.PI);
        j.position.lerpVectors(a0, b0, k);
        j.position.x += Math.sin(a.time * 2.2 - i * 1.1) * 0.1 * bow * a.live + a.death * Math.sin(i * 2.4) * 0.35;
        j.position.y = Math.max(0.06, j.position.y - bow * 0.28 * slack);
        j.rotation.y += Math.sin(a.time * 1.7 - i) * 0.5 * a.live + i;
      });
    },
    eyes(rig, sail, [0.27, 0.26, 0.1], { look: 'angry', r: 0.17, color: '#ffe27a', socket: '#4a1a24', turn: 0.15, tilt: -0.05 }),
  ];
}, { size: 1, light: 1.3, rough: 0.9 });

const PINE = '#e6bd84';

/** Its string broke. It came down hard, on its own wings, and has been trying to get up again ever since. */
export const groundedCoffin = creature((rig) => {
  const body = rig.joint(null, 0, 0.72, 0);
  // Seen from above, z to the head.
  const outline = (k, z0, z1) => {
    const all = [[-0.24, -0.98], [-0.48, 0.3], [-0.3, 0.98], [0.3, 0.98], [0.48, 0.3], [0.24, -0.98]];
    const cut = z0 > -0.98 ? [[-0.42, z0], ...all.slice(1, 5), [0.42, z0]] : z1 < 0.98 ? [all[0], [-0.42, z1], [0.42, z1], all[5]] : all;
    return cut.map(([x, z]) => [x * k, z * k]);
  };
  const wood = grade(shade(PINE, 0.7), PINE, -0.3, 0.2);
  rig.put(body, [
    part(slab(outline(1, -0.98, 0.98), 0.46, 0.03), wood, { p: [0, 0, 0], r: FLAT }),
    part(plate(outline(0.86, 0.02, 0.98), 0.02), '#2c1220', { p: [0, 0.235, 0.05], r: FLAT, ao: 0 }),
    // The lower half of the lid stays shut.
    part(slab(outline(1.06, -0.98, -0.02), 0.14, 0.03), PINE, { p: [0, 0.3, 0], r: FLAT, ao: 0 }),
    part(slab([[-0.17, -0.82], [-0.27, -0.12], [0.27, -0.12], [0.17, -0.82]], 0.05, 0.01), SEA, { p: [0, 0.385, 0], r: FLAT, ao: 0 }),
    // Rope handles, and the ring the string was tied to.
    ...SIDES.map((s) => part(torus(0.13, 0.035, 7), BONE, { p: [s * 0.4, 0.02, -0.35], r: [0, Math.PI / 2, 0] })),
    part(torus(0.13, 0.04, 8), '#8d97a6', { p: [0, 0.45, -0.86], r: [0.5, 0, 0] }),
    // A satin pillow.
    part(ico(0.3, 1), PAPER, { p: [0, 0.18, 0.5], s: [0.9, 0.42, 0.55] }),
  ]);
  const face = rig.joint(body);
  const lid = rig.joint(body, 0, 0.3, 0);
  rig.put(lid, [
    part(slab(outline(1.06, 0, 0.98), 0.14, 0.03), PINE, { r: FLAT, ao: 0 }),
    part(plate(outline(0.92, 0.03, 0.98), 0.02), '#7c2f36', { p: [0, -0.075, 0.03], r: FLAT, ao: 0 }),
    part(slab([[-0.3, 0.1], [-0.32, 0.3], [-0.2, 0.8], [0.2, 0.8], [0.32, 0.3], [0.3, 0.1]], 0.05, 0.01), SEA, { p: [0, 0.085, 0], r: FLAT, ao: 0 }),
  ]);
  // What is left of the wings, hung on the broken spars that it walks on now.
  const wings = SIDES.map((s) => {
    const j = rig.joint(body, s * 0.42, 0.24, 0.3);
    const [front, elbow, back, low] = [[0, 0.02, 0.2], [s * 0.72, 0.52, 0.26], [-s * 0.08, 0, -0.95], [s * 0.72, 0.02, -0.62]];
    const mix = (p, q, k) => p.map((n, i) => n + (q[i] - n) * k);
    const at = (u, v) => {
      const p = mix(mix(front, elbow, u), mix(back, low, u), v);
      // Torn along its hind edge.
      const torn = v > 0.99 ? (Math.round(u * 6) % 2 ? 0.26 : -0.04) : 0;
      return [p[0], p[1] + torn * 0.3, p[2] + torn];
    };
    const strip = (v0, v1, color, n) => part(cloth((u, v) => at(s > 0 ? u : 1 - u, v0 + (v1 - v0) * v), 6, n), color, { ao: 0 });
    rig.put(j, [strip(0, 0.36, SEA, 2), strip(0.36, 0.6, PAPER, 1), strip(0.6, 1, SEA, 2)]);
    return j;
  });
  const cord = [0, 1, 2].reduce((list, i) => [...list, rig.joint(list[i - 1] ?? null, 0, i ? 0 : 0.06, i ? -0.34 : -1.05)], []);
  cord.forEach((j, i) => i < 2 && rig.span(j, [0, 0, 0], cord[i + 1], [0, 0, 0], 0.035, 0.035, BONE, { seg: 4 }));
  rig.span(body, [0, 0.36, -0.9], cord[0], [0, 0, 0], 0.035, 0.035, BONE, { seg: 4 });
  return [
    fourLegs(rig, {
      body, gait: 'amble', step: 0.55, lift: 0.26, rear: 0.5, bob: 0.07, roll: 0.1, push: 0.3, sink: 0.25, fall: 'none',
      front: { hip: [0.42, 0.2, 0.42], foot: [1.2, 0.82] }, back: { hip: [0.26, 0.1, -0.7], foot: [0.72, -1.0] },
      leg: [0.1, 0.085, 0.06], color: BONE, bend: [0.22, 0.52, 0.02, 1], shoe: () => [part(ico(0.1, 0), '#8a3a2c', { p: [0, 0.09, 0] })],
    }),
    pose(body, { rest: [-0.12], death: [0.12, 0, 0, 0, -0.48] }),
    pose(lid, { rest: [-0.5], rise: [-0.75], slam: [0.5], wind: [-0.6], strike: [0.45], draw: [-0.9], loose: [0.5], hit: [0.35], guard: [0.45], go: [0.12] }),
    // In the end it falls open, and there is nobody in it.
    (a) => { const k = ease(Math.min(1, a.death * 1.5)); lid.rotation.x -= k * 2.45; lid.position.y += k * 0.12; },
    // The lid claps while it crawls.
    (a) => { lid.rotation.x -= (Math.max(0, Math.sin((a.turns ?? 0) * TAU * 2)) * 0.22 * a.go + Math.max(0, Math.sin(a.time * 2.4)) * 0.08 * a.calm); },
    wings.map((j, i) => {
      const s = SIDES[i];
      return [pose(j, { rise: [0, 0, s * 0.35], slam: [0, 0, -s * 0.3], draw: [0, 0, s * 0.65], loose: [0, 0, -s * 0.35], death: [0, 0, -s * 0.38], guard: [0, 0, -s * 0.2] }), swing(j, [0, 0, 0.05], 2.4, i * 2), inStep(j, [0, 0, 0.12], { lag: i * 2 })];
    }),
    swing(cord[1], [0, 0.3, 0], 2), swing(cord[2], [0, 0.3, 0], 2, 1),
    pose(face, { slam: [0, 0, 0, 0, -0.2], strike: [0, 0, 0, 0, -0.2], loose: [0, 0, 0, 0, -0.2], guard: [0, 0, 0, 0, -0.2], hit: [0, 0, 0, 0, -0.15], death: [0, 0, 0, 0, -0.1, 0, -1] }),
    eyes(rig, face, [0.19, 0.36, 0.66], { look: 'slit', r: 0.17, color: '#ffc83e', socket: '#2c1220', turn: 0.15, tilt: -0.85 }),
  ];
}, { size: 1, light: 1.4, rough: 0.85 });
