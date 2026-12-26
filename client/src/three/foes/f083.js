import { sculpture } from './stage.js';

/** Half a dead sapling, half an orchard, with the last fruit still deciding. */
export const maybeTree = sculpture({ gait: 'crawl', size: 1.87, glow: 'mint', legs: 'bark', fall: 'back' }, (p) => {
  p.rod('oak', 0, -25, 0, 0, 76, 0, 43, 18);
  p.rod('straw', 0, 0, 32, 0, 58, 17, 16, 7);
  p.eyes(13, 44, 22, 10, 'wide');
  p.hinge(0, 43, 0, 'turn', () => {
    p.rod('bark', 0, 0, 0, -63, 31, 0, 15, 9);
    p.rod('oak', -63, 31, 0, -76, 82, -17, 9, 1);
    p.rod('straw', -68, 59, -9, -104, 71, 6, 6, 0);
    p.rod('bark', 0, 0, 0, 2, 98, -14, 11, 1);
    p.rod('fern', 0, 0, 0, 53, 48, -5, 16, 7);
    p.oval('lime', 47, 54, 0, 37, 42, 39);
    p.oval('pine', 76, 35, -7, 37, 35, 30);
    p.oval('mint', 26, 76, -15, 31);
    p.bloom('pink', 63, 54, 29, 17);
  });
  p.hinge(34, 77, 13, 'chime', () => {
    p.rod('pine', 0, 0, 0, 0, -27, 0, 4);
    p.oval('coral', 0, -31, 0, 14);
    p.gem('light', 2, -25, 12, 5);
  });
});

export const seedOfDoubt = sculpture({ gait: 'hop', size: 1.01, glow: 'pink', fall: 'sink' }, (p) => {
  p.oval('oak', 0, 38, 0, 39, 41, 34);
  p.eyes(16, 51, 29, 10, 'sad');
  p.hinge(0, 69, 0, 'pulse', () => {
    p.rod('pine', 0, 0, 0, 6, 24, 0, 6);
    p.gem('lime', 26, 31, 0, 38, 16, 13, 0, 0, 21);
    p.gem('mint', -23, 29, 0, 34, 13, 12, 0, 0, -31);
  });
});

export const emptyBark = sculpture({ gait: 'drift', size: 1.03, glow: 'fire', fall: 'side' }, (p) => {
  p.hoop('bark', 0, 4, 0, 44, 15, -14);
  p.hoop('straw', 0, 6, 12, 42, 6, -14);
  p.eyes(0, 9, 4, 13);
  p.pair((s) => {
    p.hinge(s * 28, -23, 0, p.claw(s), () => {
      p.rod('oak', 0, 0, 0, s * 29, -23, 17, 13, 6);
      p.gem('red', s * 30, -18, 31, 9, 19, 12);
    });
  });
});
