import { sculpture } from './stage.js';

/** The keeper carries the whole dovecote on his back. */
export const feathered = sculpture({ gait: 'soar', size: 1.71, glow: 'sky', fall: 'front' }, (p) => {
  p.oval('milk', 0, -13, 4, 48, 51, 67);
  p.gem('silver', 0, -28, -56, 52, 26, 58);
  p.drum('rust', 0, 41, -34, 37, 38, 87);
  p.drum('teal', 0, 104, -34, 1, 54, 59);
  p.circle(6, (u, v) => {
    p.oval('pitch', u * 34, 55, v * 34, 13, 21, 13);
  });
  p.hinge(0, 8, 42, 'nod', () => {
    p.oval('ivory', 0, 25, 9, 37, 42, 36);
    p.oval('teal', 0, 7, 7, 39, 18, 32);
    p.eyes(16, 35, 39, 10);
    p.rod('orange', 0, 26, 35, 0, 13, 78, 13, 0);
    p.box('straw', 0, 14, 71, 71, 29, 6, -17);
    p.drum('red', 0, 17, 76, 10, 10, 6, 65);
  });
  p.pair((s) => {
    p.hinge(s * 34, -4, 3, p.flap(s), () => {
      p.wing('silver', s, 94, 6);
      p.wing('milk', s, 74, 5);
      p.rod('gold', 0, 7, 0, s * 77, 36, 13, 6, 2);
    });
  });
});

export const lostParcel = sculpture({ gait: 'bound', size: 1, glow: 'cyan', legs: 'bark' }, (p) => {
  p.box('oak', 0, 4, 0, 95, 71, 92);
  p.box('straw', 0, 4, 0, 12, 75, 97);
  p.box('straw', 0, 4, 0, 98, 76, 12);
  p.eyes(21, 19, 46, 11, 'angry');
  p.hinge(0, 43, 0, 'lift', () => {
    p.pair((s) => {
      p.hoop('red', s * 17, 8, 0, 17, 6, 0, 0, s * 18);
    });
  });
});

export const homingSeal = sculpture({ gait: 'drift', size: 0.88, glow: 'sun', fall: 'back' }, (p) => {
  p.drum('wine', 0, 0, 0, 31, 36, 15, 61);
  p.drum('red', 0, 4, 8, 27, 27, 10, 61);
  p.eyes(0, 12, 19, 11);
  p.pair((s) => {
    p.hinge(s * 23, 2, -6, p.flap(s), () => {
      p.wing('ivory', s, 56);
    });
  });
});
