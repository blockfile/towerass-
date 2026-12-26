import { sculpture } from './stage.js';

/** The knight carries the whole sword rack into battle. */
export const oathkeeper = sculpture({ gait: 'stride', size: 1.54, glow: 'fire', legs: 'steel', fall: 'back' }, (p) => {
  p.drum('navy', 0, 35, 0, 48, 28, 93);
  p.drum('gold', 0, 4, 0, 36, 35, 13);
  p.box('red', 0, 9, 27, 31, 75, 10);
  p.pair((s) => {
    p.oval('silver', s * 40, 68, 0, 25, 26, 30);
    p.rod('steel', s * 12, 57, -27, s * 71, 136, -54, 11, 1);
    p.rod('ivory', s * 10, 59, -28, s * 35, 161, -55, 9, 0);
  });
  p.oval('steel', 0, 92, 3, 31, 36, 32);
  p.drum('silver', 0, 104, 5, 33, 34, 16);
  p.eyes(14, 98, 32, 11, 'slit');
  p.gem('red', 0, 128, 5, 11, 30, 17, -34);
  p.pair((s) => {
    p.hinge(s * 49, 61, 17, p.claw(s), () => {
      p.rod('navy', 0, 0, 0, s * 14, -31, 28, 14);
      p.oval('gold', s * 14, -28, 30, 17);
      p.box('gold', s * 25, -7, 31, 49, 8, 10, 0, 0, s * -18);
      p.gem('silver', s * 41, 39, 30, 16, 62, 8, 0, 0, s * -20);
      p.gem('sky', s * 41, 38, 37, 5, 46, 3, 0, 0, s * -20);
    });
  });
});

export const brokenHilt = sculpture({ gait: 'drift', size: 0.99, glow: 'cyan', fall: 'back' }, (p) => {
  p.rod('bark', 0, -54, 0, 0, -5, 0, 9);
  p.gem('red', 0, -57, 0, 16);
  p.hinge(0, -7, 0, 'axe', () => {
    p.box('gold', 0, 0, 0, 97, 14, 17);
    p.pair((s) => {
      p.gem('sun', s * 48, 8, 0, 14, 21, 15);
      p.gem('silver', s * 9, 34, 1, 17, 46, 8, 0, 0, s * -9);
    });
    p.eyes(0, 8, 13, 10);
  });
});

export const chainGlove = sculpture({ gait: 'crawl', size: 1.02, glow: 'sun', legs: 'steel' }, (p) => {
  p.box('navy', 0, 0, -8, 81, 43, 68);
  p.pair((s) => {
    p.hoop('gold', s * 57, 20, -30, 16, 6);
    p.oval('steel', s * 67, 38, -30, 13);
  });
  p.gem('red', 0, 23, -12, 15, 22, 17);
  p.box('gold', 0, 6, -34, 98, 48, 19);
  p.hinge(0, 6, 14, 'jab', () => {
    p.pair((s) => {
      p.box('steel', s * 29, 6, 20, 21, 34, 52, -12);
      p.box('silver', s * 9, 7, 26, 18, 39, 63, -12);
    });
    p.oval('steel', 45, 20, 12, 20, 24, 31);
    p.eyes(15, 27, 52, 9, 'angry');
  });
});
