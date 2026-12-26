import { sculpture } from './stage.js';

/** The executioner grows out of a chess rook among the roses. */
export const headsman = sculpture({ gait: 'march', size: 1.66, glow: 'sun', fall: 'front' }, (p) => {
  p.floor(0, 0, 63, 0);
  p.floor(0, 0, -63, 0);
  p.drum('ink', 0, 54, 0, 34, 58, 108);
  p.drum('red', 0, 9, 0, 61, 65, 18);
  p.drum('steel', 0, 97, 0, 48, 32, 33);
  p.hinge(0, 107, 0, 'turn', () => {
    p.drum('navy', 0, 23, 0, 44, 45, 56);
    p.circle(8, (u, v, a) => {
      p.box('silver', u * 37, 60, v * 37, 21, 27, 17, 0, a);
    });
    p.eyes(17, 30, 41, 12, 'sad');
    p.bloom('rose', -32, 47, 30, 17);
  });
  p.hinge(41, 97, 13, 'axe', () => {
    p.oval('steel', 11, 0, 0, 25);
    p.rod('gold', 9, -12, 17, 33, 107, 17, 7);
    p.oval('ink', 15, 22, 18, 16);
    p.gem('silver', 34, 91, 17, 61, 35, 12, 0, 0, 12);
    p.hoop('gold', 33, 86, 22, 14, 5);
  });
  p.rod('steel', -35, 88, 10, -59, 60, 45, 16);
  p.oval('navy', -59, 60, 45, 23);
  p.bloom('red', -59, 89, 45, 24);
});

export const thornWhip = sculpture({ gait: 'drift', size: 1.05, glow: 'lime', fall: 'sink' }, (p) => {
  p.bloom('red', 0, 13, 0, 36);
  p.eyes(0, 24, 22, 10);
  p.hinge(0, 13, 0, 'turn', () => {
    p.rod('pine', 0, 0, -8, -49, -33, 2, 14, 9);
    p.rod('fern', -49, -33, 2, 20, -49, 36, 10, 6);
    p.rod('lime', 20, -49, 36, 65, -29, 33, 6, 0);
    p.gem('gold', -40, -21, 12, 9, 19, 6);
  });
});

export const choppingBlock = sculpture({ gait: 'hop', size: 0.96, glow: 'fire' }, (p) => {
  p.drum('bark', 0, 31, 0, 53, 61, 62);
  p.drum('straw', 0, 63, 0, 48, 46, 7);
  p.hoop('oak', 0, 68, 0, 27, 4, 90);
  p.eyes(20, 43, 49, 11);
  p.hinge(0, 60, 0, 'axe', () => {
    p.box('silver', 0, 14, 0, 67, 32, 12, 0, 0, -9);
    p.rod('rust', 13, 23, 0, 61, 64, -17, 8);
  });
});
