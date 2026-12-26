import { sculpture } from './stage.js';

/** A stork with a taste for poison, complete with bib, fork and cup. */
export const taster = sculpture({ gait: 'stride', size: 1.55, glow: 'lime', legs: 'gold', fall: 'front' }, (p) => {
  p.oval('teal', 0, 25, 0, 41, 55, 44);
  p.oval('ivory', 0, 44, 32, 30, 42, 17);
  p.pair((s) => {
    p.oval('red', s * 17, 72, 31, 20, 12, 11, 0, 0, s * 23);
    p.oval('pine', s * 34, 36, -4, 14, 45, 29, 19);
  });
  p.hinge(0, 56, 6, 'nod', () => {
    p.rod('ivory', 0, 0, 0, 0, 68, 11, 17, 12);
    p.oval('milk', 0, 72, 10, 34, 31, 34);
    p.eyes(14, 83, 37, 10, 'sad');
    p.rod('orange', 0, 70, 33, 0, 56, 98, 15, 1);
    p.drum('gold', 0, 100, 11, 29, 22, 8);
    p.gem('red', 0, 118, 8, 14, 27, 14);
  });
  p.hinge(46, 29, 20, 'axe', () => {
    p.rod('silver', 0, -7, 0, 15, 62, 0, 6);
    p.box('steel', 15, 60, 0, 36, 12, 12);
    p.pair((s) => {
      p.rod('silver', 15, 59, 0, s * 18, 98, 0, 7, 1);
    });
    p.rod('silver', 15, 61, 0, 16, 99, 0, 6, 1);
  });
  p.hinge(-42, 31, 27, 'lift', () => {
    p.rod('gold', 0, -4, 0, 0, 29, 0, 5);
    p.drum('gold', 0, 38, 0, 29, 9, 32);
    p.drum('lime', 0, 54, 0, 25, 24, 4);
    p.gem('light', -7, 65, 3, 8);
  });
});

export const sourGrape = sculpture({ gait: 'drift', size: 1, glow: 'lime', fall: 'sink' }, (p) => {
  p.hinge(0, 30, 0, 'pulse', () => {
    p.circle(5, (u, v) => {
      p.oval('iris', u * 27, -16, v * 27, 24);
    });
    p.oval('plum', 0, -45, 0, 31);
    p.oval('lilac', 0, -10, 16, 26);
    p.eyes(11, 0, 39, 8, 'sad');
  });
  p.rod('bark', 0, 29, 0, 7, 68, -9, 5);
  p.gem('fern', -18, 47, 0, 34, 18, 18, 0, 0, -22);
});

export const sugarTongs = sculpture({ gait: 'run', size: 0.99, glow: 'fire', legs: 'silver' }, (p) => {
  p.pair((s) => {
    p.rod('steel', s * 22, -9, 0, s * 8, 60, -5, 12, 7);
    p.oval('silver', s * 19, -6, 0, 17);
    p.hoop('gold', s * 16, 38, 0, 19, 6);
  });
  p.hinge(0, 53, 0, 'jab', () => {
    p.box('milk', 0, 13, 0, 44, 44, 44);
    p.gem('red', 0, 35, 0, 12, 23, 10);
    p.eyes(0, 16, 23, 11, 'angry');
  });
});
