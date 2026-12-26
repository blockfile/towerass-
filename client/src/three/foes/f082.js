import { sculpture } from './stage.js';

/** A red velvet muzzle, tight as a drum, listening with both hands. */
export const hush = sculpture({ gait: 'stride', size: 1.67, glow: 'ice', legs: 'wine', fall: 'front' }, (p) => {
  p.drum('red', 0, 37, 0, 35, 18, 87);
  p.drum('plum', 0, 74, 0, 49, 43, 18);
  p.hinge(0, 72, 0, 'nod', () => {
    p.oval('wine', 0, 35, 0, 41, 54, 38);
    p.pair((s) => {
      p.rod('coral', s * 17, 66, -6, s * 49, 91, -18, 11, 2);
    });
    p.eyes(16, 51, 31, 11, 'slit');
    p.box('ivory', 0, 17, 35, 55, 16, 11);
    p.gem('pitch', 0, 17, 42, 9, 13, 6);
  });
  p.pair((s) => {
    p.hinge(s * 36, 66, 0, p.flare(s), () => {
      p.rod('wine', 0, 0, 0, s * 26, 24, 9, 17, 13);
      p.oval('coral', s * 31, 48, 18, 23, 31, 16);
      p.hoop('red', s * 31, 49, 31, 16, 6);
      for (let i = 0; i < 3; i++) {
        p.rod('blush', s * (18 + i * 12), 62, 23, s * (21 + i * 15), 89 - i * 4, 13, 6, 4);
      }
    });
  });
});

export const fingerToLips = sculpture({ gait: 'soar', size: 0.86, glow: 'fire', fall: 'front' }, (p) => {
  p.oval('silver', 0, -32, 0, 33, 36, 27);
  p.eyes(14, -21, 24, 9);
  p.hinge(-6, -21, 0, 'jab', () => {
    p.rod('ivory', 0, 0, 0, -7, 85, 0, 13, 11);
    p.oval('ivory', -7, 82, 0, 13);
    p.pair((s) => {
      p.oval('silver', s * 22, 6, 15, 11, 18, 12);
    });
  });
});

export const muffledDrum = sculpture({ gait: 'run', size: 1.03, glow: 'sky', legs: 'wine' }, (p) => {
  p.drum('coral', 0, 8, 0, 52, 41, 69);
  p.pair((s) => {
    p.rod('oak', s * 28, 20, 0, s * 68, 86, 0, 5);
    p.oval('gold', s * 68, 86, 0, 11);
  });
  p.drum('navy', 0, 38, 0, 54, 54, 15);
  p.eyes(21, 21, 48, 11);
  p.hinge(0, 45, 0, 'pulse', () => {
    p.drum('ivory', 0, 0, 0, 48, 48, 8);
    p.box('blue', 0, 8, 0, 101, 9, 24, 0, 28);
    p.hoop('gold', 0, 14, 0, 18, 5, 90);
  });
});
