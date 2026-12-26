import { sculpture } from './stage.js';

/** The usher counts the queue down on a pocket watch with a long brass hand. */
export const usher = sculpture({ gait: 'soar', size: 1.67, glow: 'mint', fall: 'sink' }, (p) => {
  p.drum('teal', 0, -19, 0, 37, 9, 115);
  p.pair((s) => {
    p.gem('mint', s * 26, -12, 0, 17, 65, 22, 0, 0, s * 10);
  });
  p.oval('navy', 0, 36, 0, 47, 46, 36);
  p.eyes(17, 48, 31, 10, 'sad');
  p.drum('gold', 0, 68, 0, 48, 49, 8);
  p.drum('pine', 0, 83, 0, 39, 34, 23);
  p.gem('red', 0, 79, 37, 13);
  p.hinge(0, 5, 32, p.spin('z', 1.1), () => {
    p.drum('gold', 0, 0, 0, 36, 37, 13, 71);
    p.drum('ivory', 0, 3, 7, 31, 31, 8, 71);
    p.box('teal', 0, 16, 4, 5, 27, 8, -19);
  });
  p.hinge(39, 14, 3, 'jab', () => {
    p.rod('teal', 0, 0, 0, 31, 23, 24, 17);
    p.oval('milk', 33, 25, 28, 21);
    p.rod('gold', 36, 31, 30, 75, 72, 62, 9, 3);
    p.gem('light', 75, 72, 62, 11, 19, 10);
  });
  p.hinge(-36, 16, 4, 'chime', () => {
    p.rod('teal', 0, 0, 0, -19, -23, 14, 18);
    p.oval('milk', -19, -27, 19, 20);
    p.hoop('brass', -23, -43, 18, 14, 5);
  });
});

export const velvetRope = sculpture({ gait: 'hop', size: 0.93, glow: 'cyan' }, (p) => {
  p.pair((s) => {
    p.drum('gold', s * 42, 5, 0, 19, 24, 10);
    p.drum('brass', s * 42, 42, 0, 6, 8, 74);
    p.oval('gold', s * 42, 86, 0, 15);
  });
  p.hinge(0, 74, 0, 'turn', () => {
    p.pair((s) => {
      p.rod('wine', s * 42, 0, 0, 0, -26, 19, 10);
    });
    p.oval('red', 0, -24, 20, 22);
    p.eyes(0, -18, 41, 10);
  });
});

export const queueJumper = sculpture({ gait: 'drift', size: 0.95, glow: 'fire', fall: 'front' }, (p) => {
  p.oval('ice', 0, 18, 0, 37, 36, 36);
  p.eyes(14, 31, 30, 10, 'wide');
  p.hinge(0, 10, 0, 'nod', () => {
    p.gem('cyan', -12, -34, -6, 28, 45, 26, 0, 0, -20);
    p.pair((s) => {
      p.oval('navy', s * 31, 21, 0, 12, 17, 19);
      p.gem('ice', s * 40, 45, -8, 13, 39, 15, 0, 0, s * -32);
    });
  });
});
