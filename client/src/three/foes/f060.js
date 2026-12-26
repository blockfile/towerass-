import { sculpture } from './stage.js';

/** Oswin still clutches the two blazing arms of his old throne. */
export const kingAsh = sculpture({ gait: 'stride', size: 1.68, glow: 'fire', legs: 'wine', fall: 'back' }, (p) => {
  p.drum('ink', 0, 22, 0, 49, 59, 91);
  p.drum('rust', 0, 1, 0, 57, 58, 15);
  p.oval('red', 0, 61, 0, 60, 44, 40);
  p.pair((s) => {
    p.box('bark', s * 40, 81, -33, 19, 130, 18, 0, 0, s * -7);
    p.gem('fire', s * 50, 149, -33, 16, 29, 13);
    p.gem('sun', s * 50, 142, -26, 9, 19, 10);
  });
  p.oval('pitch', 0, 88, 10, 38, 43, 30);
  p.gem('silver', 0, 60, 41, 32, 45, 20, -23);
  p.eyes(13, 100, 37, 10, 'angry');
  p.crown('gold', 0, 121, 6, 41);
  p.pair((s) => {
    p.hinge(s * 46, 61, 8, p.claw(s), () => {
      p.oval('rust', s * 16, 0, 13, 25);
      p.box('bark', s * 26, -13, 40, 31, 30, 91, -16);
      p.gem('light', s * 26, 11, 84, 13, 33, 16, 19);
      p.box('gold', s * 26, -6, 68, 35, 33, 10, -16);
    });
  });
});

export const oathCandle = sculpture({ gait: 'drift', size: 1.01, glow: 'fire', fall: 'sink' }, (p) => {
  p.drum('red', 0, -9, 0, 17, 31, 91);
  p.hoop('gold', 0, -49, 0, 31, 9, 90);
  p.drum('gold', 0, 34, 0, 23, 21, 11);
  p.eyes(10, 13, 23, 7);
  p.hinge(0, 39, 0, 'pulse', () => {
    p.gem('orange', 0, 27, 0, 21, 44, 21, 0, 0, 11);
    p.gem('light', 0, 21, 12, 11, 25, 13);
    p.pair((s) => {
      p.rod('ivory', s * 6, 12, 0, s * 35, 29, -3, 7, 1);
    });
  });
});

export const coalHog = sculpture({ gait: 'bound', size: 1.07, glow: 'cyan', legs: 'navy' }, (p) => {
  p.oval('ink', 0, 8, 0, 39, 43, 68);
  p.pair((s) => {
    p.gem('sky', s * 14, 41, -8, 15, 35, 37, -32);
  });
  p.hinge(0, 15, 38, 'nod', () => {
    p.oval('steel', 0, 0, 12, 39, 34, 35);
    p.drum('navy', 0, -4, 46, 23, 21, 21, 74);
    p.eyes(15, 13, 40, 8, 'angry');
    p.pair((s) => {
      p.rod('ivory', s * 21, -12, 40, s * 37, 13, 57, 9, 1);
    });
  });
});
