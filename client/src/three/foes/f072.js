import { sculpture } from './stage.js';

/** A curtain of index cards opens to reveal the archivist's one enormous eye. */
export const archivist = sculpture({ gait: 'soar', size: 1.66, glow: 'sky', fall: 'front' }, (p) => {
  p.box('pine', 0, -27, -3, 71, 96, 47);
  p.box('gold', 0, -26, 21, 59, 74, 7);
  p.box('ivory', 0, -26, 27, 44, 59, 9);
  p.oval('teal', 0, 48, 0, 46, 57, 44);
  p.hoop('brass', 0, 57, 33, 32, 7, -24);
  p.eyes(0, 57, 38, 22, 'wide');
  p.hinge(0, 42, -11, p.spin('z', 0.43), () => {
    p.circle(9, (u, v, a) => {
      p.box('straw', u * 65, v * 65, 0, 47, 67, 8, 0, 0, -a);
      p.gem('wine', u * 83, v * 83, 6, 13, 10, 5, 0, 0, -a);
    });
  });
  p.pair((s) => {
    p.hinge(s * 29, -1, 2, p.flare(s), () => {
      p.rod('teal', 0, 0, 0, s * 42, -14, 32, 16, 8);
      p.box('ivory', s * 51, 5, 35, 36, 55, 5, -14, 0, s * -28);
      p.gem('red', s * 51, 9, 40, 11, 13, 6);
    });
  });
});

export const blottedPage = sculpture({ gait: 'drift', size: 1.05, glow: 'sun', fall: 'sink' }, (p) => {
  p.oval('navy', 0, 0, 0, 31);
  p.eyes(12, 12, 27, 8);
  p.pair((s) => {
    p.hinge(s * 12, 6, 0, p.flap(s), () => {
      p.box('ivory', s * 27, 4, 0, 59, 6, 74, 0, 0, s * 13);
      p.oval('pitch', s * 29, 13, -6, 19, 6, 18);
    });
  });
});

export const paperweight = sculpture({ gait: 'drift', size: 1.11, glow: 'fire', legs: 'steel' }, (p) => {
  p.drum('navy', 0, -36, 0, 56, 48, 26);
  p.drum('gold', 0, -19, 0, 58, 58, 12);
  p.hinge(0, -19, 0, 'pulse', () => {
    p.gem('cyan', 0, 23, 0, 53, 49, 53);
    p.gem('blue', 0, 28, 0, 31, 34, 31);
    p.pair((s) => {
      p.gem('ice', s * 41, 26, 0, 13, 63, 15, 0, 0, s * -34);
    });
    p.eyes(0, 38, 43, 13, 'angry');
  });
});
