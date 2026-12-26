/** Mammoth Halls — Built by something with no need for doors. */
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { BOOT, SOLE, SPUR } from '../parts/boots.js';
import { KEEPSAKE } from '../parts/keepsakes.js';

export default {
  // Hairy feet
  'f35.boots': () => pair([BOOT.fur({ of: S.pelt, tie: S.pelt, seed: 35 }), SOLE.flat({ of: S.hide }), SPUR.wound({ of: S.pelt })], undefined, { pose: 'tossed' }),

  // The herd in miniature
  'f35.artifact': () => [KEEPSAKE.herd(), look({ turn: [17, -21, -7] })],

  // When all this was grass
  'b.hallfather': () => pair([BOOT.roots({ of: S.greenhide, leaf: S.leaf, seed: 35 }), SOLE.thick({ of: S.hide }), SPUR.leaves({ of: S.leaf })], undefined, { pose: 'step' }),
};
