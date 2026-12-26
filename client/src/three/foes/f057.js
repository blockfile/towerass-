import { sculpture } from './stage.js';

/** A topiary peacock sings from a hedge clipped into a throne. */
export const greenPrince = sculpture({ gait: 'trot', size: 1.68, glow: 'pink', legs: 'pine', fall: 'back' }, (p) => {
  p.oval('fern', 0, 17, -9, 49, 49, 63);
  p.oval('teal', 0, 29, 29, 37, 48, 34);
  p.hinge(0, 44, -29, 'pulse', () => {
    p.circle(7, (u, v, a) => {
      p.oval('pine', u * 57, v * 52, 0, 29, 47, 21, 0, 0, -a);
      p.oval('lime', u * 70, v * 65, 12, 18, 24, 13, 0, 0, -a);
      p.gem('teal', u * 70, v * 65, 23, 11, 18, 7, 0, 0, -a);
    });
  });
  p.hinge(0, 41, 40, 'nod', () => {
    p.rod('teal', 0, 0, 0, 0, 46, 14, 22, 14);
    p.oval('mint', 0, 52, 12, 31, 28, 27);
    p.eyes(12, 60, 36, 9);
    p.rod('orange', 0, 45, 30, 0, 36, 71, 15, 1);
    p.crown('gold', 0, 77, 10, 29);
  });
  p.pair((s) => {
    p.bloom('rose', s * 39, 41, 24, 21);
  });
});

export const gardenShears = sculpture({ gait: 'drift', size: 0.96, glow: 'cyan', fall: 'side' }, (p) => {
  p.pair((s) => {
    p.hinge(0, 0, 0, p.flare(s), () => {
      p.hoop('red', s * 31, -16, -27, 22, 7);
      p.rod('steel', s * 21, -6, -22, 0, 0, 0, 7);
      p.rod('silver', 0, 0, 0, s * 41, 23, 71, 14, 1);
    });
  });
  p.oval('gold', 0, 0, 0, 18);
  p.eyes(0, 11, 16, 9);
});

export const runawayUrn = sculpture({ gait: 'march', size: 0.99, glow: 'sun', fall: 'front' }, (p) => {
  p.drum('rust', 0, 35, 0, 17, 39, 70);
  p.oval('ivory', 0, 57, 0, 49, 47, 49);
  p.drum('orange', 0, 86, 0, 46, 44, 13);
  p.eyes(20, 66, 43, 10);
  p.pair((s) => {
    p.hoop('gold', s * 51, 56, 0, 22, 6);
  });
  p.hinge(0, 86, 0, 'lift', () => {
    p.oval('fern', 0, 16, 0, 46, 31, 43);
    p.bloom('red', 0, 27, 31, 23);
    p.pair((s) => {
      p.rod('pine', 0, 15, 0, s * 44, 50, 0, 10, 0);
    });
  });
});
