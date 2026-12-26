import { sculpture } from './stage.js';

/** The fool balances on an exploding drum. Only his hat is still laughing. */
export const jester = sculpture({ gait: 'hop', size: 1.52, glow: 'cyan', fall: 'side' }, (p) => {
  p.drum('red', 0, 21, 0, 41, 45, 42);
  p.drum('gold', 0, 43, 0, 47, 48, 8);
  p.hinge(0, 44, 0, 'turn', () => {
    p.rod('plum', 0, 0, 0, -21, 51, 0, 20, 32);
    p.rod('iris', -21, 50, 0, 0, 98, 0, 29, 18);
    p.oval('ivory', 0, 113, 8, 32, 32, 31);
    p.eyes(13, 124, 34, 9, 'slit');
    p.oval('red', 0, 111, 39, 10);
    p.pair((s) => {
      p.hinge(s * 13, 136, 0, p.flare(s), () => {
        p.rod('teal', 0, 0, 0, s * 41, 23, -13, 17, 11);
        p.rod('mint', s * 41, 23, -13, s * 57, -7, -13, 12, 1);
        p.oval('gold', s * 57, -7, -13, 11);
      });
    });
    p.pair((s) => {
      p.hinge(s * 13, 78, 3, p.claw(s), () => {
        p.rod('gold', 0, 0, 0, s * 39, -18, 21, 11, 6);
        p.oval('milk', s * 46, -16, 27, 17);
        p.gem('red', s * 58, 13, 30, 17, 26, 9);
      });
    });
  });
});

export const bananaPeel = sculpture({ gait: 'drift', size: 0.86, glow: 'fire', fall: 'sink' }, (p) => {
  p.oval('straw', 0, 5, 0, 22, 30, 24);
  p.eyes(10, 17, 21, 8);
  p.hinge(0, 0, 0, p.spin('y', 1.4), () => {
    p.circle(4, (u, v) => {
      p.rod('sun', 0, 0, 0, u * 57, 8, v * 57, 19, 13);
      p.rod('gold', u * 57, 8, v * 57, u * 72, -17, v * 72, 14, 2);
    });
  });
});

export const prankJack = sculpture({ gait: 'march', size: 1, glow: 'sun', fall: 'front' }, (p) => {
  p.box('iris', 0, 34, 0, 88, 68, 80);
  p.box('rose', 0, 60, 0, 95, 14, 88);
  p.gem('gold', 0, 31, 41, 19, 23, 7);
  p.hinge(0, 68, 0, 'lift', () => {
    p.hoop('silver', 0, 13, 0, 19, 6, 80);
    p.oval('teal', 0, 45, 0, 32);
    p.eyes(13, 54, 29, 9, 'angry');
    p.gem('pink', 0, 80, -3, 21, 27, 22);
    p.pair((s) => {
      p.oval('pink', s * 33, 45, 0, 13);
    });
  });
});
