import { sculpture } from './stage.js';

/** The mapmaker's compass walks. His own tiny portrait rides on the roll. */
export const cartographer = sculpture({ gait: 'stride', size: 1.61, glow: 'lime', legs: 'brass', fall: 'front' }, (p) => {
  p.rod('gold', -21, -16, 0, 0, 51, 0, 11);
  p.rod('red', 21, -16, 0, 0, 51, 0, 11);
  p.hinge(0, 40, 0, 'turn', () => {
    p.box('straw', 0, 27, 0, 121, 78, 11, -17);
    p.pair((s) => {
      p.drum('ivory', s * 61, 29, 0, 13, 13, 101, -17);
    });
    p.gem('teal', -43, 39, 4, 16, 26, 9);
    p.gem('pine', 34, 7, 18, 23, 19, 11);
    p.gem('red', 29, 23, 13, 10);
  });
  p.hinge(0, 55, 6, 'nod', () => {
    p.oval('blush', 0, 26, 0, 28);
    p.eyes(11, 35, 26, 8);
    p.gem('ivory', 0, 10, 23, 23, 37, 12);
    p.drum('teal', 0, 57, 0, 36, 38, 15);
    p.gem('red', -22, 78, 0, 13, 34, 12, 0, 0, 28);
  });
  p.hinge(55, 46, 8, 'jab', () => {
    p.rod('gold', 0, 0, 0, 17, -17, 23, 9);
    p.rod('navy', 10, -36, 25, 36, 42, 25, 5);
    p.gem('silver', 39, 49, 25, 16, 41, 14, 0, 0, -23);
  });
});

export const foldingCoast = sculpture({ gait: 'drift', size: 1.03, glow: 'sky', fall: 'sink' }, (p) => {
  p.box('mint', 0, 0, 0, 36, 77, 7, -16);
  p.gem('red', 0, 7, 9, 14, 19, 7);
  p.eyes(0, 8, 15, 9);
  p.pair((s) => {
    p.hinge(s * 14, 0, 0, p.flap(s), () => {
      p.box('ivory', s * 22, 1, -12, 49, 73, 6, -16, s * 28);
      p.gem('teal', s * 21, 16, -7, 19, 19, 9);
    });
  });
});

export const northNeedle = sculpture({ gait: 'hop', size: 0.95, glow: 'red' }, (p) => {
  p.drum('brass', 0, 18, 0, 52, 43, 36);
  p.drum('ivory', 0, 37, 0, 47, 47, 7);
  p.eyes(19, 22, 44, 9);
  p.hinge(0, 43, 0, p.spin('y', 1.7), () => {
    p.gem('red', 0, 11, 37, 14, 13, 42);
    p.gem('navy', 0, 12, -29, 13, 13, 37);
    p.gem('gold', 0, 18, 0, 17);
  });
});
