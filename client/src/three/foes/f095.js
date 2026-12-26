import { sculpture } from './stage.js';

/** A champion steps through a mirror, leaving the better half of the armour in the glass. */
export const victorious = sculpture({ gait: 'stride', size: 1.66, glow: 'mint', legs: 'navy', fall: 'front' }, (p) => {
  p.drum('teal', 0, 26, 0, 39, 31, 84);
  p.gem('silver', 0, 28, 33, 27, 38, 15);
  p.oval('steel', 0, 88, 0, 36, 38, 34);
  p.eyes(14, 99, 27, 10, 'slit');
  p.hinge(0, 106, 0, 'chime', () => {
    p.gem('cyan', 0, 24, -15, 19, 37, 21, -38);
  });
  p.hinge(-34, 62, -21, 'turn', () => {
    p.hoop('gold', -6, 13, 0, 61, 9, -14);
    p.drum('sky', -6, 13, 0, 54, 54, 9, 76);
    p.gem('navy', -5, 24, 13, 22, 28, 7);
    p.gem('teal', -5, -12, 18, 34, 32, 9);
    p.gem('ice', -35, 29, 11, 8, 26, 5, -19, 0, -21);
  });
  p.hinge(37, 62, 6, 'axe', () => {
    p.rod('gold', 0, 0, 0, 18, -13, 19, 17);
    p.oval('silver', 7, 1, 0, 23);
    p.box('navy', 26, 1, 23, 53, 11, 12);
    p.gem('ice', 43, 54, 24, 19, 72, 10, 0, 0, -19);
    p.gem('light', 42, 46, 31, 6, 53, 6, 0, 0, -19);
  });
});

export const shardSkater = sculpture({ gait: 'drift', size: 0.92, glow: 'sky', fall: 'side' }, (p) => {
  p.hinge(0, -13, 0, 'turn', () => {
    p.gem('navy', 0, -11, 0, 77, 19, 24);
    p.pair((s) => {
      p.gem('silver', s * 34, -19, 0, 31, 18, 9);
    });
  });
  p.gem('mint', 0, 24, 0, 21, 53, 27, 0, 0, -18);
  p.eyes(0, 28, 24, 10);
});

export const polishingCloth = sculpture({ gait: 'hop', size: 0.96, glow: 'pink', fall: 'sink' }, (p) => {
  p.oval('plum', 0, 17, 0, 36, 18, 38);
  p.hinge(0, 21, 0, 'pulse', () => {
    p.drum('rose', 0, 37, 0, 19, 33, 76);
    p.pair((s) => {
      p.hinge(s * 18, 44, 0, p.flare(s), () => {
        p.box('pink', s * 32, 8, 0, 68, 7, 41, -20, 0, s * 16);
        p.box('coral', s * 65, 0, 0, 14, 31, 42, -12, 0, s * 12);
        p.box('ivory', s * 53, 18, 0, 7, 7, 43, -20, 0, s * 16);
      });
    });
    p.eyes(14, 49, 25, 9, 'sad');
    p.hoop('sky', 0, 79, 0, 19, 6);
  });
});
