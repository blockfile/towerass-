import { sculpture } from './stage.js';

/** A cavalry portrait gallops off its canvas trailing a brush full of red. */
export const brushmarshal = sculpture({ gait: 'trot', size: 1.55, glow: 'fire', legs: 'navy', fall: 'back' }, (p) => {
  p.oval('coral', 0, 12, -4, 42, 38, 73);
  p.oval('red', 0, 35, 39, 31, 48, 29, -21);
  p.oval('gold', 0, 70, 53, 26, 23, 41);
  p.eyes(11, 78, 82, 7, 'angry');
  p.hinge(0, 20, -59, 'tail', () => {
    p.rod('navy', 0, 0, 0, 0, -4, -37, 9, 25);
    p.gem('blue', 0, 5, -60, 24, 34, 42, -21);
  });
  p.hinge(0, 44, -14, 'turn', () => {
    p.drum('blue', 0, 29, 0, 36, 24, 62);
    p.oval('ivory', 0, 78, 0, 31);
    p.eyes(12, 87, 27, 7);
    p.drum('navy', 0, 101, 0, 41, 34, 20);
    p.gem('red', 0, 123, -8, 20, 29, 17, -39);
    p.hinge(31, 47, 4, 'axe', () => {
      p.rod('gold', 0, 0, 0, 27, -4, 17, 12);
      p.rod('oak', 11, -33, 26, 55, 54, 26, 7);
      p.drum('steel', 55, 56, 26, 21, 12, 23, 0, 0, -27);
      p.gem('wine', 68, 82, 26, 22, 37, 19, 0, 0, -27);
    });
  });
});

export const paintPot = sculpture({ gait: 'hop', size: 0.94, glow: 'lime' }, (p) => {
  p.drum('steel', 0, 41, 0, 46, 41, 82);
  p.drum('gold', 0, 80, 0, 49, 49, 10);
  p.drum('teal', 0, 85, 0, 43, 43, 6);
  p.eyes(19, 55, 42, 11);
  p.hinge(0, 83, 0, 'pulse', () => {
    p.oval('mint', 14, 10, 17, 23, 17, 27);
    p.oval('pine', -24, 14, -9, 14);
    p.gem('light', 8, 35, 17, 9, 19, 9);
    p.rod('oak', 0, 4, 0, -48, 57, 0, 6);
    p.gem('teal', -56, 69, 0, 17, 31, 14, 0, 0, 32);
  });
});

export const toyCannon = sculpture({ gait: 'crawl', size: 0.94, glow: 'fire', legs: 'bark' }, (p) => {
  p.pair((s) => {
    p.drum('rust', s * 44, 2, 0, 37, 37, 15, 0, 0, 90);
    p.hoop('brass', s * 52, 2, 0, 30, 6, 0, 90);
  });
  p.hinge(0, 19, 0, 'jab', () => {
    p.drum('navy', 0, 6, 12, 26, 33, 106, 72);
    p.drum('gold', 0, 22, 65, 30, 30, 15, 72);
    p.drum('pitch', 0, 25, 73, 22, 22, 5, 72);
    p.eyes(15, 43, 14, 9, 'angry');
  });
});
