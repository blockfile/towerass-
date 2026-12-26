import { sculpture } from './stage.js';

/** The procession goes nowhere. Three thrones keep rising, each smaller than the last. */
export const kingOfKings = sculpture({ gait: 'march', size: 1.72, glow: 'sun', fall: 'back' }, (p) => {
  p.floor(0, 0, 59, 0);
  p.floor(0, 0, -59, 0);
  p.box('navy', 0, 28, 0, 139, 56, 103);
  p.box('gold', 0, 9, 0, 159, 18, 118);
  p.box('wine', 0, 59, 0, 144, 15, 106);
  p.pair((s) => {
    p.box('brass', s * 62, 66, -12, 24, 83, 81);
    p.crown('gold', s * 64, 108, -11, 18);
  });
  p.hinge(0, 60, -6, 'lift', () => {
    p.box('red', 0, 48, -27, 93, 109, 22);
    p.box('gold', 0, 22, 8, 99, 23, 77);
    p.pair((s) => {
      p.box('ivory', s * 39, 43, 9, 16, 39, 78);
      p.crown('brass', s * 38, 65, 31, 13);
    });
    p.hinge(0, 30, 4, 'lift', () => {
      p.drum('plum', 0, 27, 0, 23, 41, 58);
      p.oval('ivory', 0, 53, 0, 41, 19, 37);
      p.oval('ink', 0, 77, 6, 31);
      p.eyes(13, 86, 32, 9, 'angry');
      p.crown('gold', 0, 102, 3, 38);
    });
  });
  p.pair((s) => {
    p.hinge(s * 76, 76, 8, p.claw(s), () => {
      p.oval('milk', s * 9, -7, 26, 23);
      p.rod('gold', s * 9, -23, 25, s * 29, 52, 25, 6);
      p.gem('light', s * 29, 63, 25, 16, 23, 16);
    });
  });
});

export const tributeChest = sculpture({ gait: 'bound', size: 0.99, glow: 'fire', legs: 'oak' }, (p) => {
  p.box('bark', 0, 7, 0, 103, 57, 86);
  p.pair((s) => {
    p.box('gold', s * 33, 7, 0, 12, 63, 89);
  });
  p.hinge(0, 33, -42, 'lid', () => {
    p.oval('rust', 0, 7, 39, 61, 24, 50);
    p.drum('sun', 0, 8, 84, 13, 13, 12, 75);
    p.eyes(22, 20, 77, 9, 'angry');
    p.pair((s) => {
      p.rod('ivory', s * 36, 8, 75, s * 31, -19, 78, 8, 0);
    });
  });
});

export const royalStandard = sculpture({ gait: 'stride', size: 0.89, glow: 'lime', legs: 'gold' }, (p) => {
  p.rod('gold', 0, -7, 0, 0, 99, 0, 8);
  p.gem('ivory', 0, 108, 0, 15, 23, 14);
  p.hinge(0, 79, 0, 'turn', () => {
    p.pose({ draw: [0.55, -0.67], loose: [-0.66] });
    p.box('sun', 0, 0, 0, 102, 8, 8);
    p.box('teal', 0, -41, 0, 84, 78, 5);
    p.gem('mint', 0, -69, 0, 39, 41, 7);
    p.eyes(0, -31, 6, 14);
  });
});
