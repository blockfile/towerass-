import { sculpture } from './stage.js';

/** A hundred floors keep the Ascendant bound. The final seal opens like the petals of a flower. */
export const theAscendant = sculpture({ gait: 'soar', size: 1.51, glow: 'cyan', fall: 'sink' }, (p) => {
  p.gem('plum', 0, 21, 0, 54, 112, 53);
  p.gem('navy', 0, 28, 8, 43, 89, 51);
  p.gem('light', 0, 26, 52, 15, 32, 11);
  p.hoop('gold', 0, 29, 42, 28, 6, -16);
  p.hinge(0, 77, 4, 'lift', () => {
    p.gem('ivory', 0, 22, 0, 36, 52, 29);
    p.eyes(14, 29, 20, 11, 'slit');
    p.gem('gold', 0, 51, 22, 11, 31, 8);
    p.pair((s) => {
      p.gem('lilac', s * 27, 30, -4, 12, 64, 17, 0, 0, s * -13);
      p.gem('cyan', s * 41, 67, -11, 8, 34, 13, 0, 0, s * -21);
    });
  });
  p.hinge(0, 34, -23, p.spin('z', 0.26), () => {
    p.hoop('gold', 0, 0, 0, 97, 5, -14);
    p.circle(10, (u, v, a, i) => {
      p.gem(i % 2 ? 'ivory' : 'rose', u * 98, v * 98, -v * 24, 13, 27, 12, -14, 0, -a);
    });
  });
  p.pair((s) => {
    p.hinge(s * 37, 51, 0, p.flare(s), () => {
      p.gem('teal', s * 31, 0, -14, 47, 26, 26);
      p.rod('gold', 0, 0, 0, s * 81, 37, -19, 11, 3);
      p.gem('ice', s * 74, 37, -19, 24, 40, 14, 0, 0, s * -41);
      p.gem('rose', s * 60, 2, -15, 18, 39, 16, 0, 0, s * -66);
    });
  });
  p.pair((s) => {
    p.hinge(s * 28, 42, 8, p.claw(s), () => {
      p.rod('silver', 0, 0, 0, s * 37, -24, 25, 19, 11);
      p.oval('gold', s * 42, -23, 28, 16);
      p.gem('ice', s * 54, -8, 47, 17, 44, 15, 0, 0, s * -29);
      for (let i = 0; i < 3; i++) {
        p.rod('gold', s * (38 + i * 9), -16, 48, s * (46 + i * 11), 17 + i * 6, 58, 6, 2);
      }
    });
  });
  p.hinge(0, -31, 0, p.spin('y', -0.84), () => {
    p.circle(6, (u, v, a) => {
      p.gem('lilac', u * 45, -12, v * 45, 13, 51, 14, 0, a, 17);
      p.gem('light', u * 56, 12, v * 56, 6, 17, 8);
    });
  });
});

export const lastSeal = sculpture({ gait: 'drift', size: 1.04, glow: 'pink', fall: 'side' }, (p) => {
  p.hinge(0, 0, 0, p.spin('z', 0.65), () => {
    p.hoop('gold', 0, 0, 0, 44, 7);
    p.circle(6, (u, v, a) => {
      p.gem('red', u * 43, v * 43, 0, 13, 28, 11, 0, 0, -a);
    });
  });
  p.gem('ivory', 0, 0, 0, 26, 39, 29);
  p.eyes(0, 7, 24, 12, 'angry');
});

export const firstStone = sculpture({ gait: 'trot', size: 1.06, glow: 'sky', legs: 'steel' }, (p) => {
  p.oval('silver', 0, 8, 0, 52, 39, 63);
  p.pair((s) => {
    p.gem('gold', s * 39, 24, 0, 18, 42, 23, 0, 0, s * -24);
  });
  p.hinge(0, 21, 34, 'jab', () => {
    p.gem('navy', 0, 0, 12, 43, 34, 40);
    p.gem('cyan', 0, 14, 33, 28, 19, 19);
    p.eyes(0, 19, 45, 11);
  });
});
