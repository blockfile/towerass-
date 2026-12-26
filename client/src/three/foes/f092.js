import { sculpture } from './stage.js';

/** An iron weight draws three broken floors into its orbit. */
export const gravity = sculpture({ gait: 'soar', size: 1.89, glow: 'lime', fall: 'sink' }, (p) => {
  p.drum('navy', 0, 0, 0, 36, 69, 94);
  p.drum('steel', 0, -42, 0, 67, 73, 16);
  p.hoop('steel', 0, 62, 0, 31, 14);
  p.hoop('gold', 0, 62, 9, 28, 7);
  p.gem('gold', 0, 4, 55, 28, 28, 10);
  p.gem('light', 0, 5, 61, 13, 16, 6);
  p.hinge(0, 11, 0, p.spin('y', 0.86), () => {
    p.circle(3, (u, v, a, i) => {
      p.box('silver', u * 83, (i - 1) * 41, v * 83, 52, 13, 28, 0, a, 14);
      p.box('teal', u * 83, (i - 1) * 41 + 11, v * 83, 42, 11, 26, 0, a, 14);
    });
  });
  p.pair((s) => {
    p.hinge(s * 32, 21, 0, p.claw(s), () => {
      p.rod('brass', 0, 0, 0, s * 18, 12, 39, 12);
      p.gem('steel', s * 19, 8, 41, 21, 27, 22);
    });
  });
});

export const fallingStar = sculpture({ gait: 'drift', size: 0.99, glow: 'fire', fall: 'back' }, (p) => {
  p.hinge(0, 0, 0, p.spin('z', 1.1), () => {
    p.circle(5, (u, v, a) => {
      p.gem('gold', u * 29, v * 29, 0, 16, 32, 15, 0, 0, -a);
    });
  });
  p.oval('coral', 0, 0, 0, 23);
  p.eyes(0, 8, 21, 11);
  p.rod('sun', 0, 5, -12, 0, 62, -67, 16, 2);
});

export const ballAndChain = sculpture({ gait: 'hop', size: 1.05, glow: 'sky', fall: 'side' }, (p) => {
  p.oval('navy', 0, 42, 0, 47);
  p.drum('steel', 0, 61, 0, 47, 48, 14);
  p.eyes(19, 47, 43, 9, 'angry');
  p.hinge(0, 78, 0, 'chime', () => {
    p.hoop('brass', 0, 11, 0, 18, 5);
    p.hoop('gold', 0, 34, 0, 18, 5, 0, 90);
    p.hoop('silver', 0, 61, 0, 21, 7);
  });
});
