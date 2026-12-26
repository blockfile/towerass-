import { sculpture } from './stage.js';

/** A clock has eaten its own face. The minute hand scrapes the last crumbs out of its teeth. */
export const devourHour = sculpture({ gait: 'trot', size: 1.91, glow: 'fire', legs: 'brass', fall: 'side' }, (p) => {
  p.pose({ draw: [-0.41, 0.33, 0, 0, 0.23], loose: [0, -0.33, 0, 0, 0, 0.34] });
  p.oval('ink', 0, 29, -12, 72, 56, 78);
  p.drum('brass', 0, 36, 37, 73, 73, 56, 67);
  p.drum('pitch', 0, 46, 64, 62, 62, 9, 67);
  p.hinge(0, 46, 68, p.spin('z', 0.65), () => {
    p.hoop('gold', 0, 0, 0, 62, 9, -21);
    p.circle(12, (u, v, a) => {
      p.gem('ivory', u * 49, v * 46, 4 - v * 18, 10, 23, 9, -21, 0, -a);
    });
    p.rod('orange', 0, 0, 9, 31, 41, -5, 4, 8);
  });
  p.hinge(0, 33, 78, 'pulse', () => {
    p.oval('red', 0, 0, 0, 19);
    p.gem('light', 0, 0, 14, 11);
  });
  p.pair((s) => {
    p.hoop('brass', s * 43, 93, 0, 22, 7);
    p.oval('gold', s * 41, 92, 0, 33, 21, 26);
    p.gem('light', s * 41, 98, 23, 13, 8, 9);
  });
});

export const secondHand = sculpture({ gait: 'run', size: 1.01, glow: 'sky', legs: 'gold' }, (p) => {
  p.hoop('gold', 0, 12, 0, 24, 7);
  p.eyes(0, 13, 0, 12);
  p.hinge(0, 13, 0, 'axe', () => {
    p.rod('red', 0, -32, 0, 21, 59, 0, 7, 5);
    p.gem('red', 26, 73, 0, 14, 26, 8, 0, 0, -16);
  });
});

export const oldMinute = sculpture({ gait: 'drift', size: 1.06, glow: 'pink', fall: 'front' }, (p) => {
  p.pair((s) => {
    p.drum('navy', 0, s * 49, 0, 42, 42, 11);
    p.rod('silver', s * 33, -46, 0, s * 33, 47, 0, 5);
  });
  p.hinge(0, 0, 0, p.spin('z', 0.26), () => {
    p.pair((s) => {
      p.gem('sky', 0, s * 36, 0, 33, 41, 33);
    });
  });
  p.oval('lilac', 0, 3, 0, 22);
  p.eyes(0, 7, 19, 11);
});
