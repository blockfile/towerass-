import { sculpture } from './stage.js';

/** Eleven faces on the bust. The ten that fell remember the hammer. */
export const eleventh = sculpture({ gait: 'march', size: 1.64, glow: 'fire', fall: 'side' }, (p) => {
  p.floor(0, 0, 61, 0);
  p.floor(0, 0, -61, 0);
  p.drum('oak', 0, 53, 0, 29, 51, 106);
  p.drum('ivory', 0, 8, 0, 58, 63, 16);
  p.drum('gold', 0, 106, 0, 61, 42, 26);
  p.hinge(0, 108, 0, p.spin('y', 0.47), () => {
    p.circle(10, (u, v) => {
      p.oval('silver', u * 52, 12, v * 52, 15, 28, 16);
      p.gem('pitch', u * 64, 18, v * 64, 7, 7, 7);
      p.gem('steel', u * 64, 6, v * 64, 8, 12, 8);
    });
  });
  p.hinge(0, 104, 0, 'nod', () => {
    p.oval('ivory', 0, 46, 0, 43, 57, 39);
    p.eyes(18, 59, 37, 12, 'angry');
    p.gem('straw', 0, 43, 38, 12, 19, 14);
    p.crown('gold', 0, 89, 0, 37);
    p.pair((s) => {
      p.oval('stone', s * 34, 64, -11, 20, 30, 27);
    });
  });
});

export const marbleNose = sculpture({ gait: 'drift', size: 0.99, glow: 'pink', fall: 'back' }, (p) => {
  p.hinge(0, 0, 0, 'jab', () => {
    p.gem('ivory', 0, 9, 4, 39, 65, 52, -31);
    p.pair((s) => {
      p.oval('silver', s * 26, -5, 18, 19, 22, 24);
      p.oval('navy', s * 21, -8, 39, 9);
    });
  });
  p.gem('gold', 0, 57, -15, 19, 25, 22);
});

export const malletMite = sculpture({ gait: 'crawl', size: 1.05, glow: 'lime', legs: 'rust' }, (p) => {
  p.oval('oak', 0, 3, 0, 42, 24, 39);
  p.eyes(19, 12, 34, 9);
  p.hinge(0, 16, 0, 'axe', () => {
    p.rod('bark', 0, 0, 0, 0, 52, 3, 7);
    p.drum('brass', 0, 61, 3, 21, 22, 96, 0, 0, 90);
    p.pair((s) => {
      p.drum('gold', s * 44, 61, 3, 24, 24, 11, 0, 0, 90);
    });
  });
});
