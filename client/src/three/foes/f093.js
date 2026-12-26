import { sculpture } from './stage.js';

/** A tower of singing pipes. Each mouth answers with a different name. */
export const legion = sculpture({ gait: 'drift', size: 1.72, glow: 'sky', fall: 'sink' }, (p) => {
  p.drum('plum', 0, -13, 0, 47, 28, 83);
  p.hoop('gold', 0, -44, 0, 34, 8, 90);
  p.hinge(0, 19, -12, 'lift', () => {
    p.circle(7, (u, v, a, i) => {
      const length = 68 + (1 - v) * 31;
      p.drum(i % 2 ? 'silver' : 'gold', u * 49, length / 2 - 16, v * 47, 15, 12, length);
      p.drum('ink', u * 49, length - 16, v * 47, 11, 11, 4);
      p.oval('light', u * 49, length - 37, v * 47 + 13, 6, 10, 6);
    });
  });
  p.hinge(0, 39, 37, 'pulse', () => {
    p.oval('ivory', 0, 0, 0, 38, 44, 25);
    p.eyes(16, 16, 21, 9, 'sad');
    p.oval('pitch', 0, -12, 24, 13, 19, 8);
  });
  p.pair((s) => {
    p.hinge(s * 38, 6, 3, p.flare(s), () => {
      p.rod('wine', 0, 0, 0, s * 35, -9, 0, 19, 11);
      p.oval('ivory', s * 44, -2, 0, 21, 29, 19);
      p.oval('navy', s * 44, -8, 17, 8, 11, 7);
    });
  });
});

export const pitchPipe = sculpture({ gait: 'run', size: 0.99, glow: 'mint', legs: 'teal' }, (p) => {
  p.drum('brass', 0, 36, 0, 23, 21, 99);
  p.drum('teal', 0, 72, 0, 33, 25, 33);
  p.drum('pitch', 0, 89, 0, 28, 28, 5);
  p.eyes(0, 55, 25, 10);
  p.hinge(0, 7, 8, 'jab', () => {
    p.drum('gold', 0, 2, 27, 16, 12, 59, 82);
    p.drum('ink', 0, 6, 56, 11, 11, 6, 82);
  });
});

export const chorusLine = sculpture({ gait: 'drift', size: 0.96, glow: 'pink', fall: 'back' }, (p) => {
  p.box('gold', 0, 13, 0, 122, 7, 6);
  p.hinge(0, 13, 0, 'lift', () => {
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 44;
      p.rod('navy', x, 0, 0, x - 9, -40, 0, 4);
      p.oval(i === 1 ? 'rose' : 'lilac', x - 11, -42, 0, 23, 16, 18);
      p.oval('ink', x - 11, -46, 16, 6, 9, 5);
    }
  });
});
