/** The Swallowed Sun — Still warm. */
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { BOOT, SOLE, SPUR } from '../parts/boots.js';
import { KEEPSAKE } from '../parts/keepsakes.js';

export default {
  // Soles of sunset
  'f91.boots': () => pair([BOOT.taloned({ of: S.red, trim: S.copper, claw: S.gold }), SOLE.thick({ of: S.hide }), SPUR.wings({ of: S.gold })], undefined, { pose: 'step' }),

  // One spark left over
  'f91.artifact': () => [KEEPSAKE.spark(), look({ turn: [8, -10, -2] })],

  // Heartburn
  'b.sunSwallower': () => [KEEPSAKE.heartburn(), look({ turn: [8, -10, -2] })],
};
