import { sculpture } from './stage.js';

/** The sun is still kicking inside an open-mouthed sky whale. */
export const sunSwallower = sculpture({ gait: 'soar', size: 1.8, glow: 'fire', fall: 'front' }, (p) => {
  p.oval('navy', 0, 6, -15, 69, 57, 96);
  p.oval('steel', 0, -16, 24, 61, 39, 61);
  p.pair((s) => {
    p.hinge(s * 46, 7, 0, p.flap(s), () => {
      p.gem('teal', s * 43, 12, -15, 38, 17, 63, 0, s * -18);
      p.gem('cyan', s * 54, 22, -17, 23, 12, 46, 0, s * -23);
    });
  });
  p.hinge(0, 29, 13, 'lid', () => {
    p.oval('blue', 0, 21, 25, 64, 37, 65);
    p.eyes(26, 45, 64, 12, 'angry');
    p.pair((s) => {
      p.gem('ivory', s * 35, 7, 69, 9, 24, 9);
    });
  });
  p.hinge(0, -13, 13, 'jaw', () => {
    p.oval('silver', 0, -11, 37, 57, 24, 55);
    p.pair((s) => {
      p.gem('ivory', s * 32, 5, 74, 9, 21, 9);
    });
  });
  p.hinge(0, 5, 71, p.spin('z', 0.76), () => {
    p.oval('gold', 0, 0, 0, 30);
    p.oval('light', 0, 0, 7, 25);
    p.circle(7, (u, v, a) => {
      p.gem('orange', u * 32, v * 32, 0, 7, 15, 8, 0, 0, -a);
    });
  });
  p.hinge(0, 16, -62, 'tail', () => {
    p.rod('navy', 0, 0, 0, 0, 57, -35, 32, 14);
    p.pair((s) => {
      p.gem('teal', s * 25, 66, -43, 46, 18, 19, 0, 0, s * 26);
    });
  });
});

export const burntToast = sculpture({ gait: 'run', size: 0.92, glow: 'lime', legs: 'rust' }, (p) => {
  p.box('oak', 0, 19, 0, 77, 72, 27);
  p.oval('rust', 0, 57, 0, 53, 24, 18);
  p.box('ink', 0, 23, 11, 61, 58, 9);
  p.eyes(15, 38, 18, 10, 'sad');
  p.hinge(0, 61, 0, 'pulse', () => {
    p.gem('gold', -18, 20, 0, 16, 23, 11);
    p.gem('orange', 8, 17, 0, 15, 34, 8, 0, 0, -22);
  });
});

export const daylightThief = sculpture({ gait: 'drift', size: 0.96, glow: 'sky', fall: 'sink' }, (p) => {
  p.oval('plum', 0, 3, 0, 28, 36, 26);
  p.eyes(13, 16, 22, 9, 'slit');
  p.oval('sun', 0, -13, 21, 19);
  p.pair((s) => {
    p.hinge(s * 16, -2, 0, p.flap(s), () => {
      p.gem('iris', s * 32, 12, 0, 41, 33, 12, 0, 0, s * 31);
      p.rod('lilac', 0, 0, 0, s * 68, 44, 0, 8, 1);
      p.gem('silver', s * 52, 6, 0, 13, 25, 7);
    });
  });
});
