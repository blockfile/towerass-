import { sculpture } from './stage.js';

/** A living fanfare. The carpet has a tongue and the tassels kick. */
export const chamberlain = sculpture({ gait: 'stride', size: 1.58, glow: 'sky', legs: 'navy', fall: 'back' }, (p) => {
  p.drum('wine', 0, 30, 0, 34, 47, 112);
  p.drum('gold', 0, -21, 0, 48, 49, 8);
  p.oval('red', 0, 58, 0, 48, 37, 35);
  p.pair((s) => {
    p.oval('ivory', s * 40, 67, 0, 18, 21, 23);
    p.rod('gold', s * 34, 63, 0, s * 53, 33, 32, 12, 8);
    p.oval('ivory', s * 53, 33, 32, 15);
  });
  p.hinge(0, 83, 5, 'nod', () => {
    p.oval('ink', 0, 11, 0, 34, 38, 32);
    p.eyes(14, 23, 26, 9, 'angry');
    p.drum('gold', 0, 42, 0, 42, 37, 10);
    p.gem('sky', 0, 70, -13, 19, 41, 18, -24);
    p.drum('brass', 0, 5, 41, 13, 15, 45, 80);
    p.drum('gold', 0, 12, 78, 40, 10, 47, 80);
    p.drum('ink', 0, 17, 101, 32, 31, 4, 80);
  });
  p.hinge(52, 32, 31, 'jab', () => {
    p.rod('gold', 0, 0, -10, 25, 50, 15, 6);
    p.rod('ivory', 25, 50, 15, 49, 69, 27, 7, 2);
    p.gem('light', 24, 52, 17, 12, 20, 12);
  });
});

export const carpetSnake = sculpture({ gait: 'drift', size: 1.07, glow: 'lime', fall: 'sink' }, (p) => {
  p.box('wine', 0, -19, -10, 87, 13, 122, -19);
  p.pair((s) => {
    p.box('gold', s * 35, -12, -10, 7, 3, 122, -19);
  });
  p.hinge(0, 0, 40, 'lid', () => {
    p.drum('red', 0, 8, 0, 26, 26, 98, 0, 0, 90);
    p.eyes(22, 15, 24, 9);
    p.pair((s) => {
      p.drum('straw', s * 50, 8, 0, 17, 17, 6, 0, 0, 90);
    });
  });
  p.rod('coral', 0, -4, 46, 0, -11, 93, 9, 4);
});

export const silverBell = sculpture({ gait: 'hop', size: 0.88, glow: 'cyan', fall: 'side' }, (p) => {
  p.pose({ draw: [0, 0, 0.52, 0, 0.33], loose: [0, 0, -0.38, 0, 0.21] });
  p.drum('steel', 0, 37, 0, 23, 53, 74);
  p.drum('silver', 0, 7, 0, 58, 57, 14);
  p.drum('navy', 0, 26, 0, 43, 47, 10);
  p.oval('silver', 0, 67, 0, 30, 29, 30);
  p.eyes(15, 58, 28, 10);
  p.hinge(0, 89, 0, 'chime', () => {
    p.hoop('gold', 0, 19, 0, 22, 8);
    p.oval('red', 0, 46, 0, 13);
  });
});
