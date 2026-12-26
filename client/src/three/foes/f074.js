import { sculpture } from './stage.js';

/** The vines have grown all the way through his shield. He still keeps watch. */
export const chamberKnight = sculpture({ gait: 'stride', size: 1.66, glow: 'mint', legs: 'steel', fall: 'front' }, (p) => {
  p.drum('navy', 0, 31, 0, 47, 31, 84);
  p.drum('gold', 0, -2, 0, 39, 38, 15);
  p.pair((s) => {
    p.oval('steel', s * 41, 64, 0, 22, 22, 29);
  });
  p.hinge(0, 76, 5, 'nod', () => {
    p.drum('silver', 0, 21, 0, 38, 28, 55);
    p.drum('ink', 0, 29, 0, 39, 38, 12);
    p.eyes(15, 30, 35, 10, 'slit');
    p.gem('fern', 0, 64, -14, 18, 42, 14, -41);
    p.bloom('ivory', 0, 58, 11, 17);
  });
  p.hinge(-42, 41, 18, 'jab', () => {
    p.gem('gold', -13, -7, 33, 51, 67, 18);
    p.gem('teal', -14, -6, 43, 43, 57, 13);
    p.rod('pine', -39, -31, 49, 7, 29, 49, 6);
    p.bloom('pink', -21, -9, 56, 18);
  });
  p.hinge(45, 43, 12, 'axe', () => {
    p.rod('navy', 0, 0, 0, 17, -12, 21, 16);
    p.box('brass', 22, 7, 23, 49, 11, 15);
    p.gem('silver', 31, 64, 23, 17, 75, 11, 0, 0, -9);
    p.gem('gold', 31, 57, 31, 6, 42, 6, 0, 0, -9);
  });
});

export const waitingStool = sculpture({ gait: 'trot', size: 0.92, glow: 'pink', legs: 'oak' }, (p) => {
  p.box('brass', 0, 3, 0, 88, 17, 88);
  p.oval('wine', 0, 21, 0, 58, 23, 58);
  p.eyes(16, 19, 51, 10, 'wide');
  p.hinge(0, 26, 0, 'lift', () => {
    p.drum('gold', 0, 8, 0, 19, 28, 13);
    p.gem('pink', 0, 27, 0, 17, 24, 17);
  });
});

export const cobwebMoth = sculpture({ gait: 'drift', size: 1.01, glow: 'cyan', fall: 'sink' }, (p) => {
  p.oval('silver', 0, 0, 0, 21, 20, 43);
  p.eyes(9, 10, 36, 7);
  p.pair((s) => {
    p.hinge(s * 13, 0, 0, p.flap(s), () => {
      p.gem('lilac', s * 36, 10, 0, 46, 14, 53, 0, s * 23);
      p.hoop('ivory', s * 35, 14, 5, 21, 5, 78);
      p.gem('pink', s * 29, 3, -38, 26, 14, 31);
    });
  });
});
