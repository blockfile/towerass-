import { sculpture } from './stage.js';

/** Six facets circle the queen. She drops them all when her reflection breaks. */
export const glassQueen = sculpture({ gait: 'soar', size: 1.49, glow: 'pink', fall: 'sink' }, (p) => {
  p.gem('sky', 0, -21, 0, 44, 76, 36);
  p.drum('teal', 0, 33, 0, 37, 17, 43);
  p.gem('ice', 0, 79, 0, 35, 48, 33);
  p.eyes(13, 82, 23, 9, 'sad');
  p.pair((s) => {
    p.gem('silver', s * 33, 81, -10, 18, 66, 19, 0, 0, s * -8);
    p.gem('lilac', s * 25, 124, -7, 11, 42, 14, 0, 0, s * -26);
  });
  p.gem('pink', 0, 133, -2, 15, 44, 12);
  p.gem('light', 0, 47, 31, 11, 18, 10);
  p.hinge(0, 1, 0, p.spin('y', 0.75), () => {
    p.circle(6, (u, v, a) => {
      p.gem('cyan', u * 67, 0, v * 67, 16, 63, 13, 0, a, 16);
      p.gem('ice', u * 74, 0, v * 74, 9, 53, 9, 0, a, 16);
    });
  });
  p.pair((s) => {
    p.hinge(s * 31, 39, 4, p.flare(s), () => {
      p.rod('silver', 0, 0, 0, s * 30, -14, 14, 12, 7);
      p.gem('mint', s * 42, -9, 24, 23, 11, 24);
      p.gem('light', s * 48, 15, 27, 7, 19, 8);
    });
  });
});

export const crystalSwan = sculpture({ gait: 'drift', size: 0.92, glow: 'sky', fall: 'front' }, (p) => {
  p.gem('lilac', 0, -21, 0, 42, 31, 64);
  p.pair((s) => {
    p.gem('ice', s * 27, 4, -18, 16, 39, 36, -32);
  });
  p.hinge(0, -13, 39, 'jab', () => {
    p.rod('teal', 0, 0, 0, -13, 43, 0, 13, 8);
    p.oval('sky', -7, 43, 6, 18);
    p.rod('gold', 0, 44, 11, 12, 39, 47, 9, 1);
    p.gem('light', -1, 48, 18, 5);
  });
});

export const chandelier = sculpture({ gait: 'soar', size: 0.98, glow: 'fire', fall: 'side' }, (p) => {
  p.rod('brass', 0, -37, 0, 0, 63, 0, 9);
  p.hoop('gold', 0, 75, 0, 19, 6);
  p.eyes(0, 4, 13, 12, 'angry');
  p.hinge(0, -12, 0, p.spin('y', 1.2), () => {
    p.circle(6, (u, v) => {
      p.rod('gold', 0, 0, 0, u * 62, 11, v * 62, 7);
      p.drum('ivory', u * 62, 18, v * 62, 8, 8, 27);
      p.gem('orange', u * 62, 43, v * 62, 9, 18, 9);
      p.gem('pink', u * 50, -10, v * 50, 8, 24, 8);
    });
  });
});
