import { sculpture } from './stage.js';

/** Ysolde has turned back. A broken wing hangs from her shield and the road home from her belt. */
export const firstAscender = sculpture({ gait: 'stride', size: 1.61, glow: 'cyan', legs: 'navy', fall: 'back' }, (p) => {
  p.drum('steel', 0, 26, 0, 39, 36, 85);
  p.drum('teal', 0, -9, 0, 41, 45, 22);
  p.box('gold', 0, 22, 33, 22, 63, 13);
  p.hinge(0, 69, 0, 'nod', () => {
    p.oval('plum', 0, 32, -9, 39, 49, 35);
    p.oval('blush', 0, 28, 12, 32, 33, 25);
    p.eyes(13, 37, 34, 8, 'sad');
    p.pair((s) => {
      p.gem('wine', s * 27, 34, 7, 16, 53, 21);
    });
    p.gem('gold', 5, 57, 28, 16, 25, 7, 0, 0, -18);
  });
  p.hinge(-29, 64, 0, 'jab', () => {
    p.rod('silver', 0, 0, 0, -26, -29, 25, 15);
    p.gem('blue', -29, -24, 44, 43, 58, 16);
    p.gem('sun', -30, -18, 58, 19, 28, 6);
    p.wing('ice', -1, 86, 5);
  });
  p.hinge(35, 55, 3, 'axe', () => {
    p.rod('navy', 0, 0, 0, 20, -18, 28, 12);
    p.box('gold', 24, -3, 33, 42, 11, 11, 0, 0, -18);
    p.gem('silver', 48, 56, 34, 13, 74, 11, 0, 0, -21);
    p.gem('light', 49, 60, 42, 5, 53, 5, 0, 0, -21);
  });
});

export const trailMarker = sculpture({ gait: 'march', size: 0.96, glow: 'sun', fall: 'side' }, (p) => {
  p.oval('steel', 0, 23, 0, 53, 25, 45);
  p.oval('silver', 0, 55, 0, 37, 23, 34);
  p.eyes(14, 60, 32, 9);
  p.hinge(0, 72, 0, 'turn', () => {
    p.rod('oak', 0, 0, 0, 0, 57, 0, 6);
    p.gem('orange', 35, 45, 0, 43, 21, 7);
    p.gem('red', -24, 25, 0, 33, 16, 7);
  });
});

export const abandonedBoot = sculpture({ gait: 'hop', size: 0.92, glow: 'mint' }, (p) => {
  p.box('bark', 0, 9, 0, 56, 18, 106);
  p.oval('rust', 0, 32, 18, 32, 24, 53);
  p.drum('oak', 0, 60, -17, 33, 29, 81);
  p.drum('gold', 0, 96, -17, 37, 36, 13);
  p.eyes(14, 69, 12, 9);
  p.hinge(0, 98, -17, 'chime', () => {
    p.gem('sky', 7, 19, 0, 15, 36, 16, 0, 0, -29);
  });
});
