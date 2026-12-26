import { SIDES, box, creature, cyl, eyes, grade, hop, inStep, lit, part, pose, shade, slab, spray, swing, taper, torus, turned } from './kit.js';
import { sculpture } from './stage.js';

const WOOD = '#8a2f35';
const BRASS = '#e2b458';
const PAPER = '#f6ecd2';

const petition = (seal) => [
  part(slab([[-0.21, -0.29], [0.2, -0.3], [0.22, 0.27], [0.08, 0.3], [-0.22, 0.29]], 0.025, 0.004), PAPER, { ao: 0.08 }),
  ...[0.16, 0.08, 0].map((y, i) => part(box(i === 2 ? 0.18 : 0.29, 0.022, 0.035), '#8d7d74', { p: [i === 2 ? -0.05 : 0, y, 0], ao: 0 })),
  seal && part(cyl(0.075, 0.075, 0.05, 7), '#c43238', { p: [0.08, -0.17, 0], r: [Math.PI / 2, 0, 0], ao: 0 }),
].filter(Boolean);

/**
 * Forty thousand requests, one stamp, and one answer on its foot: a barred circle. It leans back to show it before
 * every blow. The petitions it has not read yet flutter round it.
 */
export const stamper = creature((rig) => {
  const base = rig.joint();
  const top = rig.joint(base, 0, 1.02, 0);
  const [w, d] = [2.15, 1.6];
  const wood = grade(shade(WOOD, 0.62), WOOD, 0, 0.7);

  rig.put(base, [
    part(taper(w * 0.98, w, 0.2, d * 0.98, d), '#5d1a24', { p: [0, 0.1, 0] }),
    part(taper(w * 0.8, w, 0.6, d * 0.52, d), wood, { p: [0, 0.5, 0], ao: 0.3 }),
    part(taper(w * 0.95, w * 0.95, 0.09, d * 0.95, d * 0.95), BRASS, { p: [0, 0.24, 0] }),
    part(taper(w * 0.7, w * 0.84, 0.1, d * 0.44, d * 0.58), BRASS, { p: [0, 0.83, 0] }),
    part(taper(0.8, w * 0.66, 0.16, 0.66, d * 0.42), wood, { p: [0, 0.95, 0] }),
    // Brass corners, worn bright.
    ...SIDES.flatMap((s) => SIDES.map((f) => part(taper(0.18, 0.26, 0.6, 0.18, 0.26, -f * 0.3), shade(BRASS, 1.15), { p: [s * w * 0.455, 0.44, f * d * 0.45], r: [0, 0, s * 0.1] }))),
    // A brow, for something that has never said yes.
    ...SIDES.map((s) => part(taper(0.66, 0.6, 0.14, 0.12, 0.2), '#3d0f18', { p: [s * 0.38, 0.8, d * 0.335], r: [-0.5, 0, s * 0.26] })),
    // The ledge with the answer it gives, in raised letters nobody needs to read.
    part(box(1.2, 0.2, 0.07), PAPER, { p: [0, 0.29, d * 0.51], r: [-0.1, 0, 0] }),
    ...[-0.42, -0.25, -0.08, 0.09, 0.26, 0.43].map((x, i) => part(box(0.1, i % 2 ? 0.11 : 0.13, 0.05), '#c43238', { p: [x, 0.29, d * 0.51 + 0.04], ao: 0 })),
  ]);
  rig.put(top, [
    part(turned([[0, 0.4], [0.08, 0.46], [0.16, 0.36]], 10), BRASS),
    part(turned([[0.14, 0.3], [0.4, 0.2], [0.7, 0.24], [1.0, 0.36], [1.12, 0.3]], 10), grade(shade(WOOD, 0.75), shade(WOOD, 1.12), 0.1, 1.1)),
    part(torus(0.27, 0.06, 10), BRASS, { p: [0, 0.6, 0], r: [Math.PI / 2, 0, 0] }),
    part(turned([[1.06, 0.36], [1.14, 0.42], [1.22, 0.34]], 10), BRASS),
    part(turned([[1.18, 0.28], [1.34, 0.5], [1.58, 0.56], [1.8, 0.42], [1.9, 0.14], [1.91, 0]], 10), grade(WOOD, '#d2605a', 1.2, 1.95)),
  ]);
  // The mark on its foot.
  const ring = Array.from({ length: 12 }, (_, i) => [Math.sin((i / 12) * Math.PI * 2), (i / 12) * Math.PI * 2]);
  rig.shine(base, [
    ...ring.map(([, a]) => lit(box(0.3, 0.05, 0.13), '#ff4a38', { p: [Math.sin(a) * 0.55, -0.02, Math.cos(a) * 0.55], r: [0, a, 0] })),
    lit(box(1, 0.05, 0.14), '#ff4a38', { p: [0, -0.02, 0], r: [0, Math.PI / 4, 0] }),
  ]);
  // Petitions, on their way round.
  const papers = [0, 1, 2, 3, 4].map((i) => {
    const hub = rig.joint(null, 0, 1.05 + (i % 3) * 0.33, 0);
    const sheet = rig.joint(hub, Math.sin(i * 1.257) * 1.3, 0, Math.cos(i * 1.257) * 1.3);
    rig.put(sheet, petition(i % 2));
    return [
      (a) => { hub.rotation.y += a.time * 0.5 + a.draw * 1.5; },
      (a) => { sheet.rotation.y += i * 1.257 + a.live * Math.sin(a.time * 1.3 + i) * 0.4; },
      swing(sheet, [0.3, 0, 0.25, 0, 0.09], 1.9, i),
      pose(sheet, { rest: [-0.35], wind: [0, 0, 0, 0, 0.3], strike: [-0.6, 0, 0, 0, -0.2], rise: [0, 0, 0, 0, 0.8], fly: [0.5, 0, 0, 0, -0.4], draw: [0, 0, 0, 0, 0.6, 0, 0.2], loose: [-0.7, 0, 0, 0, 0.1], death: [-1.15, 0, 0.1, 0, -0.98 - (i % 3) * 0.33] }),
    ];
  });
  return [
    hop(rig, { base, w, d, far: 1.5, high: 0.5, squash: 0.07, pound: 0.75, lean: 0.2, rear: 0.62, fall: 'back' }),
    pose(top, { wind: [-0.12], strike: [0.16], hit: [-0.2], death: [-0.1] }), inStep(top, [0.05, 0, 0], { lag: 1 }), swing(top, [0.015, 0, 0.02], 1.6),
    papers,
    eyes(rig, base, [0.37, 0.6, d * 0.44], { look: 'angry', r: 0.17, color: '#ffb14a', socket: '#2c0d18', turn: 0, tilt: -0.56 }),
    // Ink, thrown out from under it when it lands.
    spray(rig, Array.from({ length: 11 }, (_, i) => part(taper(0.05, 0.17, 0.2 + (i % 3) * 0.12, 0.05, 0.17), i % 2 ? '#a3242e' : '#d33a3e', { p: [Math.sin(i * 0.571) * (1.5 + (i % 3) * 0.2), 0, Math.cos(i * 0.571) * (1.35 + (i % 2) * 0.2)], r: [Math.cos(i * 0.571) * 0.8, 0, -Math.sin(i * 0.571) * 0.8] })), { at: [0, 0.12, 0], to: [0, 0.15, 0], heavy: true }),
  ];
}, { light: 1.8, rough: 0.55, metal: 0.12, height: 3, size: 1.25 });

