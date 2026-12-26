import { sculpture } from './stage.js';

/** Grole has a safe for a stomach. Even his knuckles are stacks of pay. */
export const paymaster = sculpture({ gait: 'trot', size: 2.04, glow: 'cyan', legs: 'rust', fall: 'back' }, (p) => {
  p.box('navy', 0, 27, 0, 128, 95, 101);
  p.box('steel', 0, 26, 50, 103, 78, 14);
  p.pair((s) => {
    p.box('gold', s * 54, 38, 46, 16, 98, 16);
  });
  p.hinge(0, 28, 62, p.spin('z', 1.1), () => {
    p.drum('brass', 0, 0, 0, 31, 32, 13, 84);
    p.hoop('gold', 0, 0, 10, 26, 6);
    p.circle(6, (u, v) => {
      p.rod('gold', 0, 0, 12, u * 28, v * 28, 12, 4);
    });
  });
  p.oval('pine', 0, 85, 2, 49, 38, 38);
  p.drum('gold', 0, 114, 2, 52, 45, 14);
  p.oval('lime', 0, 84, 34, 30, 14, 19);
  p.eyes(19, 102, 31, 11, 'angry');
  p.pair((s) => {
    p.hinge(s * 63, 56, 3, p.claw(s), () => {
      p.oval('rust', s * 12, 0, 0, 29);
      p.rod('oak', s * 9, 0, 0, s * 19, -25, 41, 14, 22);
      p.drum('brass', s * 21, -21, 44, 25, 25, 45);
      p.drum('gold', s * 21, -12, 44, 28, 28, 13);
      p.drum('sun', s * 21, 3, 44, 26, 26, 9);
    });
  });
});

export const tinPikeman = sculpture({ gait: 'run', size: 0.96, glow: 'fire', legs: 'steel' }, (p) => {
  p.drum('steel', 0, 22, 0, 31, 21, 61);
  p.drum('navy', 0, 52, 0, 23, 38, 24);
  p.eyes(13, 44, 29, 9, 'slit');
  p.gem('red', 0, 76, -7, 12, 29, 19, -37);
  p.hinge(22, 29, 7, 'jab', () => {
    p.rod('oak', 0, 0, -43, 21, 17, 61, 5);
    p.gem('silver', 22, 18, 71, 11, 12, 32);
  });
});

export const emptyPurse = sculpture({ gait: 'hop', size: 0.96, glow: 'mint', fall: 'sink' }, (p) => {
  p.hoop('gold', -38, 86, -6, 37, 7);
  p.pair((s) => {
    p.gem('straw', s * 48, 59, 0, 25, 18, 13);
  });
  p.oval('rust', 0, 43, 0, 51, 44, 47);
  p.hoop('brass', 0, 68, 5, 40, 7, 74);
  p.hinge(0, 71, -21, 'lid', () => {
    p.drum('gold', 0, 0, 23, 39, 39, 12, -11);
    p.oval('oak', 0, 14, 22, 33, 16, 32);
    p.eyes(14, 22, 49, 9);
    p.pair((s) => {
      p.rod('ivory', s * 19, 1, 52, s * 19, -21, 56, 7, 1);
    });
  });
});
