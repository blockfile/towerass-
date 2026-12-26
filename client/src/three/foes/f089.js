import { sculpture } from './stage.js';

/** The moon rolls over. On the other side every crater is awake. */
export const farSide = sculpture({ gait: 'drift', size: 2.03, glow: 'pink', fall: 'sink' }, (p) => {
  p.hinge(0, 18, 0, 'turn', () => {
    p.oval('ivory', 0, 0, 0, 78);
    p.oval('iris', -18, -2, 14, 68, 72, 73);
    p.pair((s) => {
      p.hoop('lilac', s * 33, 22, 64, 21, 8, -22, s * 23);
      p.gem('light', s * 33, 24, 68, 12, 10, 12);
    });
    p.oval('ink', 0, -8, 76, 23, 14, 11);
    p.hoop('straw', 23, 60, -17, 26, 7, 69);
    p.oval('stone', 21, 65, -16, 20, 7, 20);
  });
  p.hinge(0, 14, 0, p.spin('y', 1.12), () => {
    p.hoop('sky', 0, 0, 0, 97, 5, 49);
    p.oval('silver', 97, 0, 0, 17);
    p.gem('cyan', -97, 0, 0, 16, 33, 16);
  });
});

export const smallTide = sculpture({ gait: 'crawl', size: 1.02, glow: 'cyan', legs: 'navy' }, (p) => {
  p.oval('teal', 0, 2, 0, 51, 29, 54);
  p.eyes(19, 13, 46, 9);
  p.hinge(0, 20, 0, 'nod', () => {
    p.hoop('sky', 0, 29, 0, 33, 14, -17);
    p.gem('mint', 24, 44, 12, 31, 19, 24);
    p.gem('ice', 32, 36, 31, 13, 16, 19);
  });
});

export const crescentBite = sculpture({ gait: 'drift', size: 0.99, glow: 'sun', fall: 'side' }, (p) => {
  p.oval('orange', -27, 0, 0, 21, 34, 24);
  p.oval('light', -17, 6, 19, 9);
  p.pair((s) => {
    p.hinge(-26, 0, 0, p.flare(s), () => {
      p.rod('gold', 0, 0, 0, 17, s * 36, 0, 19, 14);
      p.rod('sun', 17, s * 36, 0, 64, s * 46, 12, 14, 1);
    });
  });
});
