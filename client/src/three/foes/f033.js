import { ease } from '../kit.js';
import {
  SIDES, TAU, above, arm, box, cloth, cone, creature, cyl, disc, eyes, glance, grade, hand, hull, ico, inStep, lerp, lit, loft, part, plate, pose, remains, rough, shade, slab, spray, swing, taper, torus, trail, tube, turned,
} from './kit.js';

const RIME = '#eef8ff';
const DEEP = '#4c9fd0';
const NAVY = '#2c4a94';
const GOLD = '#f4b942';
const SAIL = '#fff1d2';
const OCHRE = '#f0a93c';
const HULL = '#b8432c';
const DARK = '#241c36';

const icicle = ([x, y, z], long, r = 0.06) => part(cone(r, long, 5), grade('#8fd6f4', RIME, y - long, y), { p: [x, y - long / 2, z], r: [Math.PI, 0, 0], ao: 0 });
/** A broken piece of the sea. */
const floe = (r, seed, high = 0.16) => [part(rough(turned([[0, r * 1.06], [high * 0.55, r], [high, r * 0.86]], 6), r * 0.13, seed), grade(DEEP, RIME, 0, high), { s: [1, 1, 0.8], ao: 0 })];

/**
 * The ship froze in, then the crew, then the word he was about to say. The arm is still up. When it comes down everything
 * he has will fire at once, and until then he goes about his business with the ship round his hips.
 */
