/** The Trophy Hall — There is an empty plaque with your name on it. */
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { CUFF, GLOVE } from '../parts/gloves.js';
import { KEEPSAKE } from '../parts/keepsakes.js';
import { BAND, SETTING, ringOf } from '../parts/rings.js';

export default {
  // Polishing mitts
  'f71.gloves': () => pair([GLOVE.mitten({ of: S.tan, patch: S.brass }), CUFF.fur({ of: S.fur, seed: 71 })], undefined, { pose: 'spread' }),

  // Winner by default
  'f71.ring': () => [ringOf({ band: BAND.peaked({ of: S.gold }), top: SETTING.crown({ of: S.brass, gem: S.amber }) }), look({ turn: [17, -35, 11] })],

  // Room for one more
  'b.huntsman': () => [KEEPSAKE.plaque(), look({ turn: [14, 16, -5] })],
};
