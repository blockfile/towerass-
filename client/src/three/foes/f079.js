import { sculpture } from './stage.js';

/** A great manta swims on its back. The lighthouse hangs from its belly. */
export const overtow = sculpture({ gait: 'soar', size: 1.72, glow: 'cyan', fall: 'back' }, (p) => {
  p.oval('blue', 0, 21, 0, 66, 36, 83);
  p.oval('ice', 0, 32, 14, 55, 26, 59);
  p.pair((s) => {
    p.hinge(s * 41, 17, 0, p.flap(s), () => {
      p.gem('sky', s * 44, 0, -19, 53, 24, 74, 0, s * 26);
      p.gem('teal', s * 60, 4, -24, 37, 24, 58, 0, s * 26);
      p.gem('mint', s * 81, 8, -35, 24, 12, 33);
    });
  });
  p.eyes(26, 51, 59, 12, 'wide');
  p.hinge(0, 1, 0, 'chime', () => {
    p.drum('ivory', 0, -31, 0, 34, 17, 71);
    p.drum('red', 0, -32, 0, 28, 23, 18);
    p.drum('navy', 0, -65, 0, 31, 31, 10);
    p.drum('light', 0, -79, 0, 17, 17, 24);
    p.gem('wine', 0, -94, 0, 30, 18, 29);
  });
  p.hinge(0, 27, -59, 'tail', () => {
    p.rod('blue', 0, 0, 0, 0, 41, -57, 16, 3);
    p.gem('gold', 0, 44, -58, 27, 28, 11);
  });
});

export const upsideDownAnchor = sculpture({ gait: 'soar', size: 0.98, glow: 'sun', fall: 'front' }, (p) => {
  p.rod('navy', 0, -57, 0, 0, 53, 0, 10);
  p.hoop('gold', 0, -66, 0, 18, 6);
  p.box('brass', 0, -29, 0, 67, 12, 12);
  p.eyes(0, 11, 9, 9);
  p.hinge(0, 45, 0, 'turn', () => {
    p.pair((s) => {
      p.rod('steel', 0, 0, 0, s * 42, 2, 0, 12);
      p.rod('silver', s * 42, 2, 0, s * 54, -35, 0, 13, 2);
    });
  });
});

export const airBubble = sculpture({ gait: 'drift', size: 0.91, glow: 'lime', fall: 'sink' }, (p) => {
  p.hinge(0, 0, 0, 'pulse', () => {
    p.oval('teal', 0, 0, 0, 47);
    p.oval('mint', -12, 22, 19, 21);
    p.hoop('ice', 0, 0, 3, 44, 4, -23);
    p.eyes(16, 6, 40, 10, 'wide');
  });
  p.pair((s) => {
    p.oval('sky', s * 52, 43, -18, 17);
    p.oval('ice', s * 63, 72, -19, 9);
  });
  p.oval('teal', 0, -62, 0, 19);
});
