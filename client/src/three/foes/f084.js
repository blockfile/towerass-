import { sculpture } from './stage.js';

/** Three delayed echoes bite the air where the wolf was. */
export const packOfOne = sculpture({ gait: 'bound', size: 1.89, glow: 'lime', legs: 'pine', fall: 'side' }, (p) => {
  p.oval('navy', 0, 12, 0, 41, 42, 78);
  p.gem('silver', 0, 37, -24, 22, 35, 54, -34);
  p.hinge(0, 27, 43, 'jab', () => {
    p.oval('teal', 0, 13, 8, 41, 42, 39);
    p.gem('ice', 0, -1, 42, 34, 25, 43);
    p.eyes(16, 27, 40, 11, 'angry');
    p.oval('ink', 0, 5, 70, 11);
    p.floor(0, 0, 66, 16);
    p.pair((s) => {
      p.gem('mint', s * 26, 49, -4, 14, 31, 13, 0, 0, s * -18);
      p.gem('ivory', s * 16, -6, 53, 7, 13, 8);
    });
  });
  p.pair((s) => {
    p.hinge(s * 27, 19, -11, p.flare(s), () => {
      p.rod('pine', 0, 0, 0, s * 44, 24, 0, 17, 12);
      p.gem('sky', s * 46, 37, 8, 33, 39, 41);
      p.gem('mint', s * 46, 28, 34, 23, 13, 28);
      p.gem('light', s * 51, 44, 31, 9, 5, 8);
      p.gem('cyan', s * 62, 69, 5, 11, 23, 13);
    });
  });
  p.hinge(0, 27, -69, 'tail', () => {
    p.gem('silver', 0, 23, -21, 19, 47, 22, -39);
    p.gem('cyan', 0, 57, -39, 17, 24, 22);
  });
});

export const repeatingArrow = sculpture({ gait: 'drift', size: 0.98, glow: 'sky', fall: 'back' }, (p) => {
  p.hinge(0, 0, 0, 'jab', () => {
    p.rod('gold', 0, 28, -69, 0, -21, 57, 6);
    p.gem('steel', 0, -23, 64, 25, 15, 39, 21);
    p.pair((s) => {
      p.gem('red', s * 13, 17, -48, 13, 19, 31, 20, s * -17);
    });
    p.oval('gold', 0, 0, 0, 17);
    p.eyes(0, 7, 14, 9);
  });
});

export const howlHollow = sculpture({ gait: 'march', size: 1.04, glow: 'fire', fall: 'front' }, (p) => {
  p.drum('wine', 0, 42, 0, 21, 46, 84);
  p.hinge(0, 76, 0, 'nod', () => {
    p.drum('brass', 0, 12, 12, 42, 16, 52, 51);
    p.drum('pitch', 0, 29, 33, 34, 34, 4, 51);
    p.hoop('gold', 0, 29, 33, 41, 6, -39);
    p.eyes(0, 29, 39, 13);
  });
});