export const admiralHoar = creature((rig) => {
  const base = rig.joint();
  const ship = rig.joint(base, 0, 0.1, -0.32);
  // [z, half width at the rail, how much higher bow and stern are]
  const ribs = [[-1.8, 0.52, 0.42], [-1.35, 0.74, 0.26], [-0.6, 0.9, 0.06], [0.1, 0.94, 0], [0.8, 0.84, 0.1], [1.3, 0.5, 0.28], [1.72, 0.08, 0.5]];
  const band = (y0, k0, y1, k1, color, o) => part(loft(ribs.map(([z, w, up]) => [[-w * k0, y0 + up * y0, z], [w * k0, y0 + up * y0, z], [w * k1, y1 + up * y1, z], [-w * k1, y1 + up * y1, z]])), color, { ao: 0, ...o });
  rig.put(ship, [
    band(0, 0.6, 0.46, 0.98, grade(shade(HULL, 0.55), HULL, 0, 0.45)), band(0.46, 1.02, 0.86, 1.02, OCHRE), band(0.86, 0.98, 1.12, 0.92, '#7a2f30'), band(1.12, 0.99, 1.24, 0.96, RIME), band(1.2, 0.86, 1.245, 0.86, '#c98f5a'),
    part(tube([[0, 0.4, 1.62], [0, 1.1, 1.8], [0, 1.75, 1.86], [0, 2.0, 1.72]], (t) => 0.13 - t * 0.04, { sides: 6, steps: 6 }), '#7a2f30', { ao: 0 }), part(ico(0.15, 0), GOLD, { p: [0, 2.02, 1.68], ao: 0 }),
    ...SIDES.flatMap((s) => [-1.05, -0.4, 0.25, 0.88].flatMap((z, i) => {
      const x = s * [0.83, 0.95, 0.97, 0.83][i];
      return [part(box(0.09, 0.27, 0.3), DARK, { p: [x, 0.68, z], ao: 0 }), part(cyl(0.085, 0.1, 0.36, 7), '#d59a48', { p: [x + s * 0.14, 0.68, z], r: [0, 0, s * Math.PI / 2], ao: 0 })];
    })),
    // The stern, where somebody has left the lamps on.
    part(slab([[-0.58, -0.4], [0.58, -0.4], [0.66, 0.3], [0, 0.52], [-0.66, 0.3]], 0.14, 0.02), OCHRE, { p: [0, 1.24, -1.84], r: [-0.22, 0, 0], ao: 0 }),
    ...[[-0.95, 1.3], [0.4, 1.17], [1.15, 1.42]].flatMap(([z, y]) => SIDES.map((s) => icicle([s * (z > 1 ? 0.6 : 0.9), y - 0.12, z], 0.3 + (z > 1 ? 0.12 : 0), 0.07))),
  ]);
  rig.shine(ship, [-0.34, 0, 0.34].map((x) => lit(taper(0.2, 0.22, 0.34, 0.06, 0.06), '#ffb84d', { p: [x, 1.24, -1.92], r: [0.22, 0, 0] })));

  // Two masts with everything set. The wind has frozen in the canvas.
  const canvas = (w0, w1, high, belly) => cloth((u, v) => {
    const x = (u - 0.5) * 2;
    return [x * lerp(w0, w1, v), -v * high, Math.sin(v * Math.PI * 0.85 + 0.15) * belly * (1 - x * x * 0.55)];
  }, 6, 5);
  const masts = [[-0.32, 3.0, 1.02, 1.26, 1.2], [-1.2, 2.5, 0.8, 0.98, 1.0]].map(([z, high, w0, w1, drop], i) => {
    const j = rig.joint(ship, 0, 1.2, z);
    const c = grade('#b9a7c0', SAIL, high - 0.3 - drop, high - 0.3);
    rig.put(j, [
      part(turned([[0, 0.12], [high, 0.07], [high + 0.18, 0]], 6), '#9a5a34', { ao: 0 }),
      part(turned([[-w0 - 0.12, 0.03], [0, 0.075], [w0 + 0.12, 0.03]], 6), '#9a5a34', { p: [0, high - 0.28, 0.1], r: [0, 0, Math.PI / 2], ao: 0 }), part(turned([[-w1 - 0.1, 0.03], [0, 0.07], [w1 + 0.1, 0.03]], 6), '#9a5a34', { p: [0, high - 0.3 - drop, 0.1], r: [0, 0, Math.PI / 2], ao: 0 }),
      part(canvas(w0, w1, drop, 0.55), c, { p: [0, high - 0.3, 0.12], ao: 0 }), part(rough(hull([[-w0, 0, 0.05, 0.05], [0, 0.02, 0.1, 0.09], [w0, 0, 0.05, 0.05]], 6), 0.015, 4), RIME, { p: [0, high - 0.21, 0.1], r: [0, Math.PI / 2, 0], ao: 0 }),
      ...[-0.8, -0.35, 0.2, 0.7].map((k, n) => icicle([k * w1, high - 0.32 - drop, 0.12], 0.26 + (n % 2) * 0.16, 0.055)),
      part(plate([[0, -0.1], [0.5, 0.02], [0.02, 0.14]], 0.05), i ? GOLD : '#e2402f', { p: [0, high + 0.08, 0], r: [0, 0.5, 0], ao: 0 }),
    ]);
    return j;
  });

  const man = rig.joint(ship, 0, 1.2, 0.78);
  rig.put(man, [
    part(turned([[-0.1, 0.6], [0.2, 0.64], [0.7, 0.72], [1.02, 0.6], [1.22, 0.3]], 10), grade('#1d2f68', NAVY, 0, 0.8), { s: [1, 1, 0.8], ao: 0 }),
    ...SIDES.map((s) => part(slab([[0, 0], [0.28, 0.12], [0.3, 0.86], [0, 0.98]].map(([x, y]) => [s * x, y]), 0.07, 0.015), '#fff6e2', { p: [s * 0.04, 0.12, 0.5], r: [0.0, s * 0.3, 0], ao: 0 })),
    ...[0.28, 0.52, 0.76].flatMap((y) => SIDES.map((s) => part(ico(0.055, 0), GOLD, { p: [s * 0.17, y, 0.56], ao: 0 }))),
    // Epaulettes under a night's worth of hoarfrost.
    ...SIDES.flatMap((s) => [part(turned([[-0.08, 0.36], [0.04, 0.35], [0.14, 0.2]], 9), GOLD, { p: [s * 0.68, 1.04, 0], ao: 0 }), ...Array.from({ length: 6 }, (_, i) => part(taper(0.09, 0.07, 0.24, 0.07, 0.05), shade(GOLD, 0.85), { p: [s * (0.68 + Math.sin(i * 0.7 - 0.2) * 0.32), 0.86, Math.cos(i * 0.7 - 0.2) * 0.32], ao: 0 })), part(rough(ico(0.22, 0), 0.03, 6), RIME, { p: [s * 0.66, 1.18, -0.04], s: [1.1, 0.45, 1.1], ao: 0 })]),
    part(turned([[1.08, 0.36], [1.3, 0.4], [1.34, 0.3]], 9), NAVY, { s: [1, 1, 0.9], ao: 0 }), part(turned([[1.28, 0.415], [1.35, 0.41]], 9), GOLD, { s: [1, 1, 0.9], ao: 0 }),
  ]);
  const head = rig.joint(man, 0, 1.5, 0.12);
  rig.put(head, [
    part(rough(hull([[-0.3, 0.02, 0.26, 0.28], [0, 0.04, 0.36, 0.34], [0.24, 0, 0.3, 0.29], [0.36, -0.02, 0.16, 0.18]], 8), 0.01, 3), grade('#8fb4dc', '#c9dcf2', -0.3, 0.2), { ao: 0 }),
    part(ico(0.12, 1), '#e8705a', { p: [0, 0.02, 0.42], s: [1, 0.95, 1.1], ao: 0 }),
    // A beard that was trimmed once a week until it could no longer be moved.
    ...Array.from({ length: 9 }, (_, i) => {
      const k = (i - 4) / 4;
      return part(tube([[k * 0.32, -0.1, 0.24 - Math.abs(k) * 0.16], [k * 0.36, -0.4, 0.42 - Math.abs(k) * 0.2], [k * 0.26, -1.0 + Math.abs(k) * 0.48, 0.52 - Math.abs(k) * 0.22]], (t) => 0.11 * (1 - t) ** 0.7 + 0.01, { sides: 5, steps: 5 }), grade('#7fcdf2', '#ffffff', -0.85, -0.15), { ao: 0 });
    }),
    ...SIDES.map((s) => part(tube([[s * 0.04, -0.09, 0.42], [s * 0.26, -0.08, 0.38], [s * 0.5, 0.06, 0.24]], (t) => 0.085 * (1 - t * 0.85), { sides: 5, steps: 4 }), '#ffffff', { ao: 0 })),
    ...SIDES.map((s) => part(taper(0.2, 0.24, 0.07, 0.1, 0.12), '#ffffff', { p: [s * 0.17, 0.23, 0.31], r: [-0.3, s * 0.3, s * -0.28], ao: 0 })),
  ]);
  // Cocked hat, side to side, and as wide as his opinion of himself.
  const hat = rig.joint(head, 0, 0.3, -0.02);
  const brim = [[-0.98, -0.04, 0.03, 0.05], [-0.66, 0.06, 0.2, 0.17], [-0.3, 0.16, 0.36, 0.28], [0, 0.22, 0.42, 0.33], [0.3, 0.16, 0.36, 0.28], [0.66, 0.06, 0.2, 0.17], [0.98, -0.04, 0.03, 0.05]];
  rig.put(hat, [
    part(hull(brim, 8, 0.4), grade('#1a2656', '#33489a', 0, 0.5), { r: [0, Math.PI / 2, 0], ao: 0 }),
    ...SIDES.map((f) => part(tube(brim.map(([x, y, w, h]) => [x, y + h * 0.66, f * w * 0.72]), 0.05, { sides: 4, steps: 12 }), GOLD, { ao: 0 })),
    part(cyl(0.15, 0.15, 0.07, 8), GOLD, { p: [0.0, 0.3, 0.37], r: [Math.PI / 2 - 0.5, 0, 0], ao: 0 }), part(cyl(0.08, 0.08, 0.09, 7), '#e2402f', { p: [0.0, 0.305, 0.385], r: [Math.PI / 2 - 0.5, 0, 0], ao: 0 }),
    part(rough(hull([[-0.5, 0, 0.05, 0.05], [0, 0.04, 0.13, 0.1], [0.5, 0, 0.05, 0.05]], 6, 0.4), 0.02, 2), RIME, { p: [0, 0.5, 0], r: [0, Math.PI / 2, 0], ao: 0 }),
  ]);
  const limbs = SIDES.map((s) => arm(rig, { s, from: man, shoulder: [0.7, 0.96, 0.04], hand: s > 0 ? [1.12, 0.5, 0.5] : [0.98, 1.66, 0.32], r: [0.24, 0.22, 0.2], color: NAVY, sleeve: shade(NAVY, 0.9), bend: s > 0 ? [0.16, -0.12, -0.12] : [0.24, -0.1, -0.02] }));
  for (const { s, hand: j } of limbs) rig.put(j, [part(turned([[-0.1, 0.23], [0.08, 0.29], [0.16, 0.26]], 8), '#fff6e2', { ao: 0, r: [0.3, 0, 0] }), part(turned([[0.06, 0.3], [0.12, 0.3]], 8), GOLD, { r: [0.3, 0, 0], ao: 0 }), ...hand(s, '#fff6e2', { r: 0.18, long: 0.75, curl: -0.4 }).map((g) => g.translate(0, 0.08, 0.05))]);
  const [left, right] = limbs.map((l) => l.hand);
  // He strikes with the bower anchor. He has no other use for it: she is not going to drift.
  const anchor = rig.joint(right, 0, 0.06, 0.12);
  const iron = grade('#56607e', '#aebbd6', 0.6, 1.9);
  rig.put(anchor, [
    part(turned([[-0.42, 0.09], [1.6, 0.12]], 6), iron, { ao: 0 }), part(torus(0.17, 0.05, 9), '#aebbd6', { p: [0, -0.56, 0], ao: 0 }), part(turned([[-0.5, 0.06], [-0.44, 0.09], [0.44, 0.09], [0.5, 0.06]], 6), '#c9793e', { p: [0, -0.22, 0], r: [Math.PI / 2, 0, 0], ao: 0 }),
    part(tube([[-0.78, 0.98, 0], [-0.62, 1.42, 0], [0, 1.72, 0], [0.62, 1.42, 0], [0.78, 0.98, 0]], (t) => 0.15 - Math.abs(t - 0.5) * 0.12, { sides: 6, steps: 10 }), iron, { ao: 0 }),
    ...SIDES.map((s) => part(slab([[-0.24, -0.12], [0.24, -0.12], [0.0, 0.42]], 0.1, 0.02), '#aebbd6', { p: [s * 0.74, 0.96, 0], r: [0, Math.PI / 2, s * 0.42], ao: 0 })), ...SIDES.map((s) => icicle([s * 0.42, 1.44, 0], 0.34, 0.07)), icicle([0.05, 1.56, 0], 0.4, 0.08),
  ]);
  const flag = rig.joint(left, 0, 0.1, 0.06);
  const half = (x0, x1, c) => part(cloth((u, v) => { const x = lerp(x0, x1, u); return [-x, 0.42 + v * 0.62, Math.sin(x * 5.2) * 0.1]; }, 3, 2), c, { ao: 0 });
  rig.put(flag, [part(cyl(0.045, 0.05, 1.5, 6), '#9a5a34', { p: [0, 0.4, 0], ao: 0 }), part(ico(0.08, 0), GOLD, { p: [0, 1.18, 0], ao: 0 }), half(0.03, 0.48, '#e2402f'), half(0.48, 0.92, '#ffd24a')]);

  // What she broke loose from goes along with her.
  const ice = Array.from({ length: 11 }, (_, i) => {
    const w = (i / 11) * TAU + 0.2;
    const r = 0.44 + (i % 3) * 0.1;
    const j = rig.joint(base, Math.sin(w) * 0.98, 0, Math.cos(w) * 1.62 - 0.3);
    rig.put(j, floe(r, i + 1, 0.2 + (i % 2) * 0.07).map((g) => g.rotateY(i)));
    return { j, i };
  });

  const smoke = Array.from({ length: 8 }, (_, i) => part(rough(ico(0.24 + (i % 3) * 0.05, 0), 0.03, i), i % 2 ? '#ffffff' : '#cfd9ee', { p: [(i % 2 ? 1 : -1) * 1.35, (i % 3) * 0.08, -1.0 + (i >> 1) * 0.66], ao: 0 }));
  return [
    // No legs, no wind: she goes on the ice as she went on the water, and rolls all the way.
    (a) => {
      a.turns = a.stride / 2.2;
      a.sway = Math.sin(a.turns * TAU) * a.go;
      const down = ease(Math.min(1, a.death * 1.15));
      ship.rotation.z += Math.sin(a.time * 0.9) * 0.035 * a.live + a.sway * 0.1 + (a.wind - a.strike) * -0.08 + a.hit * 0.12 + Math.sin(down * Math.PI) * 0.3 + down * 0.12;
      ship.rotation.x += Math.sin(a.time * 1.3 + 1) * 0.02 * a.live + Math.sin(a.turns * TAU * 2 - 1) * 0.04 * a.go - (a.wind * 0.06 + a.rise * 0.2 + a.crouch * 0.26 + a.draw * 0.08) + a.strike * 0.05 + a.slam * 0.12 + a.fly * 0.14 - a.loose * 0.1 - a.hit * 0.06 + down * 0.28;
      ship.position.y += (Math.abs(Math.sin(ship.rotation.x)) * 1.5 + Math.abs(Math.sin(ship.rotation.z)) * 0.6) * a.live;
      ship.position.x += a.shake;
      ship.position.z += (a.strike + a.slam) * 0.16 - (a.wind + a.rise) * 0.1 - a.crouch * 0.4 + a.fly * 0.35 - a.loose * 0.22 - a.hit * 0.14;
      // The ice gives way at last, and she goes down with all of it standing.
      ship.scale.set(1 - down * 0.45, Math.max(0.05, 1 - down * 0.92), 1 - down * 0.42);
      ice.forEach(({ j, i }) => {
        const bob = Math.sin(a.time * 1.6 + i * 1.9) * 0.5 + 0.5;
        const wake = Math.max(0, Math.sin(a.stride * 3 - i)) * a.go;
        const pop = Math.sin(Math.min(1, a.death * 1.6) * Math.PI);
        j.position.y += bob * 0.03 + wake * 0.07 + a.slam * 0.12 + pop * 0.35;
        j.rotation.x += (wake * 0.12 + pop * 0.6) * (i % 2 ? 1 : -1);
        j.rotation.z += a.sway * 0.08;
        const out = 1 + a.fly * 0.08 + a.slam * 0.12 + a.loose * 0.06 + a.death * 0.1;
        j.position.x *= out;
        j.position.z *= out;
      });
    },
    masts.map((j, i) => [pose(j, { rise: [-0.1], slam: [0.12], fly: [0.16], crouch: [-0.12], loose: [-0.08], hit: [-0.1, 0, 0.1], death: [0.2, 0, i ? -0.5 : 0.4] }), swing(j, [0.012, 0, 0.012], 0.9, i + 0.6), inStep(j, [0.02, 0, 0.03], { lag: 0.8 + i * 0.4 })]),
    pose(man, { wind: [-0.12, 0.75, 0, 0, 0, -0.05], strike: [0.42, -0.75, 0, 0, 0, 0.16], rise: [-0.4, 0.15], slam: [0.72, 0, 0, 0, 0, 0.2], crouch: [-0.25], fly: [0.4, 0, 0, 0, 0, 0.15], draw: [-0.22, -0.2, 0, 0, 0.08], loose: [0.3, 0.2], hit: [-0.3, 0.3], guard: [0.25], death: [0.3] }), swing(man, [0.02, 0, 0, 0, 0.02], 1.5),
    pose(head, { rest: [-0.16], wind: [0.1, -0.5], strike: [-0.2, 0.5], rise: [0.2], slam: [-0.35], fly: [-0.3], draw: [-0.2], loose: [-0.05], hit: [-0.3, 0, 0.25], guard: [0.25], death: [0.4] }), glance(head, { wide: 0.45, speed: 0.4 }),
    pose(hat, { hit: [-0.2, 0, 0.1, 0, 0.1], slam: [0.1] }),
    pose(right, { wind: [0, 0, 0, 0.3, 0.85, -0.35], strike: [0, 0, 0, -0.65, -0.1, 0.55], rise: [0, 0, 0, 0.05, 1.3, 0.1], slam: [0, 0, 0, -0.85, -0.25, 0.75], crouch: [0, 0, 0, -0.1, 0.4, -0.5], fly: [0, 0, 0, -0.55, 0.3, 0.8], draw: [0, 0, 0, 0.15, -0.1, -0.1], loose: 0, guard: [0, 0, 0, -0.7, 0.5, 0.35], hit: [0, 0, 0, 0.1, 0.1, -0.1], death: [0, 0, 0, 0.2, -0.4, 0] }), swing(right, [0, 0, 0, 0, 0.03], 1.5, 1),
    pose(anchor, { rest: [2.35, 0, -0.25], wind: [-2.35, 0, -0.55], strike: [-0.75, 0, 1.55], rise: [-2.1, 0, 0.1], slam: [-0.5, 0, 0.35], crouch: [-1.0], fly: [-0.75, 0, 0.3], loose: 0, draw: 0, guard: [-1.6, 0, 1.3] }), above(anchor, [0, 1.8, 0], 0.2), above(anchor, [0.74, 1.2, 0], 0.2), above(anchor, [-0.74, 1.2, 0], 0.2),
    pose(left, { wind: [0, 0, 0, 0.1, -0.7, 0.2], strike: [0, 0, 0, -0.2, -0.3, -0.3], rise: [0, 0, 0, 0.55, 0.05, 0.1], slam: [0, 0, 0, 0.6, -1.2, 0.5], crouch: [0, 0, 0, 0, -0.6, 0.2], fly: [0, 0, 0, 0.1, -0.7, -0.5], draw: [0.0, 0, 0, 0.12, 0.42, -0.05], loose: [0, 0, 0, -0.05, -1.05, 0.72], guard: [0, 0, 0, 0.35, -0.6, 0.3], hit: [0, 0, 0, -0.1, -0.3], death: [0, 0, 0, 0.1, -1.4, 0.2] }), swing(left, [0, 0, 0, 0, 0.03], 1.5, 0.5),
    pose(flag, { rest: [-0.1, 0, 0.18], wind: [0, 0, 0.5], strike: [0.4], rise: [0, 0, 0.7], slam: [0.8], draw: [-0.2, 0, -0.1], loose: [1.55, 0, 0], fly: [0.6], hit: [0, 0, 0.4], death: [0.6] }), swing(flag, [0.03, 0.08, 0.03], 1.7),
    eyes(rig, head, [0.155, 0.12, 0.33], { look: 'angry', r: 0.095, color: '#b6fbff', socket: '#1d2a58', turn: 0.35, tilt: -0.35 }),
    // Broadside.
    spray(rig, smoke, { at: [0, 0.8, 0], to: [0, 0.35, 0] }),
    remains(rig, [part(plate(disc(1.2, 11, 1.5), 0.02), '#16244e', { p: [0, 0.03, 0], r: [Math.PI / 2, 0, 0], ao: 0 })], { at: [0, -0.3], from: 0.1, till: 0.55 }),
  ];
}, { size: 0.95, light: 1.45, rough: 0.75, height: 3.9, throws: { tint: '#ffb84d', spark: '#ffe9b8', size: 1.2, trail: 3, mouth: [0.9, 1.4] } });

