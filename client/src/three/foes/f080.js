import { sculpture } from './stage.js';

/** A compass with three points describes the impossible triangle. */
export const proof = sculpture({ gait: 'soar', size: 1.82, glow: 'lime', fall: 'sink' }, (p) => {
  p.hinge(0, 9, 0, p.spin('z', -0.37), () => {
    p.pair((s) => {
      p.rod('gold', 0, 83, 0, s * 77, -48, 0, 9);
      p.gem('orange', s * 77, -48, 0, 18);
    });
    p.box('gold', 0, -48, 0, 157, 16, 17);
    p.gem('sun', 0, 83, 0, 18);
  });
  p.hinge(0, 10, 0, p.spin('y', 0.91), () => {
    p.circle(3, (u, v) => {
      p.rod('teal', 0, 45, 0, u * 67, -44, v * 67, 14, 8);
      p.gem('mint', u * 67, -44, v * 67, 16, 35, 16);
    });
  });
  p.gem('pine', 0, 9, 7, 46, 53, 46);
  p.eyes(0, 21, 42, 17, 'slit');
  p.hoop('cyan', 0, 19, 33, 23, 5, -25);
});

export const unpairedBracket = sculpture({ gait: 'drift', size: 1.03, glow: 'sky', fall: 'front' }, (p) => {
  p.box('lilac', -26, 0, 0, 19, 135, 24);
  p.pair((s) => {
    p.hinge(-26, s * 53, 0, p.flare(s), () => {
      p.box('iris', 31, 0, 0, 79, 21, 22);
      p.gem('pink', 67, 0, 0, 15, 22, 16);
    });
  });
  p.gem('gold', -23, 0, 3, 23);
  p.oval('light', -21, 4, 20, 10);
});

export const divisionSign = sculpture({ gait: 'hop', size: 1.01, glow: 'fire' }, (p) => {
  p.oval('coral', 0, 21, 0, 24);
  p.hinge(0, 44, 0, 'lift', () => {
    p.box('red', 0, 16, 0, 112, 23, 31);
    p.oval('coral', 0, 61, 0, 24);
    p.eyes(21, 21, 15, 10, 'angry');
  });
});
