import { footfall } from '../monsters/rig.js';
import { ease } from '../kit.js';
import {
  FLAT, SIDES, TAU, above, along, arm, belly, box, creature, cyl, disc, eyes, flight, glance, grade, hull, ico, inStep, lit, octa, part, plate, pose, remains, rough, shade, slab, spray, stretch, swing, taper, torus, trail, tube, turned, wingPair,
} from './kit.js';

const KELP = '#7d8a34';
const LEAF = '#d3b446';
const DEEP = '#3f5230';
const SKIN = '#b3a640';
const STONE = '#e2d4b6';
const CLOTH = '#b8344c';
const GOLD = '#f0b84e';

/** A blade of kelp from its stalk at the origin down to its tip at y = -long, `wide` across. */
const blade = (long, wide, bend = 0.12) => hull([[0, 0, wide * 0.2, 0.03], [long * 0.25, bend * 0.5, wide * 0.5, 0.035], [long * 0.6, bend, wide * 0.44, 0.03], [long, bend * 0.4, wide * 0.06, 0.015]], 4);

/**
 * It knelt down at the altar to pray and has not got to the end. The slab was laid across its back so long ago that
 * nobody could say where one stops. What hangs from its chin is the prayer.
 */
export const kelpFather = creature((rig) => {
  const base = rig.joint();
  const body = rig.joint(base, 0, 1.3, -0.1);
  const bark = grade(DEEP, KELP, -0.7, 0.4);
  rig.put(body, [
    // A bowed back, and shoulders that have carried it.
    part(rough(hull([[-1.05, -0.14, 0.4, 0.36], [-0.6, 0.02, 0.86, 0.5], [0.1, 0.06, 1.0, 0.5], [0.7, 0.08, 0.86, 0.44], [1.0, 0.04, 0.4, 0.3]], 9), 0.05, 3), bark),
    ...SIDES.map((s) => part(rough(ico(0.5, 1), 0.05, 7), bark, { p: [s * 0.86, 0.02, 0.5], s: [1, 0.95, 1] })),
  ]);
  // The table of the altar, chipped at the corners, with a runner of cloth over it. It is in two halves, and nobody will know until the end.
  const [left, right] = SIDES.map((s) => {
    const j = rig.joint(body, 0, 0.5, -0.24);
    const m = (pts) => pts.map(([x, z]) => [s * x, z]);
    rig.put(j, [
      part(slab(m([[0, -0.8], [1.1, -0.8], [1.24, -0.68], [1.24, 0.6], [1.06, 0.78], [0, 0.78]]), 0.26, 0.04), grade('#94887c', STONE, -0.02, 0.2), { p: [0, 0.1, 0], r: FLAT, ao: 0 }),
      part(slab(m([[0, -0.64], [1.0, -0.64], [1.0, 0.62], [0, 0.62]]), 0.16, 0.03), '#a2957f', { p: [0, -0.1, 0], r: FLAT, ao: 0 }),
      part(torus(0.36, 0.03, 4), '#b5a689', { p: [s * 0.82, 0.235, 0], r: [Math.PI / 2, 0, 0], s: [0.8, 1.7, 1], ao: 0 }),
      part(box(0.42, 0.05, 1.62), CLOTH, { p: [s * 0.2, 0.245, 0], ao: 0 }), part(box(0.07, 0.06, 1.64), GOLD, { p: [s * 0.38, 0.25, 0], ao: 0 }),
      ...SIDES.map((f) => part(slab(m([[0, 0], [0.42, 0], [0.42, -0.4], [0, -0.6]]), 0.05, 0.01), CLOTH, { p: [0, 0.25, f * 0.81], r: [f * 0.12, 0, 0], ao: 0 })),
      part(torus(0.24, 0.035, 5, Math.PI), GOLD, { p: [0, 0.28, 0], r: [Math.PI / 2, 0, -s * Math.PI / 2], ao: 0 }),
    ]);
    return j;
  });
  // An offering bowl: half a shell.
  rig.put(right, [
    part(turned([[0, 0.14], [0.05, 0.26], [0.15, 0.34]], 8), '#ffd9c4', { p: [0.8, 0.23, 0.3] }), part(plate(disc(0.3, 8), 0.02), '#8c4a5c', { p: [0.8, 0.365, 0.3], r: FLAT, ao: 0 }),
    ...[[-0.06, 0.08], [0.1, -0.02], [0, -0.1]].map(([x, z]) => part(ico(0.085, 0), '#fff6ee', { p: [0.8 + x, 0.4, 0.3 + z], ao: 0 })),
  ]);
  // Blades hang over the edge of the slab on every side, as an altar cloth would.
  const fringe = [[0, 1, 0], [0, -1, Math.PI], [1, 0, Math.PI / 2], [-1, 0, -Math.PI / 2]].map(([x, z, turn], k) => {
    const j = rig.joint(body, x * 1.18, 0.44, z * 0.74 - 0.24);
    const wide = z ? 2.2 : 1.3;
    const n = z ? 7 : 4;
    rig.put(j, Array.from({ length: n }, (_, i) => {
      const u = (i / (n - 1) - 0.5) * wide;
      const long = 0.55 + ((i * 3 + k) % 4) * 0.13;
      if (z > 0 && Math.abs(u) < 0.7) return null;
      // Down, and turned to face outwards.
      return part(blade(long, 0.36), i % 2 ? LEAF : KELP, { p: [z ? u : 0, 0, z ? 0 : u], r: [Math.PI / 2 - 0.14, 0, -turn], vary: 0.14, ao: 0 });
    }).filter(Boolean));
    return { j, x, z };
  });
  // Lights of its own: the floats of the kelp.
  const lights = [[-0.92, -0.38, 0.42], [-0.72, 0.38, 0.22], [0.9, -0.42, 0.32]].map(([x, z, h], i) => {
    const j = rig.joint(x < 0 ? left : right, x, 0.22, z);
    rig.put(j, [part(turned([[0, 0.17], [0.06, 0.12], [0.1, 0.05]], 6), GOLD, { ao: 0 }), part(cyl(0.05, 0.06, h, 5), LEAF, { p: [0, h / 2, 0], ao: 0 })]);
    rig.shine(j, [lit(turned([[0, 0.05], [0.08, 0.105], [0.17, 0.11], [0.3, 0]], 7), '#e2f58c', { p: [0, h, 0] })]);
    return { j, i };
  });
  // Two stems behind it lean together into the arch of a window.
  const stems = SIDES.map((s) => {
    const j = rig.joint(body, s * 0.98, 0.5, -0.94);
    const path = [[0, 0, 0], [s * 0.12, 0.7, -0.06], [-s * 0.1, 1.35, -0.08], [-s * 0.62, 1.86, -0.06], [-s * 0.95, 2.14, -0.04]];
    rig.put(j, [
      part(tube(path, (t) => 0.16 - t * 0.06, { sides: 6, steps: 10 }), grade(KELP, SKIN, 0, 1.8), { ao: 0 }),
      // Leaves up the outside, floats up the inside.
      ...[[0.1, 0.3, 1.5], [0.14, 0.7, 1.35], [0.04, 1.1, 1.1], [-0.12, 1.42, 0.8], [-0.4, 1.7, 0.45], [-0.72, 1.98, 0.1]].map(([x, y, turn], i) => part(blade(0.78 - i * 0.04, 0.4), i % 2 ? LEAF : KELP, { p: [s * x, y, -0.05], r: [-Math.PI / 2, s * turn, 0], vary: 0.12, ao: 0 })),
      ...[[-0.06, 0.62], [-0.1, 1.05], [-0.42, 1.48]].map(([x, y]) => part(ico(0.1, 0), '#eee6a0', { p: [s * x, y, 0.08], ao: 0 })),
    ]);
    return j;
  });

  const head = rig.joint(body, 0, 0.3, 1.12);
  rig.put(head, [
    part(rough(hull([[-0.3, 0.1, 0.4, 0.4], [0.0, 0.12, 0.5, 0.5], [0.34, 0.04, 0.42, 0.42], [0.56, -0.06, 0.22, 0.24]], 8), 0.03, 5), grade(KELP, SKIN, -0.4, 0.4)),
    // Brows like roots, and a long nose.
    ...SIDES.map((s) => part(tube([[s * 0.06, 0.3, 0.5], [s * 0.26, 0.42, 0.44], [s * 0.52, 0.24, 0.2]], 0.085, { sides: 5, steps: 4 }), LEAF, { ao: 0 })),
    part(taper(0.13, 0.26, 0.5, 0.14, 0.3), '#cdc05a', { p: [0, 0.1, 0.62], r: [-0.55, 0, 0], ao: 0 }),
    part(tube([[-0.17, -0.2, 0.66], [0, -0.16, 0.72], [0.17, -0.2, 0.66]], 0.05, { sides: 4, steps: 3 }), '#26301c', { ao: 0 }),
    // Hair of blades, parted in the middle.
    ...SIDES.flatMap((s) => [0, 1, 2].map((i) => part(blade(0.78 - i * 0.06, 0.38, -0.1), i % 2 ? LEAF : KELP, { p: [s * (0.16 + i * 0.1), 0.52 - i * 0.05, 0.08 - i * 0.16], r: [0.75, s * (1.35 + i * 0.25), 0], ao: 0, vary: 0.12 }))),
  ]);
  // The prayer: down from the chin, over the floor and on.
  const spine = [[0, -0.3, 0.5], [0, -0.8, 0.6], [0, -1.3, 0.72], [0, -1.44, 0.98], [0, -1.44, 1.24]];
  const beard = spine.reduce((list, p, i) => [...list, rig.joint(list[i - 1] ?? head, ...p.map((n, k) => n - (spine[i - 1]?.[k] ?? 0)))], []);
  const run = along(0, beard, [0, 0.5, 1.0, 1.3, 1.56]);
  rig.soft(head, [-0.3, -0.15, 0, 0.15, 0.3].flatMap((x, i) => {
    const ends = i === 2 ? 5 : i % 2 ? 4 : 3;
    const path = spine.slice(0, ends).map(([, y, z], k) => [x * (1 + k * 0.28), y + (k > 2 ? i * 0.015 : 0), z - Math.abs(x) * 0.4]);
    return [part(tube(path, (t) => 0.13 * (0.7 + Math.sin(t * Math.PI) * 0.6) * (1 - t * 0.55), { sides: 4, steps: ends * 2, squash: 0.45 }), i % 2 ? LEAF : KELP, { vary: 0.12, ao: 0 })];
  }), (x, y, z) => run(Math.max(0, -0.3 - y + (y < -1.2 ? Math.max(0, z - 0.72) : 0)), 0, 0));

  const hands = SIDES.map((s) => {
    const { hand } = arm(rig, { s, from: body, shoulder: [0.92, 0.02, 0.5], hand: [1.24, -1.02, 0.95], r: [0.36, 0.34, 0.24], color: bark, bend: [0.38, 0.12, -0.12] });
    rig.put(hand, [
      part(rough(ico(0.33, 1), 0.03, 2), grade(KELP, SKIN, -0.2, 0.25), { s: [1.05, 0.8, 1.1] }),
      ...[-1, 0, 1].map((f) => part(tube([[f * 0.17, 0.02, 0.2], [f * 0.21, 0.04, 0.48], [f * 0.2, -0.16, 0.6]], (t) => 0.12 - t * 0.05, { sides: 5, steps: 3 }), SKIN, { ao: 0 })),
      part(tube([[-s * 0.24, 0, 0.05], [-s * 0.42, 0.02, 0.2], [-s * 0.4, -0.06, 0.36]], (t) => 0.11 - t * 0.04, { sides: 5, steps: 3 }), SKIN, { ao: 0 }),
      part(torus(0.27, 0.08, 7), LEAF, { p: [0, 0.05, -0.2], ao: 0 }),
    ]);
    return hand;
  });
  // On its knees, shins flat behind it.
  const knees = SIDES.map((s) => {
    const j = rig.joint(null, s * 0.66, 0, -0.35);
    rig.span(body, [s * 0.55, -0.12, -0.72], j, [0, 0.34, 0.05], 0.44, 0.38, bark, { seg: 7 });
    rig.put(j, [part(rough(ico(0.4, 1), 0.03, 4), bark, { p: [0, 0.42, 0.06] }), part(hull([[-1.1, 0.2, 0.16, 0.2], [-0.8, 0.22, 0.24, 0.2], [0, 0.32, 0.34, 0.32]], 7), bark)]);
    return { j, s };
  });
  const step = 0.75;
  return [
    (a) => {
      a.turns = (a.stride * 0.6) / step;
      a.sway = Math.sin(a.turns * TAU) * a.go;
      knees.forEach(({ j, s }) => {
        const [ahead, up] = footfall(a.turns + (s > 0 ? 0.5 : 0), step, 0.6);
        j.position.z += ahead * a.go + a.death * -0.25;
        j.position.y += up * 0.16 * a.go;
        j.position.x += s * a.death * 0.2;
      });
      hands.forEach((h, i) => {
        const s = SIDES[i];
        const [ahead, up] = footfall(a.turns + (s > 0 ? 0 : 0.5), step, 0.6);
        h.position.z += ahead * a.go;
        h.position.y += up * 0.34 * a.go;
      });
      const down = ease(Math.min(1, a.death * 1.35));
      body.position.x += a.shake;
      body.position.y += a.breath * 0.03 + Math.abs(a.sway) * 0.05 - down * 0.72 - a.guard * 0.2 + a.rise * 0.32 + a.draw * 0.12 - a.slam * 0.16;
      body.position.z += (a.strike + a.slam) * 0.3 - (a.wind + a.rise) * 0.22 - a.hit * 0.2;
      body.rotation.z += a.sway * 0.06 - a.wind * 0.12 + a.strike * 0.12;
      body.rotation.x += a.slam * 0.2 - a.rise * 0.42 - a.draw * 0.12 + a.loose * 0.08 - a.hit * 0.12 + a.guard * 0.08 + down * 0.1;
      body.rotation.y += -a.wind * -0.42 - a.strike * 0.5;
    },
    pose(head, { rest: [-0.34], wind: [-0.2, -0.4], strike: [0.1, 0.4], rise: [-0.2, 0, 0, 0, 0.1], slam: [0.4], draw: [0.55, 0, 0, 0, -0.14], loose: [-0.5, 0, 0, 0, 0.16, 0.1], hit: [-0.35, 0.2], guard: [0.5, 0, 0, 0, -0.1], death: [0.5, 0, 0, 0, -0.36, 0.12] }),
    glance(head, { wide: 0.16, speed: 0.35 }), swing(head, [0.04], 0.9), inStep(head, [0.03, 0, 0.05]),
    hands.map((h, i) => {
      const s = SIDES[i];
      return [
        pose(h, {
          wind: s > 0 ? [-0.6, 0.5, 0, 0.75, 1.75, -0.9] : [0, 0, 0, 0, 0, 0.1], strike: s > 0 ? [0.1, -0.8, 0, -1.35, 0.12, 0.95] : [0, 0, 0, 0.1, 0, -0.2],
          rise: [-1.3, -s * 0.5, 0, -s * 0.98, 2.5, -0.05], slam: [0.1, -s * 0.5, 0, -s * 0.92, 0.1, 0.85],
          // Folded, and then thrown open.
          draw: [-1.45, -s * 0.2, 0, -s * 1.02, 0.95, 0.72], loose: [-0.9, s * 0.6, 0, s * 0.62, 1.35, 0.05],
          hit: [0, 0, 0, s * 0.15, 0.2, -0.2], guard: [-1.2, 0, 0, -s * 0.75, 0.75, 0.45], death: [0, s * 0.2, 0, s * 0.3, 0.72, 0.45],
        }), above(h, [0, 0, 0.1], 0.26), above(h, [0, -0.1, 0.55], 0.1),
      ];
    }),
    trail(beard.slice(1, 3), { sway: [0.04, 0, 0.06], speed: 1.1, whip: [-0.1, 0, 0] }), trail(beard.slice(3), { sway: [0, 0.2, 0], speed: 1.1, whip: [0, 0.2, 0] }),
    // Whatever the head does, the end of it lies on the floor, and all of it once he has laid his face there.
    pose(beard[0], { death: [-1.3] }), pose(beard[2], { death: [1.1] }),
    beard.map((j, i) => (i > 1 ? above(j, [0, 0, 0], 0.08) : null)),
    fringe.map(({ j, x, z }, i) => (a) => {
      const k = 0.05 + Math.sin(a.time * 1.3 + i * 1.4) * 0.05 * a.live + a.go * 0.06 + a.slam * 0.5 + a.strike * 0.3 + a.rise * 0.25 + a.death * 0.9;
      j.rotation.x -= z * k;
      j.rotation.z += x * k;
    }),
    lights.map(({ j, i }) => [swing(j, [0.07, 0, 0.09], 1.5, i * 1.9), pose(j, { draw: [0, 0, 0, 0, 0.1, 0, 0.35], slam: [0.35, 0, 0.1], death: [0.6 - i * 0.5, 0, i % 2 ? 1.1 : -1.2] })]),
    // The altar breaks across his back.
    [left, right].map((j, i) => pose(j, { hit: [0, 0, -SIDES[i] * 0.03], death: [0.05, 0, -SIDES[i] * 0.42, 0, 0.1] })),
    // The arch opens with the arms, and falls apart at the end.
    stems.map((j, i) => {
      const s = SIDES[i];
      return [pose(j, { wind: [-0.1, 0, 0.12], strike: [0.2, 0, -0.12], rise: [-0.12, 0, s * 0.1], slam: [0.45, 0, 0], draw: [-0.08, 0, s * 0.12], loose: [0.1, 0, -s * 0.75], hit: [-0.2, 0, -s * 0.1], guard: [0.15], death: [0.15 - i * 0.5, 0, -s * (1.5 - i * 0.12), 0, -0.1] }), swing(j, [0.05, 0, 0.05], 0.9, i * 1.3), inStep(j, [0.04, 0, 0.05], { lag: 0.7 })];
    }),
    eyes(rig, head, [0.22, 0.22, 0.5], { look: 'sad', r: 0.14, color: '#f4ff9c', socket: '#26301c', turn: 0.4, tilt: -0.4 }),
  ];
}, { size: 0.92, light: 1.1, rough: 0.8, height: 4, throws: { tint: '#c8e86a', spark: '#f6ffc0', size: 1.15, trail: 1, mouth: [1.6, 1.5] } });