const BRONZE = '#e0963c';
const RED = '#cf3a2c';

/** It tore itself off in the last storm that this fleet ever had. Nobody has tied it up again, and nobody is going to. */
export const looseCannon = creature((rig) => {
  const base = rig.joint();
  const truck = rig.joint(base, 0, 0.26, 0);
  const barrel = rig.joint(truck, 0, 0.5, 0.02);
  // Cheeks of the carriage, stepped down to the back.
  rig.put(truck, [
    ...SIDES.map((s) => part(slab([[0.62, -0.12], [0.62, 0.34], [0.32, 0.46], [-0.06, 0.46], [-0.06, 0.26], [-0.36, 0.26], [-0.36, 0.08], [-0.72, 0.08], [-0.72, -0.12]], 0.13, 0.02), grade(shade(RED, 0.6), RED, -0.1, 0.3), { p: [s * 0.33, 0, 0], r: [0, -Math.PI / 2, 0], ao: 0 })),
    part(box(0.6, 0.14, 0.2), '#8a2a2c', { p: [0, 0.06, 0.48], ao: 0 }), part(box(0.6, 0.12, 0.7), '#8a2a2c', { p: [0, -0.02, -0.3], ao: 0 }),
    ...[0.42, -0.5].map((z) => part(cyl(0.06, 0.06, 1.06, 6), DARK, { p: [0, -0.02, z], r: [0, 0, Math.PI / 2], ao: 0 })), ...SIDES.map((s) => part(rough(ico(0.12, 0), 0.02, 3), RIME, { p: [s * 0.33, 0.28, -0.22], s: [0.8, 0.5, 1.4], ao: 0 })),
  ]);
  const wheels = SIDES.flatMap((s) => [[0.42, 0.26], [-0.5, 0.22]].map(([z, r]) => {
    const j = rig.joint(base, s * 0.5, r, z);
    rig.put(j, [part(turned([[-0.08, r * 0.86], [-0.05, r], [0.05, r], [0.08, r * 0.86]], 9), '#e7b76a', { r: [0, 0, Math.PI / 2], ao: 0 }), part(turned([[-0.11, 0.08], [0.11, 0.08]], 6), DARK, { r: [0, 0, Math.PI / 2], ao: 0 }), ...[0, 1].map((k) => part(box(0.18, r * 1.5, 0.05), '#a8683a', { r: [k * Math.PI / 2, 0, 0], ao: 0 }))]);
    return { j, s, z, r };
  }));
  const metal = grade('#9c5a2c', BRONZE, -0.2, 0.22);
  const lathe = (profile, c = metal) => part(turned(profile, 11), c, { r: [Math.PI / 2, 0, 0], ao: 0 });
  rig.put(barrel, [
    lathe([[-0.72, 0.06], [-0.66, 0.13], [-0.58, 0.06], [-0.54, 0.24], [-0.42, 0.34], [0.05, 0.31], [0.75, 0.24], [0.86, 0.33], [0.98, 0.34], [1.03, 0.27]]),
    ...[[-0.36, 0.37], [0.12, 0.34], [0.52, 0.3]].map(([z, r]) => lathe([[z - 0.045, r], [z + 0.045, r]], '#ffc868')),
    lathe([[1.0, 0.2], [1.05, 0.2]], '#1a1024'), part(cyl(0.09, 0.09, 0.98, 7), '#9c5a2c', { p: [0, -0.04, 0.1], r: [0, 0, Math.PI / 2], ao: 0 }),
    // Handles like ears, and what has dripped from its mouth since it last fired.
    ...SIDES.map((s) => part(torus(0.12, 0.04, 6, Math.PI), '#ffc868', { p: [s * 0.15, 0.3, 0.02], r: [0, Math.PI / 2, 0], ao: 0 })), ...[-0.2, -0.07, 0.08, 0.2].map((x, i) => icicle([x, -0.22 + x * x * 2.2, 0.95], 0.2 + (i % 2) * 0.12, 0.05)),
    part(rough(hull([[-0.3, 0, 0.1, 0.05], [0, 0.02, 0.16, 0.07], [0.24, 0, 0.09, 0.05]], 6, 0.4), 0.02, 7), RIME, { p: [0, 0.33, -0.22], ao: 0 }),
  ]);
  // The match is still burning.
  const fuse = rig.joint(barrel, 0, 0.36, -0.44);
  rig.put(fuse, [part(tube([[0, -0.04, 0], [0.02, 0.12, -0.02], [-0.06, 0.24, -0.08], [0.02, 0.34, -0.14]], 0.032, { sides: 5, steps: 6 }), '#f3e2bf', { ao: 0 })]);
  const spark = rig.joint(fuse, 0.02, 0.36, -0.14);
  rig.shine(spark, [lit(ico(0.09, 0), '#ff9a3a'), ...[0, 1, 2].map((i) => lit(cone(0.035, 0.24, 4), '#ffe08a', { r: [i * 2.1, 0, i * 2.1 + 0.4] }))]);
  const ropes = SIDES.map((s) => [[0, 0, 0], [s * 0.08, -0.12, -0.3], [0, -0.02, -0.34]].reduce((l, at) => [...l, rig.joint(l.at(-1) ?? base, ...(l.length ? at : [s * 0.34, 0.2, -0.74]))], []));
  ropes.forEach((line, i) => line.forEach((j, n) => { if (n < 2) rig.span(j, [0, 0, 0], line[n + 1], [0, 0, 0], 0.055, 0.05, n % 2 ? '#d8b47a' : '#f0d6a0'); else rig.put(j, [part(ico(0.09, 0), '#f0d6a0', { ao: 0 }), part(cone(0.09, 0.2, 5), '#d8b47a', { p: [0, 0, -0.14], r: [Math.PI / 2, 0, i], ao: 0 })]); }));
  return [
    (a) => {
      a.turns = a.stride / 1.2;
      a.sway = Math.sin(a.stride * 2.6) * a.go;
      const kick = a.loose * (a.past ? 1 - a.past * 0.6 : 1);
      const back = a.crouch * 0.55 + a.wind * 0.42 + a.rise * 0.4 + a.draw * 0.12;
      const run = (a.strike + a.slam) * 0.55 + a.fly * 0.25;
      const way = -back + run - kick * 0.75 - a.hit * 0.25;
      base.position.x += a.shake * 1.5;
      base.position.z += way;
      base.rotation.y += Math.sin(a.stride * 1.3) * 0.16 * a.go;
      base.position.y += Math.abs(Math.sin(a.stride * 5)) * 0.03 * a.go;
      const down = Math.min(1, a.death * 1.7) ** 2;
      for (const { j, s, z, r } of wheels) {
        j.rotation.x += (a.stride + way) / r + a.fly * 7;
        // They come off, all four, and go their own ways.
        const k = Math.min(1, a.death * (1.4 + (z > 0 ? 0.2 : 0)));
        j.position.x += s * k * (z > 0 ? 0.75 : 0.5);
        j.position.z += k * (z > 0 ? 0.55 : -0.5);
        j.position.y += Math.sin(k * Math.PI) * 0.3 - k * (r - 0.09);
        j.rotation.x *= 1 - k;
        j.rotation.z += s * k * 1.5;
      }
      truck.position.y += Math.sin(a.stride * 7) * 0.015 * a.go - down * 0.13;
      truck.rotation.z += a.sway * 0.05 + down * 0.1;
      truck.rotation.x += (a.crouch + a.wind) * -0.1 + (a.strike + a.fly) * 0.06 - kick * 0.16;
      truck.position.y += Math.abs(Math.sin(truck.rotation.x)) * 0.5;
      barrel.rotation.x += -0.1 - a.draw * 0.16 - a.wind * 0.3 - a.rise * 0.4 + (a.strike + a.slam) * 0.2 + a.crouch * 0.12 + a.fly * 0.14 - kick * 0.45 + a.guard * 0.25 + Math.sin(a.time * 1.7) * 0.025 * a.live;
      barrel.rotation.y += Math.sin(a.time * 0.8) * 0.22 * a.calm;
      const swell = a.draw * 0.16 + a.wind * 0.06;
      barrel.scale.set(1 + swell, 1 + swell, 1 - swell * 0.6 + (a.strike + kick) * 0.12);
      barrel.position.z += (a.strike + a.slam) * 0.22 - a.draw * 0.12;
      barrel.position.y -= down * 0.18;
      barrel.rotation.x += down * 0.12;
      barrel.rotation.z += down * 0.5;
      spark.scale.setScalar(Math.max(0.001, (1 + Math.sin(a.time * 23) * 0.2 + a.tense * 1.0 - a.burst * 0.5) * a.live));
      spark.position.y -= a.tense * 0.14;
      spark.rotation.y += a.time * 9;
    },
    ropes.map((line, i) => trail(line, { sway: [0, 0.14, 0], speed: 2.2 + i * 0.4, whip: [0, 0.1, 0] })), ropes.flat().map((j) => above(j, [0, 0, 0], 0.07)),
    eyes(rig, barrel, [0.155, 0.27, 0.42], { look: 'angry', r: 0.115, color: '#fff0a8', socket: DARK, turn: 0.35, tilt: -0.85 }),
    spray(rig, Array.from({ length: 7 }, (_, i) => part(rough(ico(0.3 + (i % 2) * 0.1, 0), 0.04, i), i % 2 ? '#ffffff' : '#c8d2ea', { p: [Math.sin(i * 0.9) * 0.5, Math.cos(i * 0.9) * 0.36, (i % 3) * 0.2], ao: 0 })), { at: [0, 0.9, 0.8], to: [0, 0.25, 0.5] }),
  ];
}, { size: 1.08, light: 1.35, rough: 0.5, metal: 0.18, height: 1.5, throws: { tint: '#ffb04a', spark: '#ffe9b8', size: 1.35, trail: 3, mouth: [0.85, 1.1] } });