/** One complaint with a very sharp point and a letter sealed with teeth. */
export const inkQuill = sculpture({ gait: 'soar', size: 1.04, glow: 'sky', fall: 'front' }, (p) => {
  p.rod('gold', 0, -62, 35, 0, 35, -17, 1, 7);
  p.hinge(0, -6, 4, 'jab', () => {
    p.pair((s) => {
      p.oval('ivory', s * 14, 34, -20, 15, 56, 9, -31, 0, s * -9);
    });
    p.gem('blue', 0, 58, -29, 11, 49, 14, -22);
  });
  p.oval('navy', 0, -17, 12, 26, 25, 23);
  p.eyes(10, -10, 33, 7, 'angry');
});

export const deadLetter = sculpture({ gait: 'crawl', size: 0.96, glow: 'red', legs: 'bark' }, (p) => {
  p.box('straw', 0, 8, 0, 125, 32, 80);
  p.pair((s) => {
    p.rod('wine', s * 59, 25, -38, 0, 25, 29, 4);
  });
  p.hinge(0, 23, -35, 'lid', () => {
    p.pose({ draw: [-0.91], loose: [0.12] });
    p.box('ivory', 0, 3, 35, 128, 12, 80);
    p.box('red', 0, 13, 19, 29, 4, 35);
    p.drum('wine', 0, 14, 42, 19, 19, 8);
    p.eyes(20, 8, 76, 9, 'slit');
    p.pair((s) => {
      p.rod('ivory', s * 42, 0, 67, s * 42, -23, 66, 9, 0);
    });
  });
});
