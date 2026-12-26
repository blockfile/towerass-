/** The Step Before — One more. That is what the last one said. */
import { at } from '../../src/three/forge/bits.js';
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { CHARM } from '../parts/charms.js';
import { CUFF, GLOVE } from '../parts/gloves.js';
import { CREST, HELM } from '../parts/helmets.js';
import { BAND, SETTING, ringOf } from '../parts/rings.js';

export default {
  // Fingers over the edge
  'f99.gloves': () => pair([GLOVE.fingerless({ of: S.tan, edge: S.silver, pose: 'claw' }), CUFF.roped({ of: S.redhide, under: S.tan })], undefined, { pose: 'spread' }),

  // Promise of the top
  'f99.ring': () => [ringOf({ band: BAND.peaked({ of: S.gold }), top: SETTING.three({ of: S.gold, gem: S.ruby, side: S.silver }) }), look({ turn: [19, -25, 3] })],

  // The crown he set down
  'b.penultimate': () => [HELM.circlet({ of: S.gold }), CREST.points({ of: S.gold, base: 0.09, tip: S.ruby, n: 8, high: 0.51 }), at(CHARM.jewel({ of: S.ruby, frame: S.gold }), { p: [0, 0.23, 0.71], s: 0.29 }), look({ turn: [8, 19, -5] })],
};