/** Nine tenths of it have always been below. Those who planted the flag on it did not ask what they were standing on. */
export const tipOfTheIceberg = creature((rig) => {
  const base = rig.joint();
  const berg = rig.joint(base);
  const tip = rig.joint(base, 0, 0.3, 0);
  const H = 1.7;
  const ice = grade('#1f8fa8', '#aef0ee', 0, H);
  const rings = [[0, 0.74], [0.35, 0.98], [0.8, 1.0], [1.25, 0.82], [H, 0.58]].map(([y, r], n) => Array.from({ length: 9 }, (_, i) => {
    const w = ((i + (n % 2) * 0.35) / 9) * TAU;
    const k = r * (1 + (((i * 7 + n * 3) % 5) - 2) * 0.055);
    return [Math.sin(w) * k, y, Math.cos(w) * k * 0.86];
  }));
  rig.put(berg, [
    part(loft(rings), ice, { ao: 0, vary: 0.14 }),
    // The mouth nobody has seen from above.
    part(slab([[-0.56, 0.06], [-0.3, -0.12], [0, -0.05], [0.3, -0.12], [0.56, 0.06], [0.44, 0.34], [0, 0.26], [-0.44, 0.34]], 0.16, 0.03), '#0d3350', { p: [0, 0.4, 0.8], r: [0.12, 0, 0], ao: 0 }),
    ...[-0.4, -0.2, 0, 0.2, 0.4].map((x, i) => part(cone(0.1, 0.3, 4), '#ffffff', { p: [x, 0.62, 0.9], r: [Math.PI + 0.1, 0, 0], ao: 0 })), ...[-0.3, -0.1, 0.1, 0.3].map((x) => part(cone(0.09, 0.24, 4), '#ffffff', { p: [x, 0.36, 0.9], r: [0.1, 0, 0], ao: 0 })),
    ...SIDES.map((s) => part(taper(0.34, 0.42, 0.13, 0.12, 0.2), '#ffffff', { p: [s * 0.32, 1.28, 0.68], r: [-0.4, s * 0.2, -s * 0.3], ao: 0 })),
  ]);
  const snow = grade('#8fe0ea', '#ffffff', 0.05, 0.4);
  rig.put(tip, [
    part(rough(turned([[-0.12, 0.6], [0.02, 0.62], [0.3, 0.42], [0.72, 0.16], [0.96, 0]], 7), 0.05, 3), snow, { ao: 0, vary: 0.12 }), part(rough(turned([[-0.12, 0.34], [0.3, 0.22], [0.5, 0]], 6), 0.04, 5), snow, { p: [-0.42, 0, 0.12], ao: 0, vary: 0.12 }), part(rough(turned([[-0.12, 0.26], [0.2, 0.16], [0.34, 0]], 6), 0.03, 8), snow, { p: [0.4, 0, 0.2], ao: 0, vary: 0.12 }),
    part(cyl(0.028, 0.035, 0.8, 5), '#9a5a34', { p: [0.02, 1.16, 0], ao: 0 }),
  ]);
  const flag = rig.joint(tip, 0.02, 1.5, 0);
  rig.put(flag, [part(cloth((u, v) => [u * 0.6, (0.5 - v) * 0.36 * (1 - u * 0.25), Math.sin(u * 5) * 0.09 * u], 4, 2), '#ef3b30', { ao: 0 }), part(ico(0.05, 0), GOLD, { p: [0, 0.2, 0], ao: 0 })]);
  // All round, but for the side it looks out of.
  const plates = Array.from({ length: 8 }, (_, i) => {
    const w = 0.62 + (i / 7) * (TAU - 1.24);
    const j = rig.joint(base, Math.sin(w) * 1.02, 0, Math.cos(w) * 0.92);
    rig.put(j, floe(0.27 + (i % 3) * 0.06, i + 3, 0.13).map((g) => g.rotateY(i * 1.3)));
    return { j, i, w };
  });
  return [
    (a) => {
      a.turns = a.stride / 1.6;
      a.sway = Math.sin(a.turns * TAU) * a.go;
      const roll = ease(Math.min(1, a.death * 1.25));
      const up = Math.min(1, Math.max(a.wind, a.rise, a.crouch * 0.7, a.draw * 0.8, a.strike * 0.75, a.fly * 0.5, a.loose * 0.4, a.hit * 0.3, Math.min(1, a.death * 3)) + a.slam * 0.12);
      const breath = 0.2 + Math.sin(a.time * 1.5) * 0.02 * a.live - a.guard * 0.06;
      const tall = lerp(breath, 1, up);
      berg.scale.set(lerp(0.86, 1, up) + a.slam * 0.16, tall, lerp(0.86, 1, up) + a.slam * 0.16);
      tip.position.y += H * tall - 0.3 + 0.04;
      tip.rotation.y += a.time * 0.12 * a.live + 0.4;
      base.position.x += a.shake * 1.5;
      base.position.z += a.strike * 0.35 - a.wind * 0.2;
      // It leans over what is in front of it; and once dead it turns over, as they all do.
      const lean = a.strike * 0.5 - (a.wind + a.rise) * 0.16 - a.hit * 0.15 + a.slam * 0.05;
      for (const j of [berg, tip]) {
        const h = j === tip ? H * tall : 0;
        j.rotation.x += lean;
        j.position.y += Math.max(0, Math.sin(lean)) * 0.62 + Math.max(0, -Math.sin(lean)) * 0.6;
        j.position.z += Math.sin(lean) * h;
        j.position.y -= (1 - Math.cos(lean)) * h;
        j.rotation.z += a.sway * 0.07 + Math.sin(a.time * 1.1) * 0.03 * a.live + roll * 1.75;
        j.position.x -= Math.sin(roll * 1.75) * h - roll * 0.5;
        j.position.y += (Math.cos(roll * 1.75) - 1) * h + Math.sin(roll * 1.45) * 0.85;
      }
      for (const { j, i, w } of plates) {
        const wake = Math.max(0, Math.sin(a.stride * 4 - i * 0.8)) * a.go;
        const out = up * 0.2 + a.slam * 0.45 + a.death * 0.25;
        j.position.x += Math.sin(w) * out;
        j.position.z += Math.cos(w) * out;
        j.position.y += Math.sin(a.time * 2 + i * 1.7) * 0.015 + 0.015 + wake * 0.08 + Math.sin(up * Math.PI) * 0.22 + a.slam * 0.1;
        const slope = (up * 0.35 + wake * 0.2) * a.live;
        j.rotation.x += Math.cos(w) * slope;
        j.rotation.z -= Math.sin(w) * slope;
        j.position.y += slope * 0.3;
      }
    },
    swing(flag, [0, 0.35, 0.05], 3.4), pose(flag, { rest: [0, -0.4], wind: [0, 0.3], strike: [0, 0.8], go: [0, 0.5] }),
    eyes(rig, berg, [0.32, 1.06, 0.76], { look: 'angry', r: 0.17, color: '#ffd23f', socket: '#0d3350', turn: 0.25, tilt: -0.3 }),
  ];
}, { size: 1, light: 1.25, rough: 0.4, height: 1.9, throws: { tint: '#9ff0f4', spark: '#ffffff', size: 1, trail: 1, mouth: [0.9, 0.7] } });
