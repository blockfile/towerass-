import { sculpture } from './stage.js';

/** The desk has grown a pair of drafting arms. A little model of the tower waits on top. */
export const draughtsman = sculpture({ gait: 'trot', size: 1.83, glow: 'cyan', legs: 'bark', fall: 'back' }, (p) => {
  p.box('oak', 0, 16, 0, 141, 42, 99);
  p.box('brass', 0, 38, 0, 149, 13, 104);
  p.box('sky', 0, 47, 0, 118, 7, 72);
  p.pair((s) => {
    p.drum('ivory', s * 54, 52, 0, 12, 12, 96, 90);
  });
  p.hinge(0, 51, -6, 'lift', () => {
    p.drum('navy', 0, 21, 0, 25, 33, 48);
    p.drum('gold', 0, 46, 0, 31, 31, 9);
    p.drum('silver', 0, 67, 0, 19, 21, 39);
    p.gem('teal', 0, 94, 0, 28, 34, 28);
    p.eyes(0, 68, 21, 11, 'wide');
  });
  p.hinge(63, 26, 0, 'axe', () => {
    p.rod('brass', 0, 0, 0, 27, 36, 29, 9);
    p.rod('steel', 27, 36, 29, 14, 62, 47, 9);
    p.oval('gold', 14, 62, 47, 14);
    p.rod('orange', 2, 94, 47, 39, -9, 47, 9);
    p.rod('ink', 39, -9, 47, 43, -25, 47, 8, 1);
  });
  p.hinge(-64, 31, 0, 'jab', () => {
    p.rod('gold', 0, 0, 0, -19, 28, 18, 11);
    p.rod('oak', -19, 28, 18, -25, 7, 39, 9);
    p.box('red', -25, 6, 43, 37, 41, 33);
    p.box('ivory', -25, 15, 43, 39, 17, 36);
  });
});

export const inkSpill = sculpture({ gait: 'hop', size: 0.95, glow: 'pink', fall: 'sink' }, (p) => {
  p.oval('plum', 0, 15, 0, 63, 16, 57);
  p.pair((s) => {
    p.oval('iris', s * 54, 9, 16, 18, 10, 22);
  });
  p.hinge(0, 15, 0, 'pulse', () => {
    p.oval('navy', 0, 29, 0, 31, 39, 29);
    p.gem('lilac', 6, 66, -6, 17, 29, 17, -19);
    p.eyes(13, 39, 24, 9);
  });
});

export const foldedPlan = sculpture({ gait: 'drift', size: 0.94, glow: 'sun', fall: 'side' }, (p) => {
  p.box('teal', 0, 0, 0, 57, 109, 16);
  p.box('cyan', 0, 0, 9, 41, 71, 5);
  p.eyes(0, 19, 14, 12);
  p.pair((s) => {
    p.hinge(s * 23, 0, 0, p.flare(s), () => {
      p.drum('sky', s * 17, 0, 0, 17, 17, 126);
      p.drum('gold', s * 17, 56, 0, 19, 19, 13);
      p.gem('ivory', s * 17, 76, 0, 12, 26, 12);
    });
  });
});
