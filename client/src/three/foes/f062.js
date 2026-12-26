import { sculpture } from './stage.js';

/** An apron full of springs, a bottle full of gears and a key in her bonnet. */
export const nanny = sculpture({ gait: 'bound', size: 1.76, glow: 'mint', legs: 'rust', fall: 'side' }, (p) => {
  p.drum('blue', 0, 22, 0, 32, 66, 90);
  p.drum('ivory', 0, -14, 0, 64, 67, 15);
  p.oval('milk', 0, 20, 44, 38, 43, 17);
  p.hinge(0, 55, -5, 'lift', () => {
    p.hoop('brass', 0, 0, 0, 27, 7, 90);
    p.hoop('gold', 0, 18, 0, 26, 6, 82);
    p.oval('blush', 0, 43, 8, 42, 34, 39);
    p.eyes(18, 57, 40, 9, 'sad');
    p.oval('ivory', 0, 57, -12, 46, 46, 38);
    p.bloom('rose', 37, 60, 16, 18);
  });
  p.hinge(0, 85, -22, p.spin('y', 1.5), () => {
    p.rod('gold', 0, 0, 0, 0, 58, 0, 7);
    p.pair((s) => {
      p.hoop('gold', s * 19, 64, 0, 19, 7);
    });
  });
  p.hinge(47, 40, 0, 'axe', () => {
    p.rod('steel', 0, 0, 0, 28, 0, 32, 13);
    p.drum('ice', 28, 18, 32, 19, 23, 63);
    p.drum('coral', 28, 47, 32, 22, 22, 11);
    p.gem('gold', 28, 61, 32, 12, 23, 12);
  });
  p.hinge(-44, 33, 0, 'jab', () => {
    p.rod('silver', 0, 0, 0, -35, 7, 43, 12);
    p.oval('rust', -37, 9, 44, 26);
    p.hoop('sky', -36, 14, 47, 31, 6);
  });
});

export const woodenDuck = sculpture({ gait: 'trot', size: 0.89, glow: 'sky', legs: 'oak' }, (p) => {
  p.oval('gold', 0, 6, 0, 41, 30, 58);
  p.pair((s) => {
    p.oval('orange', s * 32, 8, -9, 13, 21, 38);
  });
  p.hinge(0, 18, 26, 'nod', () => {
    p.oval('sun', 0, 16, 10, 32);
    p.eyes(13, 26, 38, 8);
    p.oval('orange', 0, 10, 43, 23, 9, 22);
    p.gem('red', 0, 49, 8, 11, 18, 13);
  });
});

export const musicBox = sculpture({ gait: 'march', size: 1.04, glow: 'pink', fall: 'back' }, (p) => {
  p.box('teal', 0, 31, 0, 101, 62, 81);
  p.box('gold', 0, 46, 0, 106, 12, 86);
  p.eyes(17, 26, 42, 9, 'wide');
  p.hinge(0, 61, -37, 'lid', () => {
    p.box('pine', 0, 17, 31, 105, 13, 89, -25);
    p.gem('pink', 0, 26, 39, 26, 21, 23);
  });
  p.pair((s) => {
    p.hoop('gold', s * 58, 35, 0, 15, 6, 0, 90);
  });
});
