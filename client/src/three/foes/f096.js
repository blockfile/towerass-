import { sculpture } from './stage.js';

/** The darkness cups its hands round the last light, shielding it from the wind or about to snuff it out. */
export const lastFlame = sculpture({ gait: 'soar', size: 1.61, glow: 'fire', fall: 'front' }, (p) => {
  p.drum('brass', 0, -35, 0, 31, 37, 14);
  p.drum('gold', 0, 42, 0, 11, 32, 31);
  p.hoop('gold', 0, 72, 0, 18, 5);
  p.pair((s) => {
    p.rod('brass', s * 28, -33, 0, s * 28, 28, 0, 4);
  });
  p.hinge(0, -25, 0, 'pulse', () => {
    p.gem('orange', 0, 23, 0, 22, 37, 21, 0, 0, -13);
    p.gem('light', 0, 17, 14, 11, 26, 11);
  });
  p.oval('pitch', 0, 37, -43, 57, 79, 43);
  p.gem('iris', 0, 113, -58, 22, 43, 29, -18);
  p.pair((s) => {
    p.gem('light', s * 25, 84, -18, 12, 6, 8, 0, 0, s * 21);
  });
  p.pair((s) => {
    p.hinge(s * 41, 22, -41, p.claw(s), () => {
      p.rod('navy', 0, 0, 0, s * 38, -41, 56, 18);
      p.oval('plum', s * 23, -44, 67, 28, 20, 26);
      for (let i = 0; i < 4; i++) {
        p.rod('lilac', s * (12 + i * 9), -42, 74, s * (20 + i * 9), -8 + i * 5, 88 - i * 5, 7, 2);
      }
    });
  });
});

export const wickWorm = sculpture({ gait: 'drift', size: 1.03, glow: 'fire', fall: 'sink' }, (p) => {
  p.rod('oak', -32, -41, 0, 21, -19, 11, 15);
  p.rod('straw', 21, -19, 11, -9, 18, 0, 14);
  p.oval('ivory', -10, 19, 0, 21);
  p.eyes(0, 23, 19, 10);
  p.hinge(-7, 31, 0, 'nod', () => {
    p.rod('bark', 0, 0, 0, 7, 27, -3, 6);
    p.gem('orange', 8, 32, 0, 18, 29, 17);
    p.gem('light', 8, 28, 12, 9);
  });
});

export const oilSlick = sculpture({ gait: 'crawl', size: 1.03, glow: 'lime', legs: 'pine' }, (p) => {
  p.oval('teal', 0, 0, 0, 62, 18, 49);
  p.pair((s) => {
    p.oval('pine', s * 42, 1, -12, 37, 16, 23);
  });
  p.hinge(0, 4, 9, 'lift', () => {
    p.pose({ draw: [0, 0, -0.55, 0, 0.1, 0, 0.25], loose: [0, 0, 0.47] });
    p.oval('navy', 0, 11, 0, 33, 29, 34);
    p.gem('mint', -5, 45, -14, 16, 39, 14, -31);
    p.eyes(14, 21, 28, 10, 'angry');
  });
});
