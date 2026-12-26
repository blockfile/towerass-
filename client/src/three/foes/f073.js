import { sculpture } from './stage.js';

/** A retired dragon, fur stole, pearls and a fan of hot coals. */
export const duchessCinder = sculpture({ gait: 'trot', size: 1.88, glow: 'fire', legs: 'wine', fall: 'side' }, (p) => {
  p.oval('wine', 0, 18, -11, 58, 57, 78);
  p.oval('rust', 0, 25, 26, 43, 50, 48);
  p.hoop('ivory', 0, 58, 19, 48, 14, 76);
  p.hinge(0, 49, 32, 'nod', () => {
    p.oval('coral', 0, 31, 7, 41, 43, 42);
    p.oval('red', 0, 17, 45, 41, 22, 36);
    p.eyes(17, 40, 42, 11, 'slit');
    p.crown('gold', 0, 67, 5, 36);
    p.pair((s) => {
      p.rod('straw', s * 26, 53, 0, s * 55, 94, -18, 12, 1);
      p.oval('gold', s * 39, 21, 5, 11);
      p.gem('ivory', s * 24, 6, 71, 8, 15, 9);
    });
  });
  p.pair((s) => {
    p.hinge(s * 39, 43, -24, p.flap(s), () => {
      p.gem('red', s * 40, 26, 0, 48, 47, 17, 0, 0, s * 21);
      p.rod('gold', 0, 0, 0, s * 79, 63, -9, 9, 2);
      p.gem('wine', s * 24, 31, -12, 25, 61, 18, 0, 0, s * -14);
    });
  });
  p.hinge(0, 10, -70, 'tail', () => {
    p.rod('red', 0, 0, 0, 29, 12, -26, 19, 10);
    p.gem('orange', 41, 39, -34, 24, 39, 16, 0, 0, -26);
    p.gem('light', 44, 44, -27, 11, 24, 10);
  });
});

export const pensionBook = sculpture({ gait: 'hop', size: 0.92, glow: 'mint' }, (p) => {
  p.box('blue', 0, 6, 0, 104, 12, 84);
  p.box('ivory', 0, 22, 0, 99, 27, 77);
  p.eyes(21, 23, 39, 8);
  p.hinge(0, 36, -37, 'lid', () => {
    p.box('navy', 0, 4, 39, 107, 12, 84);
    p.drum('gold', 0, 13, 38, 22, 22, 8);
    p.box('red', 26, 14, 58, 11, 6, 76);
  });
});

export const chimneyImp = sculpture({ gait: 'run', size: 0.99, glow: 'sky', legs: 'rust' }, (p) => {
  p.drum('rust', 0, 25, 0, 27, 38, 68);
  p.drum('bark', 0, 60, 0, 39, 39, 16);
  p.drum('pitch', 0, 68, 0, 29, 29, 5);
  p.eyes(13, 39, 29, 9, 'angry');
  p.hinge(0, 64, 0, 'pulse', () => {
    p.oval('steel', 0, 22, 0, 24);
    p.oval('silver', 17, 47, 0, 22);
    p.gem('cyan', 1, 31, 15, 13, 32, 12);
  });
});
