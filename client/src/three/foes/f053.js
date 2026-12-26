import { sculpture } from './stage.js';

/** Cerement bounds out of the frame with the gilded corners still round his neck. */
export const goodBoy = sculpture({ gait: 'bound', size: 1.98, glow: 'cyan', legs: 'oak', fall: 'side' }, (p) => {
  p.oval('oak', 0, 8, -15, 47, 47, 71);
  p.oval('straw', 0, 21, 29, 55, 53, 44);
  p.hinge(0, 18, -60, 'tail', () => {
    p.rod('bark', 0, 0, 0, 0, 38, -33, 13, 17);
    p.oval('ivory', 0, 45, -36, 18, 26, 15);
  });
  p.hinge(0, 39, 37, 'nod', () => {
    p.pair((s) => {
      p.box('gold', s * 51, 19, -5, 11, 109, 12);
      p.gem('sun', s * 51, 71, -5, 15, 15, 10);
      p.oval('bark', s * 39, 31, 21, 17, 44, 20, 0, 0, s * 12);
    });
    p.box('gold', 0, 71, -5, 109, 11, 12);
    p.box('gold', 0, -30, -5, 109, 11, 12);
    p.oval('rust', 0, 21, 10, 46, 49, 41);
    p.oval('ivory', 0, 29, 38, 11, 38, 14);
    p.eyes(18, 34, 45, 10, 'wide');
    p.oval('straw', 0, 10, 53, 31, 19, 26);
    p.oval('ink', 0, 19, 71, 15, 12, 12);
    p.hinge(0, 1, 39, 'jaw', () => {
      p.oval('bark', 0, -9, 16, 29, 12, 23);
      p.oval('pink', 5, -12, 31, 13, 9, 27);
    });
  });
});

export const chewedSlipper = sculpture({ gait: 'hop', size: 0.95, glow: 'sun' }, (p) => {
  p.oval('wine', 0, 14, 0, 40, 15, 79);
  p.oval('red', 0, 31, 26, 42, 25, 52);
  p.oval('ivory', 0, 41, -8, 44, 21, 20);
  p.hinge(0, 39, 22, 'jaw', () => {
    p.oval('gold', 0, 6, 31, 40, 23, 27);
    p.eyes(16, 15, 51, 9, 'angry');
    p.pair((s) => {
      p.rod('ivory', s * 23, -2, 48, s * 20, -22, 49, 7, 0);
    });
  });
});

export const prizeRibbon = sculpture({ gait: 'drift', size: 0.95, glow: 'mint', fall: 'back' }, (p) => {
  p.pair((s) => {
    p.rod('blue', s * 12, 8, 0, s * 27, -69, -9, 17, 13);
  });
  p.hinge(0, 17, 0, p.spin('z', 1.3), () => {
    p.circle(9, (u, v, a) => {
      p.oval('sky', u * 33, v * 33, 0, 16, 21, 10, -22, 0, -a);
    });
    p.drum('blue', 0, 0, 9, 36, 36, 14, 62);
    p.drum('gold', 0, 4, 17, 25, 25, 11, 62);
  });
  p.eyes(0, 24, 26, 14);
});
