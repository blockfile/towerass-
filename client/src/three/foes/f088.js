import { sculpture } from './stage.js';

/** The engine keeps its tears in a pair of pressure tanks. */
export const sorrowEngine = sculpture({ gait: 'crawl', size: 2.07, glow: 'sky', legs: 'steel', fall: 'side' }, (p) => {
  p.box('navy', 0, 36, 0, 108, 114, 89);
  p.box('teal', 0, 36, 39, 93, 93, 22);
  p.hinge(0, 95, 0, 'lift', () => {
    p.drum('brass', 0, 6, 0, 31, 34, 22);
    p.drum('steel', 0, 26, 0, 21, 18, 33);
    p.drum('gold', 0, 41, 0, 27, 27, 11);
  });
  p.pair((s) => {
    p.hoop('brass', s * 23, 64, 51, 19, 6, -12);
    p.gem('light', s * 22, 34, 58, 8, 22, 9);
    p.hinge(s * 54, 54, 0, p.claw(s), () => {
      p.rod('steel', 0, 0, 0, s * 19, -18, 17, 13);
      p.drum('sky', s * 26, -11, 19, 24, 24, 71);
      p.drum('navy', s * 26, 22, 19, 28, 28, 16);
      p.drum('silver', s * 26, -39, 19, 27, 27, 13);
    });
  });
  p.eyes(22, 62, 52, 11, 'sad');
  p.box('steel', 0, 7, 51, 55, 9, 9);
});

export const rustedTap = sculpture({ gait: 'drift', size: 0.99, glow: 'mint', fall: 'back' }, (p) => {
  p.drum('oak', -17, 0, 0, 16, 16, 66);
  p.rod('brass', -17, 8, 0, 28, 8, 0, 13);
  p.drum('gold', 31, 0, 0, 13, 15, 31);
  p.eyes(0, 16, 13, 9);
  p.hinge(-17, 34, 0, p.spin('y', 1.1), () => {
    p.hoop('red', 0, 0, 0, 32, 6, 90);
    p.box('red', 0, 0, 0, 64, 8, 8);
  });
  p.gem('light', 31, -39, 0, 11, 22, 11);
});

export const springHeel = sculpture({ gait: 'hop', size: 0.98, glow: 'fire', fall: 'side' }, (p) => {
  p.box('steel', 0, 11, 0, 59, 22, 83);
  p.hoop('gold', 0, 34, 0, 27, 6, 73);
  p.hoop('gold', 0, 51, 0, 27, 6, 73);
  p.hinge(0, 54, 0, 'lift', () => {
    p.hoop('gold', 0, 14, 0, 27, 6, 73);
    p.box('red', 0, 34, 0, 74, 33, 61);
    p.eyes(17, 37, 31, 10, 'angry');
  });
});