const LEAD = '#2b2140';
const GLASS = ['#f2b33c', '#e2455c', '#3fb8c8', '#f7e08a', '#7a5ad0', '#f07a3c', '#58c07a'];

/** The great window of the cathedral came down one day. The light in it did not want to stop falling, and learned to swim. */
export const rayOfLight = creature((rig) => {
  const body = rig.joint(null, 0, 1.05, 0);
  // Panes: outlines on the ground plane [x, z], each cut a little smaller than its place so that the lead shows.
  const pane = (pts, color, y = 0.06) => {
    const [cx, cz] = [0, 1].map((k) => pts.reduce((sum, p) => sum + p[k], 0) / pts.length);
    return part(plate(pts.map(([x, z]) => [cx + (x - cx) * 0.84, cz + (z - cz) * 0.84]), 0.04), color, { p: [0, y, 0], r: FLAT, ao: 0, vary: 0.12 });
  };
  const sheet = (pts, thick = 0.1) => part(slab(pts, thick, 0.025), LEAD, { r: FLAT, ao: 0 });
  rig.put(body, [
    part(hull([[-0.72, 0, 0.05, 0.05], [-0.4, 0, 0.36, 0.11], [0, 0, 0.5, 0.15], [0.42, 0, 0.42, 0.13], [0.62, 0, 0.26, 0.09]], 8), LEAD),
    // Its two horns are the finials of the frame.
    ...SIDES.map((s) => part(tube([[s * 0.24, 0, 0.55], [s * 0.34, 0.02, 0.78], [s * 0.24, 0.06, 0.96], [s * 0.12, 0.1, 0.94]], (t) => 0.085 - t * 0.03, { sides: 5, steps: 5 }), GOLD, { ao: 0 })),
    part(torus(0.47, 0.05, 16), GOLD, { p: [0, 0.13, -0.04], r: [Math.PI / 2, 0, 0], ao: 0 }), part(torus(0.17, 0.035, 10), GOLD, { p: [0, 0.17, -0.04], r: [Math.PI / 2, 0, 0], ao: 0 }),
    ...[[-0.2, 0.46], [0.2, 0.46], [0, 0.54]].map(([x, z], i) => part(ico(0.06, 0), GOLD, { p: [x, 0.13, i === 2 ? 0.5 : -0.46], s: [1, 0.6, 1], ao: 0 })),
  ]);
  const petal = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * TAU;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    return lit(plate([[0.2, -0.04], [0.33, -0.12], [0.42, -0.06], [0.42, 0.06], [0.33, 0.12], [0.2, 0.04]].map(([u, v]) => [u * s + v * c, u * c - v * s - 0.04]), 0.04), GLASS[[0, 1, 2, 1, 0, 1, 2, 1][i]], { p: [0, 0.15, 0], r: FLAT });
  });
  rig.shine(body, [...petal, lit(turned([[0, 0.13], [0.05, 0.08], [0.07, 0]], 8), '#fff6c8', { p: [0, 0.15, -0.04] })]);

  const wings = wingPair(rig, body, [0.4, 0, -0.02], 0.55);
  for (const { s, arm: root, tip } of wings) {
    const m = (pts) => pts.map(([x, z]) => [s * x, z]);
    rig.put(root, [
      sheet(m([[-0.08, 0.5], [0.2, 0.44], [0.58, 0.2], [0.58, -0.36], [0.16, -0.44], [-0.1, -0.5]])),
      ...[
        [[[0, 0.46], [0.2, 0.42], [0.22, 0.1], [0.04, 0.12]], 1], [[[0.2, 0.42], [0.57, 0.19], [0.57, 0.02], [0.22, 0.1]], 3], [[[0.05, 0.12], [0.22, 0.1], [0.26, -0.16], [0.04, -0.14]], 2],
        [[[0.22, 0.1], [0.57, 0.02], [0.57, -0.16], [0.26, -0.16]], 0], [[[0.04, -0.14], [0.26, -0.16], [0.18, -0.43], [-0.06, -0.46]], 4], [[[0.26, -0.16], [0.57, -0.16], [0.57, -0.35], [0.18, -0.43]], 5],
      ].map(([pts, c]) => pane(m(pts), GLASS[c])),
    ]);
    rig.put(tip, [
      sheet(m([[0, 0.2], [0.36, -0.06], [0.62, -0.5], [0.3, -0.36], [0, -0.36]])),
      ...[[[[0.02, 0.18], [0.36, -0.07], [0.3, -0.18], [0.02, -0.04]], 2], [[[0.36, -0.07], [0.6, -0.48], [0.3, -0.18]], 1], [[[0.02, -0.04], [0.3, -0.18], [0.3, -0.35], [0.02, -0.35]], 6]].map(([pts, c]) => pane(m(pts), GLASS[c])),
    ]);
  }
  const spine = [-0.66, -1.0, -1.34, -1.68, -2.0];
  const tail = spine.reduce((list, z, i) => [...list, rig.joint(list[i - 1] ?? body, 0, 0, z - (spine[i - 1] ?? 0))], []);
  rig.soft(body, [part(tube(spine.map((z) => [0, 0, z]), (t) => 0.065 - t * 0.035, { sides: 5, steps: 8 }), LEAD, { ao: 0 }), ...spine.slice(1, 4).map((z) => part(torus(0.06, 0.03, 6), GOLD, { p: [0, 0, z], ao: 0 }))], along(2, tail, spine));
  rig.put(tail.at(-1), [part(slab([[0, 0.12], [0.12, 0], [0, -0.3], [-0.12, 0]], 0.06, 0.015), GOLD, { r: FLAT, ao: 0 })]);
  const shards = Array.from({ length: 26 }, (_, i) => {
    const a = i * 2.4;
    const r = 0.18 + Math.sqrt(i / 26) * 0.95;
    const k = 0.1 + (i % 4) * 0.035;
    return part(plate([[0, k * 1.3], [k, -k * 0.5], [-k * 0.8, -k]], 0.03), GLASS[i % 7], { p: [Math.sin(a) * r * 1.25, 0.04 + (i % 3) * 0.02, Math.cos(a) * r], r: [Math.PI / 2 + ((i % 5) - 2) * 0.12, ((i % 3) - 1) * 0.12, i], ao: 0 });
  });
  return [
    flight(rig, { body, wings, beat: 0.55, spread: 0.36, dive: 0.45, fold: 1, bob: 0.06, rear: 0.3, push: 0.3 }),
    pose(body, { rest: [-0.06], loose: [0.1, 0, 0, 0, 0.05], death: [0, 0, 0, 0, -0.98] }),
    trail(tail, { sway: [0.05, 0.16, 0], speed: 1.6, whip: [-0.12, 0.1, 0] }),
    // Glass does not die; it breaks.
    [body].map((j) => stretch(j, { death: [-0.86, -0.4] })),
    remains(rig, shards, { from: 0.25, till: 0.62 }),
    eyes(rig, body, [0.29, 0.115, 0.44], { look: 'round', r: 0.085, color: '#fff3b0', socket: '#171024', turn: 0.5, tilt: -1.0 }),
  ];
}, { size: 1.05, light: 1.25, rough: 0.3, metal: 0.1, tint: ['#6a5a90', 0.12], height: 1.7, throws: { tint: '#ffd86a', spark: '#fff6c8', size: 1, trail: 2, mouth: [1.1, 0.7] } });

