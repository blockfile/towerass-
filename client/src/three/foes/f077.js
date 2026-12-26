import { sculpture } from './stage.js';

/** The pendulum swings upstairs. The little house has eyes on the wrong side of the shutters. */
export const wrongDetail = sculpture({ gait: 'drift', size: 1.7, glow: 'lime', fall: 'side' }, (p) => {
  p.box('wine', 0, 34, 0, 93, 108, 53);
  p.pair((s) => {
    p.box('ivory', s * 32, 105, 0, 88, 16, 73, 0, 0, s * -34);
    p.box('gold', s * 40, 32, 28, 9, 103, 8);
  });
  p.hoop('gold', 0, 18, 31, 31, 7, -12);
  p.drum('plum', 0, 20, 29, 30, 30, 11, 77);
  p.eyes(0, 26, 38, 15, 'wide');
  p.hinge(0, -15, 0, 'chime', () => {
    p.rod('brass', 0, 0, 0, 0, -47, 0, 5);
    p.drum('gold', 0, -48, 0, 22, 23, 12, 71);
    p.gem('light', 0, -45, 9, 11);
  });
  p.pair((s) => {
    p.hinge(s * 27, 69, 25, p.flare(s), () => {
      p.box('teal', s * 26, 0, 0, 53, 35, 9);
      p.oval('mint', s * 41, 7, 7, 9);
    });
  });
  p.hinge(0, 68, 29, 'jab', () => {
    p.oval('silver', 0, 0, 16, 19);
    p.gem('orange', 0, 0, 35, 9, 10, 21);
    p.pair((s) => {
      p.oval('navy', s * 8, 8, 30, 5);
    });
  });
});

export const otherSock = sculpture({ gait: 'drift', size: 0.92, glow: 'fire', fall: 'sink' }, (p) => {
  p.drum('mint', 0, 11, -9, 26, 21, 87);
  p.drum('ice', 0, 57, -9, 33, 33, 23);
  p.eyes(11, 36, 14, 8);
  p.hinge(0, -26, -8, 'jab', () => {
    p.oval('teal', 0, 0, 31, 28, 25, 54);
    p.oval('mint', 0, 0, 68, 28, 23, 23);
  });
});

export const underBed = sculpture({ gait: 'trot', size: 1.04, glow: 'sun', legs: 'bark' }, (p) => {
  p.box('oak', 0, 0, 0, 94, 23, 136);
  p.box('ivory', 0, 22, 0, 89, 28, 134);
  p.oval('sky', 0, 41, -41, 42, 17, 29);
  p.hinge(0, 37, -9, 'lid', () => {
    p.box('blue', 0, 4, 29, 96, 13, 98);
    p.gem('sun', 0, 12, 31, 18, 7, 26);
    p.eyes(24, 3, 78, 11);
    p.pair((s) => {
      p.gem('ivory', s * 32, -14, 76, 8, 21, 8);
    });
  });
});
