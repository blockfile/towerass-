/** Hall of Constellations — The pictures came down from the sky to stretch. */
import { look, pair } from '../../src/three/forge/frame.js';
import { S, glow } from '../../src/three/forge/stuff.js';
import { CUFF, GLOVE } from '../parts/gloves.js';
import { KEEPSAKE } from '../parts/keepsakes.js';
import { CHAIN, LINE, hang } from '../parts/necklaces.js';

export default {
  // Star-mover’s gloves
  'ce2.gloves': () => pair([GLOVE.stone({ of: S.bright, pose: 'open', light: glow('#7ab4ff', 1.3), seed: 43 }), CUFF.flared({ of: S.bluehide, trim: S.gold })], undefined, { pose: 'laid' }),

  // Three stars from his belt
  'b.orionHusk': () => [CHAIN.plates({ of: S.gold, line: LINE.swag, gem: S.sapphire }), hang(KEEPSAKE.stars(), { of: S.gold, size: 1.26 }), look({ turn: [15, -19, -2] })],
};
