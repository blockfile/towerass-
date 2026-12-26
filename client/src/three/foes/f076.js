import { sculpture } from './stage.js';

/** A broken stair spirals round a hole that blinks. The missing step is looking back. */
export const omission = sculpture({ gait: 'soar', size: 1.84, glow: 'pink', fall: 'sink' }, (p) => {
  p.hoop('ice', 0, 3, 0, 43, 8, -22);
  p.hoop('plum', 0, 4, 4, 38, 10, -22);
  p.eyes(0, 9, 7, 20, 'slit');
  p.hinge(0, 7, -11, p.spin('y', -0.71), () => {
    p.circle(9, (u, v, a, i) => {
      p.box(i % 3 ? 'teal' : 'mint', u * 71, i * 19 - 76, v * 71, 47, 12, 43, 0, a);
      p.gem('gold', u * 85, i * 19 - 60, v * 85, 7, 13, 7);
    });
  });
  p.pair((s) => {
    p.hinge(s * 31, 4, 0, p.claw(s), () => {
      p.gem('silver', s * 18, 12, 13, 13, 41, 13, 0, 0, s * -31);
      p.gem('cyan', s * 34, 32, 13, 9, 16, 11);
    });
  });
});

export const stairCrab = sculpture({ gait: 'crawl', size: 1.07, glow: 'fire', legs: 'steel' }, (p) => {
  p.box('navy', 0, -3, 0, 89, 18, 95);
  p.box('steel', 0, 14, -19, 86, 18, 56);
  p.box('silver', 0, 31, -39, 86, 18, 24);
  p.pair((s) => {
    p.rod('blue', s * 33, 32, -39, s * 48, 72, -36, 6);
    p.gem('sky', s * 48, 73, -36, 12, 16, 14);
  });
  p.eyes(18, 3, 47, 9, 'angry');
  p.pair((s) => {
    p.hinge(s * 34, 8, 21, p.claw(s), () => {
      p.gem('red', s * 18, 4, 21, 26, 24, 34);
      p.gem('orange', s * 27, 13, 33, 12, 14, 32);
    });
  });
});

export const lostDigit = sculpture({ gait: 'drift', size: 0.97, glow: 'sky', fall: 'back' }, (p) => {
  p.hinge(0, 2, 0, 'turn', () => {
    p.box('sun', 0, 0, 0, 25, 117, 26);
    p.box('gold', -17, 37, 0, 55, 22, 24, 0, 0, 31);
    p.box('gold', 0, -53, 0, 73, 17, 32);
    p.gem('sky', 0, 56, 0, 17);
  });
  p.eyes(0, 15, 13, 12);
});
