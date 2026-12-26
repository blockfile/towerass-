import { sculpture } from './stage.js';

/** The physician has turned into his own hourglass. His prescription is another night. */
export const insomniac = sculpture({ gait: 'stride', size: 1.62, glow: 'lime', legs: 'pine', fall: 'side' }, (p) => {
  p.drum('teal', 0, 9, 0, 13, 46, 74);
  p.drum('sky', 0, 68, 0, 45, 12, 57);
  p.drum('gold', 0, 33, 0, 22, 21, 12);
  p.pair((s) => {
    p.rod('brass', s * 39, -19, 0, s * 39, 96, 0, 6);
    p.oval('mint', s * 42, 82, 0, 20);
  });
  p.hinge(0, 85, 0, 'nod', () => {
    p.oval('navy', 0, 22, 0, 40, 33, 37);
    p.pair((s) => {
      p.hoop('gold', s * 18, 26, 32, 17, 4);
    });
    p.eyes(18, 27, 33, 10, 'wide');
    p.rod('ivory', 0, 16, 33, 0, 1, 87, 14, 2);
    p.drum('ivory', 0, 52, 0, 48, 47, 8);
    p.gem('teal', 0, 67, -7, 36, 26, 27);
  });
  p.hinge(-40, 78, 0, 'jab', () => {
    p.rod('silver', 0, 0, 0, -23, -28, 18, 14);
    p.drum('silver', -24, -10, 46, 16, 16, 61, 68);
    p.rod('cyan', -24, -1, 74, -24, 18, 124, 4, 0);
    p.drum('lime', -24, -12, 51, 17, 17, 26, 68);
  });
  p.hinge(40, 78, 0, 'chime', () => {
    p.rod('pine', 0, 0, 0, 21, -29, 32, 13);
    p.drum('ivory', 21, -29, 32, 20, 20, 38);
    p.drum('gold', 21, -7, 32, 23, 23, 11);
  });
});

export const hotWaterBottle = sculpture({ gait: 'hop', size: 0.91, glow: 'fire', fall: 'sink' }, (p) => {
  p.oval('red', 0, 55, 0, 52, 56, 29);
  p.drum('wine', 0, 106, 0, 14, 19, 32);
  p.drum('gold', 0, 125, 0, 21, 21, 11);
  p.eyes(20, 72, 26, 10, 'sad');
  p.hinge(0, 43, 14, 'jab', () => {
    p.box('ivory', 0, 0, 11, 57, 21, 7);
    p.rod('wine', -16, 0, 14, 16, 0, 14, 4);
  });
});

export const bedBug = sculpture({ gait: 'crawl', size: 0.96, glow: 'pink', legs: 'plum' }, (p) => {
  p.oval('plum', 0, 6, -18, 41, 31, 50);
  p.oval('rose', 0, 19, -18, 36, 24, 36);
  p.pair((s) => {
    p.gem('blush', s * 18, 40, -20, 8, 7, 21);
  });
  p.hinge(0, 8, 31, 'nod', () => {
    p.pose({ draw: [-0.42, 0, 0, 0, 0.15, 0, 0.4], loose: [0, 0, 0, 0, 0, 0.32] });
    p.oval('wine', 0, 0, 5, 31, 26, 29);
    p.eyes(13, 10, 29, 8);
    p.pair((s) => {
      p.rod('plum', s * 13, 21, 4, s * 41, 58, 12, 5);
      p.oval('rose', s * 41, 58, 12, 11);
      p.rod('ivory', s * 13, -8, 23, s * 27, 7, 52, 7, 0);
    });
  });
});
