import { sculpture } from './stage.js';

/** A weary traveller, seated on his own luggage. The cane unfolds into a blade. */
export const penultimate = sculpture({ gait: 'march', size: 1.78, glow: 'sky', fall: 'side' }, (p) => {
  p.box('bark', 0, 32, -8, 119, 64, 86);
  p.box('straw', 0, 43, -8, 121, 9, 88);
  p.floor(0, 0, -51, 0);
  p.pair((s) => {
    p.box('brass', s * 37, 34, -8, 14, 67, 89);
    p.rod('teal', s * 22, 67, 3, s * 30, 57, 47, 17);
    p.rod('navy', s * 30, 57, 47, s * 30, 11, 51, 13);
    p.oval('rust', s * 30, 12, 62, 17, 13, 24);
  });
  p.floor(0, 0, 81, 0);
  p.hinge(0, 55, 0, 'nod', () => {
    p.oval('teal', 0, 37, -9, 43, 47, 37);
    p.hoop('ivory', 0, 67, -3, 36, 12, 73);
    p.oval('oak', 0, 84, 5, 32);
    p.eyes(12, 91, 32, 9, 'sad');
    p.drum('straw', 0, 105, 3, 23, 57, 25, -8);
    p.gem('sky', -33, 128, -2, 11, 29, 13, 0, 0, 39);
    p.rod('blue', -31, 48, 0, -48, 27, 31, 14);
    p.oval('blush', -47, 25, 33, 16);
  });
  p.hinge(44, 91, 0, 'axe', () => {
    p.rod('navy', 0, 0, 0, 22, -13, 34, 15);
    p.rod('gold', 22, -53, 34, 22, 29, 34, 7);
    p.gem('silver', 22, 52, 34, 9, 49, 9);
    p.oval('straw', 22, -6, 34, 15);
  });
});

export const bentCane = sculpture({ gait: 'drift', size: 0.97, glow: 'fire', fall: 'side' }, (p) => {
  p.rod('bark', -12, -65, 0, -12, 34, 0, 9);
  p.drum('gold', -12, -63, 0, 12, 17, 15);
  p.drum('ivory', -12, 11, 0, 14, 12, 27);
  p.hoop('gold', -12, 21, 0, 14, 4, 90);
  p.hinge(-12, 27, 0, 'jab', () => {
    p.hoop('brass', 18, 12, 0, 23, 8);
    p.oval('red', 40, 1, 0, 14);
    p.oval('light', 46, 6, 9, 7);
  });
});

export const spareStep = sculpture({ gait: 'hop', size: 1.02, glow: 'lime' }, (p) => {
  p.box('steel', 0, 13, 0, 126, 26, 87);
  p.box('silver', 0, 41, -23, 126, 29, 43);
  p.eyes(22, 42, 0, 10, 'angry');
  p.hinge(0, 54, -17, 'lift', () => {
    p.box('gold', 0, 9, 0, 69, 18, 41);
    p.gem('lime', 0, 31, 0, 19, 29, 19);
  });
});
