/** A Room, Remembered — Yours. Every detail but one. */
import { clock } from '../../src/three/forge/bits.js';
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { BOOT, SOLE, SPUR } from '../parts/boots.js';
import { KEEPSAKE } from '../parts/keepsakes.js';

export default {
  // Your other slippers
  'f77.boots': () => pair([BOOT.heeled({ of: S.tan, heel: S.brass, bow: S.linen }), SOLE.flat({ of: S.hide }), SPUR.laces({ of: S.brass })], undefined, { pose: 'heels' }),

  // The minute you saved
  'un2.artifact': () => [KEEPSAKE.clock(), look({ turn: [17, 22, 13] })],

  // Your cup, nearly
  'b.wrongDetail': () => [KEEPSAKE.cup({ of: S.honey }), look({ turn: [17, 22, 13] })],
};
