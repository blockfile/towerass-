import { sculpture } from './stage.js';

/** Grandmother knits the dark with two needles, dragging a shawl full of stars. */
export const grandmother = sculpture({ gait: 'crawl', size: 1.99, glow: 'sun', legs: 'plum', fall: 'back' }, (p) => {
  p.oval('iris', 0, 9, -13, 70, 46, 65);
  p.drum('plum', 0, 34, 9, 31, 65, 65);
  p.circle(9, (u, v) => {
    p.gem('lilac', u * 53, 20, v * 53, 9, 19, 11);
  });
  p.hinge(0, 57, 11, 'nod', () => {
    p.oval('silver', 0, 30, -13, 47, 44, 46);
    p.oval('milk', 0, 68, -25, 29);
    p.oval('pitch', 0, 17, 16, 39, 33, 29);
    p.eyes(16, 27, 40, 10, 'sad');
    p.pair((s) => {
      p.hoop('gold', s * 17, 25, 43, 16, 4, -18);
    });
  });
  p.pair((s) => {
    p.hinge(s * 47, 40, 4, p.claw(s), () => {
      p.rod('plum', 0, 0, 0, s * 12, -12, 38, 21);
      p.oval('mint', s * 12, -12, 38, 16);
      p.rod('ivory', s * 42, -19, 37, s * -73, 57, 54, 6, 1);
      p.oval('gold', s * 42, -19, 37, 9);
    });
  });
  p.oval('rose', -25, 2, 55, 22);
  p.hoop('ivory', -25, 2, 56, 22, 3, 0, 21);
});

export const threadbareBear = sculpture({ gait: 'run', size: 0.94, glow: 'cyan', legs: 'oak' }, (p) => {
  p.oval('straw', 0, 17, 0, 37, 42, 29);
  p.oval('rust', 0, 64, 7, 42, 36, 31);
  p.oval('ivory', 0, 55, 31, 19, 13, 15);
  p.eyes(16, 73, 31, 8, 'sad');
  p.pair((s) => {
    p.oval('oak', s * 32, 88, 0, 18);
    p.hinge(s * 28, 32, 0, p.claw(s), () => {
      p.oval('rust', s * 12, 0, 13, 18, 15, 29);
    });
  });
});

export const knittingNest = sculpture({ gait: 'drift', size: 0.95, glow: 'fire', fall: 'back' }, (p) => {
  p.oval('teal', 0, -6, 0, 43, 37, 46);
  p.pair((s) => {
    p.hoop('mint', 0, -1, 0, 41, 5, 0, s * 36);
  });
  p.hinge(0, 10, 0, 'jab', () => {
    p.pair((s) => {
      p.rod('brass', s * 13, -22, 0, s * 46, 60, 6, 6, 2);
      p.oval('sun', s * 44, 60, 6, 11);
    });
    p.eyes(18, 5, 40, 11);
  });
});