const BRONZE = '#c97f34';
const FLESH = '#d23a56';
const SUCKER = '#ffd2bc';

/** The bell fell when the sea came in. It was empty, it was round, and somebody was looking for a room. */
export const bellHermit = creature((rig) => {
  const bell = rig.joint(null, 0, 0.36, 0);
  const guest = rig.joint(null, 0, 0.36, 0);
  const metal = grade(shade(BRONZE, 0.72), '#efb352', 0, 1.15);
  rig.put(bell, [
    part(turned([[0, 0.72], [0.08, 0.74], [0.2, 0.62], [0.45, 0.52], [0.82, 0.45], [1.0, 0.36], [1.1, 0.18]], 12), metal, { ao: 0.12 }),
    part(turned([[0.02, 0.66], [0.1, 0.6]], 12), '#1c1024', { ao: 0 }),
    ...[[0.14, 0.71, 0.05], [0.36, 0.57, 0.035], [0.86, 0.455, 0.045]].map(([y, r, t]) => part(torus(r, t, 14), '#ffdc8a', { p: [0, y, 0], r: [Math.PI / 2, 0, 0], ao: 0 })),
    // Sea-green has got into the bronze.
    ...[[0.4, 0.6, 0.2], [2.6, 0.45, 0.26], [4.4, 0.62, 0.17], [5.4, 0.32, 0.15]].map(([a, y, r]) => part(plate(disc(r, 6, 1.3), 0.02), '#7fc4a2', { p: [Math.sin(a) * (0.6 - y * 0.16), y, Math.cos(a) * (0.6 - y * 0.16)], r: [-0.14, a, 0], ao: 0 })),
    // The crown it hung from, with a link still in it.
    ...SIDES.map((s) => part(tube([[s * 0.13, 1.06, 0], [s * 0.2, 1.22, 0], [0, 1.36, 0]], 0.055, { sides: 5, steps: 4 }), '#ffdc8a', { ao: 0 })),
    part(torus(0.13, 0.045, 8), '#8a6a5a', { p: [0, 1.44, 0], r: [0.3, Math.PI / 2, 0], ao: 0 }),
  ]);
  rig.put(guest, [
    part(ico(0.5, 1), belly('#7a1c44', FLESH, -0.1, 0.4), { p: [0, 0.12, 0.05], s: [1, 0.86, 1], ao: 0 }),
    // Lids and cheeks, pushed out under the rim.
    ...SIDES.map((s) => part(ico(0.17, 0), FLESH, { p: [s * 0.2, 0.16, 0.44], ao: 0 })),
    part(cyl(0.09, 0.13, 0.22, 7), shade(FLESH, 0.8), { p: [0, -0.1, 0.55], r: [Math.PI / 2 - 0.3, 0, 0], ao: 0 }), part(cyl(0.06, 0.06, 0.04, 7), '#3a1028', { p: [0, -0.065, 0.66], r: [Math.PI / 2 - 0.3, 0, 0], ao: 0 }),
  ]);
  const arms = Array.from({ length: 8 }, (_, i) => {
    const a = ((i + 0.5) / 8) * TAU;
    const [dx, dz] = [Math.sin(a), Math.cos(a)];
    const curl = i % 2 ? 1 : -1;
    const at = [[0.3, 0.12], [0.66, -0.24], [0.98, -0.26]];
    const chain = at.reduce((list, [r, y], k) => [...list, rig.joint(list[k - 1] ?? guest, dx * (r - (at[k - 1]?.[0] ?? 0)), y - (at[k - 1]?.[1] ?? 0), dz * (r - (at[k - 1]?.[0] ?? 0)))], []);
    const p = (r, y, side = 0) => [dx * r + dz * side * curl, y, dz * r - dx * side * curl];
    const path = [p(0.25, 0.14), p(0.5, 0.0), p(0.72, -0.2), p(1.0, -0.23, 0.06), p(1.22, -0.18, 0.14), p(1.26, -0.06, 0.24), p(1.12, -0.03, 0.26)];
    const bend = along(0, chain, at.map(([r]) => r));
    const weigh = (x, y, z) => bend(x * dx + z * dz, 0, 0);
    rig.soft(guest, [
      part(tube(path, (t) => 0.17 - t * 0.11, { sides: 5, steps: 8 }), grade(shade(FLESH, 0.8), '#f0607a', -0.3, 0.1), { ao: 0 }),
      ...[[0.62, -0.06], [0.82, -0.12], [1.02, -0.12]].map(([r, y], k) => part(octa(0.07 - k * 0.01), SUCKER, { p: p(r, y + 0.02, k * 0.03), ao: 0 })),
    ], weigh);
    return { chain, i, a, dx, dz, curl, front: dz };
  });
  const ink = Array.from({ length: 9 }, (_, i) => part(ico(0.1 + (i % 3) * 0.04, 0), i % 2 ? '#3a2350' : '#57357a', { p: [Math.sin(i * 2.1) * 0.26, Math.cos(i * 1.3) * 0.16, i * 0.09 - 0.3], ao: 0 }));
  const puddle = [part(rough(turned([[0, 1.0], [0.04, 0.92], [0.05, 0]], 13), 0.02, 3), '#33204a', { ao: 0 }), ...[[1.15, 0.3, 0.2], [-1.05, 0.55, 0.16], [0.6, 1.05, 0.14], [-0.5, -1.05, 0.18]].map(([x, z, r]) => part(turned([[0, r], [0.05, r * 0.8]], 7), '#33204a', { p: [x, 0, z], ao: 0 }))];
  return [
    (a) => {
      a.turns = a.stride / 0.7;
      a.sway = Math.sin(a.turns * TAU) * a.go;
      const bob = Math.abs(Math.sin(a.turns * TAU)) * 0.07 * a.go + a.breath * 0.012;
      const tall = a.rise * 0.62 + a.wind * 0.12;
      const gone = ease(Math.min(1, a.death * 1.7));
      guest.position.x += a.shake;
      guest.position.y += bob + tall - (a.slam * 0.16 + a.guard * 0.14 + a.hit * 0.1) - gone * 0.3;
      guest.position.z += (a.strike + a.loose * 0.5) * 0.18 - (a.wind + a.draw) * 0.1 - a.hit * 0.12;
      const s = Math.max(0.001, 1 - gone);
      guest.scale.set(s, s, s);
      // The bell sits on its head like a hat: pushed back to look, clapped down to hide.
      const down = Math.max(a.slam, a.guard, a.hit * 0.8) * a.live;
      bell.position.copy(guest.position);
      bell.position.y = 0.36 + bob + tall * 1.15 + a.draw * 0.28 - down * 0.3;
      bell.position.z -= 0.06;
      bell.rotation.x += (-0.34 - a.draw * 0.62 - a.rise * 0.1 + a.loose * 0.2 + a.strike * 0.25 - a.wind * 0.2) * (1 - down) * a.live + a.go * 0.05;
      bell.rotation.z += a.sway * 0.12 + Math.sin(a.time * 1.4) * 0.05 * a.calm;
      // Nobody at home: it goes over.
      const over = Math.min(1, Math.max(0, a.death * 1.5 - 0.2)) ** 2;
      bell.rotation.z += over * 1.68;
      bell.rotation.y += over * 0.5;
      bell.position.y += over * 0.33 - a.death * 0.34 * (1 - over) + Math.sin(over * Math.PI) * 0.12;
      bell.position.x += over * 0.5;
    },
    arms.map(({ chain: [root, mid, tip], i, dx, dz, front }) => (a) => {
      // Turn about the axis across the arm: up is positive.
      const lift = (j, k) => { j.rotation.x -= dz * k; j.rotation.z += dx * k; };
      const [ahead, up] = footfall(a.turns + (i % 2) * 0.5 + front * 0.1, 0.5, 0.6);
      const idle = Math.sin(a.time * 1.5 + i * 1.9) * a.calm;
      root.rotation.y += ahead * dx * 0.9 * a.go * -1 + idle * 0.1;
      root.position.z += ahead * 0.5 * a.go;
      root.position.y += a.slam * 0.16 + a.guard * 0.14 + a.hit * 0.1;
      lift(root, up * 0.3 * a.go + a.slam * 0.14 - a.rise * 0.62);
      lift(mid, -a.rise * 0.36 + up * 0.15 * a.go);
      lift(tip, Math.max(0, idle) * 0.7 + a.slam * 0.6 + a.draw * 0.5 + a.rise * 0.7);
      tip.rotation.y += idle * 0.25;
      if (front > 0.85) {
        // The two in front do the work.
        lift(root, a.wind * 1.35 + a.strike * 0.12 + a.draw * 0.4);
        lift(mid, a.wind * 0.85 - a.strike * 0.1);
        lift(tip, a.wind * 0.6 - a.strike * 0.5);
        root.rotation.y += a.wind * dx * 1.1 - a.strike * dx * 0.9;
        root.position.z += a.strike * 0.6;
      } else lift(tip, a.wind * 0.3);
    }),

    eyes(rig, guest, [0.2, 0.2, 0.58], { look: 'wide', r: 0.11, color: '#ffe890', socket: '#2a1030', turn: 0.24, tilt: -0.62 }),
    spray(rig, ink, { at: [0, 0.42, 1.0], to: [0, 0.35, 0.7] }),
    remains(rig, puddle, { from: 0.1, till: 0.55 }),
  ];
}, { size: 1.05, light: 1.35, rough: 0.45, metal: 0.25, throws: { tint: '#8a5ac0', spark: '#d8b8ff', size: 1.1, trail: 1, mouth: [0.5, 0.9], lands: 'splash' } });
