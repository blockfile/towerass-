import { sculpture } from './stage.js';

/** An anxious coin runs the press from inside a rolling bullion vault. */
export const mintmaster = sculpture({ gait: 'crawl', size: 2.09, glow: 'sky', legs: 'brass', fall: 'front' }, (p) => {
  p.box('rust', 0, 22, 0, 113, 81, 89);
  p.box('gold', 0, 57, 0, 126, 12, 93);
  p.pair((s) => {
    p.box('straw', s * 47, 18, 44, 14, 87, 18);
  });
  p.hinge(0, 68, 1, p.spin('z', -0.6), () => {
    p.drum('brass', 0, 0, 0, 54, 54, 23, 65);
    p.drum('gold', 0, 4, 9, 47, 47, 19, 65);
    p.circle(12, (u, v, a) => {
      p.gem('sun', u * 43, v * 43, 11, 5, 10, 6, 0, 0, -a);
    });
  });
  p.eyes(16, 89, 17, 10, 'sad');
  p.box('bark', 0, 64, 24, 29, 6, 5);
  p.pair((s) => {
    p.hinge(s * 52, 36, 0, p.claw(s), () => {
      p.rod('brass', 0, 0, 0, s * 26, -9, 34, 13, 11);
      p.drum('gold', s * 29, -3, 41, 28, 27, 51);
      p.drum('red', s * 29, 1, 41, 29, 29, 14);
      p.drum('sun', s * 29, 23, 41, 19, 19, 5);
    });
  });
});

export const clippedPenny = sculpture({ gait: 'run', size: 0.95, glow: 'ice', legs: 'brass' }, (p) => {
  p.hinge(0, 11, 0, p.spin('z', 1.3), () => {
    p.drum('rust', 0, 8, 0, 45, 45, 18, 73);
    p.drum('gold', 0, 11, 9, 39, 39, 13, 73);
    p.pair((s) => {
      p.gem('sun', s * 38, 28, 0, 19, 14, 10);
    });
  });
  p.eyes(0, 29, 21, 15, 'wide');
});

export const countingFrame = sculpture({ gait: 'march', size: 0.94, glow: 'red', fall: 'back' }, (p) => {
  p.pair((s) => {
    p.box('oak', s * 52, 59, 0, 13, 118, 24);
    p.box('brass', s * 52, 111, 0, 19, 19, 30);
  });
  p.box('rust', 0, 7, 0, 117, 14, 39);
  p.box('oak', 0, 113, 0, 117, 14, 24);
  p.hinge(0, 62, 0, 'turn', () => {
    p.pair((s) => {
      p.box('straw', 0, s * 24, 0, 109, 6, 6);
      p.oval('red', s * 12, s * 24, 0, 11, 16, 15);
      p.oval('gold', s * 34, s * 24, 0, 11, 16, 15);
    });
  });
  p.eyes(16, 114, 12, 9);
});
