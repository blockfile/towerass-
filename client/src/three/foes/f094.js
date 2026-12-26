import { sculpture } from './stage.js';

/** The key turns a second time. The sentry draws the door bolts like blades. */
export const secondGatekeeper = sculpture({ gait: 'stride', size: 1.71, glow: 'fire', legs: 'steel', fall: 'back' }, (p) => {
  p.box('navy', 0, 39, -18, 95, 124, 59);
  p.pair((s) => {
    p.box('gold', s * 41, 55, 13, 14, 153, 14);
    p.gem('ivory', s * 41, 137, 13, 11, 27, 11);
  });
  p.hoop('gold', 0, 106, -1, 41, 11);
  p.gem('steel', 0, 81, 15, 40, 56, 35);
  p.eyes(17, 92, 37, 10, 'angry');
  p.hinge(0, 26, 13, 'turn', () => {
    p.drum('brass', 0, 0, 3, 33, 33, 18, 73);
    p.hoop('gold', 0, 7, 16, 24, 6, -16);
    p.gem('fire', 0, 6, 17, 12, 13, 8);
    p.box('fire', 0, -7, 14, 10, 18, 8);
  });
  p.pair((s) => {
    p.hinge(s * 43, 67, 4, p.claw(s), () => {
      p.oval('silver', s * 18, 0, 0, 25);
      p.rod('navy', s * 18, 0, 0, s * 22, -19, 36, 18);
      p.hoop('brass', s * 21, -13, 36, 21, 7);
      p.box('gold', s * 40, 26, 38, 14, 106, 16, 0, 0, s * -24);
      p.box('ivory', s * 68, 69, 38, 37, 21, 16, 0, 0, s * -24);
      p.gem('steel', s * 68, 90, 39, 14, 28, 13, 0, 0, s * -25);
    });
  });
});

export const doorstop = sculpture({ gait: 'crawl', size: 1.02, glow: 'sun', legs: 'oak' }, (p) => {
  p.box('oak', 0, 3, 0, 81, 21, 128);
  p.box('straw', 0, 18, -8, 83, 23, 111, 21);
  p.eyes(18, 29, -4, 10);
  p.hinge(0, 32, -42, 'jab', () => {
    p.hoop('gold', 0, 22, 0, 23, 7);
    p.gem('light', 0, 22, 2, 10);
  });
});

export const peephole = sculpture({ gait: 'drift', size: 1.03, glow: 'lime', fall: 'side' }, (p) => {
  p.hoop('brass', 0, 0, 0, 41, 11, -21);
  p.eyes(0, 2, 5, 22, 'wide');
  p.hinge(0, 48, 2, 'turn', () => {
    p.drum('gold', 0, -31, 28, 26, 26, 6, 69);
    p.gem('red', 0, -25, 34, 11);
  });
});
