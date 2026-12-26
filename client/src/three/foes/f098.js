import { sculpture } from './stage.js';

/** The bird that escaped the cage of roots on the tenth floor has learned to sing. */
export const firstVoice = sculpture({ gait: 'soar', size: 1.62, glow: 'mint', fall: 'front' }, (p) => {
  p.oval('teal', 0, 3, 0, 46, 59, 48);
  p.oval('ivory', 0, 6, 23, 37, 46, 33);
  p.pair((s) => {
    p.gem('mint', s * 21, -38, -31, 19, 68, 19, 34, 0, s * -17);
  });
  p.hinge(0, 47, 9, 'nod', () => {
    p.oval('ice', 0, 21, 2, 41, 46, 41);
    p.gem('mint', 0, 69, -15, 14, 45, 17, -38);
    p.eyes(16, 37, 36, 10, 'wide');
    p.rod('gold', 0, 17, 32, 0, 6, 76, 17, 1);
    p.hinge(0, 10, 31, 'jaw', () => {
      p.rod('orange', 0, 0, 0, 0, -13, 39, 14, 1);
    });
  });
  p.pair((s) => {
    p.hinge(s * 29, 16, -4, p.flap(s), () => {
      p.wing('ice', s, 99, 7);
      p.wing('mint', s, 73, 6);
      p.wing('teal', s, 46, 5);
      p.rod('gold', 0, 8, 0, s * 31, 62, -23, 8, 4);
      p.rod('gold', s * 31, 62, -23, s * 75, 88, -41, 6, 0);
      p.rod('gold', s * 30, 61, -23, s * 29, 95, -27, 5, 1);
      p.bloom('pink', s * 50, 75, -24, 16);
    });
  });
  p.hinge(0, 39, -31, p.spin('z', 0.39), () => {
    p.hoop('gold', 0, 0, 0, 81, 4, -19);
    p.circle(8, (u, v, a) => {
      p.gem('light', u * 81, v * 81, 0, 7, 11, 8, 0, 0, -a);
    });
  });
});

export const echoSeed = sculpture({ gait: 'bound', size: 1.01, glow: 'sun', legs: 'fern' }, (p) => {
  p.gem('pine', 0, 0, 0, 43, 33, 63);
  p.eyes(13, 9, 39, 8);
  p.hinge(0, 17, -24, 'turn', () => {
    p.rod('oak', 0, 0, 0, 0, 37, 0, 6);
    p.pair((s) => {
      p.gem('lime', s * 29, 43, 0, 38, 13, 18, 0, 0, s * 24);
    });
  });
});

export const hollowReed = sculpture({ gait: 'march', size: 1.03, glow: 'sky', fall: 'side' }, (p) => {
  p.drum('teal', 0, 17, 0, 35, 49, 34);
  p.drum('mint', 0, 73, 0, 17, 22, 105);
  p.drum('pine', 0, 126, 0, 14, 14, 4);
  p.eyes(0, 88, 17, 11);
  p.hinge(0, 41, 0, 'turn', () => {
    p.pair((s) => {
      p.rod('pine', 0, 0, 0, s * 37, 31, 0, 10);
      p.rod('fern', s * 37, 31, 0, s * 37, 62, 0, 11);
      p.drum('gold', s * 37, 63, 0, 15, 14, 9);
    });
  });
});
