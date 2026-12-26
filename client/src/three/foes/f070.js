import { sculpture } from './stage.js';

/** Maud wears the roof for a skirt and a leaking parasol for her crown. */
export const kingRain = sculpture({ gait: 'drift', size: 1.69, glow: 'sky', fall: 'sink' }, (p) => {
  p.drum('blue', 0, -8, 0, 23, 75, 101);
  p.drum('teal', 0, -52, 0, 74, 81, 17);
  p.circle(9, (u, v, a) => {
    p.gem('sky', u * 60, -26, v * 60, 9, 35, 9, 0, a);
  });
  p.drum('navy', 0, 57, 0, 41, 22, 47);
  p.oval('blush', 0, 99, 0, 32, 34, 30);
  p.eyes(14, 105, 24, 8, 'sad');
  p.pair((s) => {
    p.gem('pink', s * 27, 93, -1, 16, 46, 21);
  });
  p.hinge(0, 111, 0, 'lift', () => {
    p.drum('wine', 0, 16, 0, 17, 74, 39);
    p.circle(9, (u, v) => {
      p.rod('gold', 0, 34, 0, u * 74, -4, v * 74, 4);
      p.gem('cyan', u * 74, -14, v * 74, 6, 14, 6);
    });
    p.crown('gold', 0, 37, 0, 20);
  });
  p.pair((s) => {
    p.hinge(s * 31, 67, 0, p.flare(s), () => {
      p.rod('blue', 0, 0, 0, s * 37, -12, 16, 14, 25);
      p.gem('ice', s * 65, 8, 16, 12, 44, 11);
    });
  });
});

export const leakyPail = sculpture({ gait: 'hop', size: 0.99, glow: 'lime' }, (p) => {
  p.pose({ draw: [-0.64, 0, 0, 0, 0.28], loose: [0.52, 0, 0, 0, 0.18] });
  p.drum('steel', 0, 38, 0, 44, 33, 76);
  p.drum('silver', 0, 71, 0, 49, 49, 11);
  p.drum('sky', 0, 79, 0, 41, 41, 5);
  p.eyes(18, 51, 39, 10);
  p.hinge(0, 67, 0, 'chime', () => {
    p.hoop('gold', 0, 3, 0, 51, 5);
    p.box('bark', 0, 51, 0, 44, 13, 12);
  });
});

export const weatherVane = sculpture({ gait: 'run', size: 1.04, glow: 'fire', legs: 'teal' }, (p) => {
  p.rod('pine', 0, -8, 0, 0, 69, 0, 12);
  p.hinge(0, 26, 0, 'turn', () => {
    p.box('gold', 0, 0, 0, 118, 8, 8);
    p.gem('orange', 54, 0, 0, 32, 18, 10);
    p.pair((s) => {
      p.gem('sun', -52, s * 11, 0, 18, 11, 8, 0, 0, s * -25);
    });
  });
  p.oval('teal', 0, 51, 0, 26);
  p.eyes(11, 57, 21, 7);
  p.gem('red', 0, 79, 0, 14, 22, 8);
});
