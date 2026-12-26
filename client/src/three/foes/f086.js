import { sculpture } from './stage.js';

/** The corner lives inside a pentagon. The other four have teeth. */
export const fifthCorner = sculpture({ gait: 'drift', size: 1.99, glow: 'rose', fall: 'side' }, (p) => {
  p.hinge(0, 7, 0, p.spin('y', -0.66), () => {
    p.circle(5, (u, v, a) => {
      p.gem('iris', u * 66, 0, v * 66, 32, 53, 32, 0, a, 11);
      p.gem('lilac', u * 66, 6, v * 66, 18, 56, 18, 0, a, 11);
      p.rod('ice', u * 66, -10, v * 66, Math.sin((a + 72) * Math.PI / 180) * 66, -10, Math.cos((a + 72) * Math.PI / 180) * 66, 7);
    });
  });
  p.hinge(0, 29, 0, 'pulse', () => {
    p.gem('plum', 0, 0, 0, 46, 55, 46);
    p.gem('pink', 0, 21, 8, 36, 57, 31);
    p.eyes(0, 25, 37, 17, 'angry');
  });
});

export const crookedAngle = sculpture({ gait: 'run', size: 1.01, glow: 'cyan', legs: 'teal' }, (p) => {
  p.pair((s) => {
    p.rod('teal', s * 20, -9, 0, 0, 24, 0, 12);
    p.hinge(0, 24, 0, p.flare(s), () => {
      p.rod('lime', 0, 0, 0, s * 59, 46, 0, 11, 8);
      p.gem('mint', s * 59, 46, 0, 17);
    });
  });
  p.oval('pine', 0, 24, 0, 24);
  p.eyes(0, 35, 20, 11);
});

export const roundingError = sculpture({ gait: 'soar', size: 0.98, glow: 'fire', fall: 'sink' }, (p) => {
  p.hinge(0, 3, 0, p.spin('y', 1.4), () => {
    p.hoop('gold', 0, 0, 0, 51, 7);
    p.hoop('coral', 0, 0, 0, 49, 7, 0, 90);
    p.pair((s) => {
      p.box('red', 0, s * 49, 0, 23, 21, 21);
    });
  });
  p.box('ivory', 0, 0, 0, 43, 43, 43);
  p.eyes(0, 9, 23, 11, 'slit');
});
