import { sculpture } from './stage.js';

/** The antlered hunter is his own trophy, still mounted on the shield. */
export const huntsman = sculpture({ gait: 'stride', size: 1.58, glow: 'lime', legs: 'bark', fall: 'back' }, (p) => {
  p.gem('pine', 0, 35, -19, 65, 85, 36);
  p.gem('gold', 0, 36, 2, 58, 79, 19);
  p.oval('oak', 0, 41, 7, 39, 51, 33);
  p.hinge(0, 67, 23, 'nod', () => {
    p.oval('rust', 0, 24, 5, 35, 39, 37);
    p.oval('straw', 0, 7, 35, 25, 20, 27);
    p.oval('ink', 0, 14, 54, 15, 10, 11);
    p.eyes(16, 32, 34, 9);
    p.pair((s) => {
      p.rod('ivory', s * 21, 42, 0, s * 68, 78, -12, 10, 5);
      p.rod('ivory', s * 65, 76, -12, s * 79, 111, -21, 6, 1);
      p.rod('ivory', s * 45, 60, -8, s * 38, 98, -11, 7, 1);
      p.rod('ivory', s * 65, 75, -12, s * 98, 85, -19, 6, 0);
    });
  });
  p.hinge(0, 46, 47, 'jab', () => {
    p.box('bark', 0, 0, 0, 137, 14, 16);
    p.pair((s) => {
      p.rod('gold', s * 64, 0, 0, s * 90, 5, 32, 8, 4);
      p.rod('straw', s * 90, 5, 32, 0, 0, -23, 2);
    });
    p.rod('steel', 0, 7, -27, 0, 7, 62, 4);
    p.gem('silver', 0, 7, 71, 11, 11, 23);
  });
});

export const rabbitFoot = sculpture({ gait: 'hop', size: 0.91, glow: 'ice' }, (p) => {
  p.oval('blush', 0, 49, 0, 27, 52, 32);
  p.oval('ivory', 0, 21, 18, 39, 22, 44);
  p.eyes(13, 53, 30, 8);
  p.hinge(0, 80, 0, 'chime', () => {
    p.drum('gold', 0, 6, 0, 23, 29, 21);
    p.hoop('gold', 0, 33, 0, 21, 5);
    p.oval('mint', 23, 30, 0, 13);
  });
});

export const hungryPlaque = sculpture({ gait: 'drift', size: 0.99, glow: 'red', fall: 'front' }, (p) => {
  p.pair((s) => {
    p.gem('silver', s * 43, 46, 0, 18, 45, 16, 0, 0, s * -28);
  });
  p.box('brass', 0, 1, 0, 128, 71, 23, -17);
  p.box('oak', 0, 4, 8, 114, 58, 17, -17);
  p.eyes(23, 16, 17, 11, 'angry');
  p.hinge(0, -16, 19, 'jaw', () => {
    p.box('gold', 0, -11, 3, 109, 25, 21);
    p.pair((s) => {
      p.gem('ivory', s * 36, 5, 11, 10, 21, 11);
    });
  });
});
