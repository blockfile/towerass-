/** The Missing Floor — The stair skips it. So did everyone who came back. */
import { look, pair } from '../../src/three/forge/frame.js';
import { S, glow } from '../../src/three/forge/stuff.js';
import { COLLAR, FIGURE, SHOULDER, SKIRT, SLEEVE, TORSO } from '../parts/armor.js';
import { BOOT, SOLE, SPUR } from '../parts/boots.js';
import { CUFF, GLOVE } from '../parts/gloves.js';
import { CREST, HELM } from '../parts/helmets.js';
import { KEEPSAKE } from '../parts/keepsakes.js';
import { CHAIN, LINE, hang } from '../parts/necklaces.js';

export default {
  // The inside of a hat
  'un2.helmet': () => [HELM.kettle({ of: S.black, rim: S.silver }), CREST.ramhorns({ of: S.violet }), look({ turn: [12, -28, 5] })],

  // Coat check, no coat
  'f76.armor': () => [FIGURE.slim([TORSO.ribs({ of: S.violet, under: S.bluehide, light: glow('#c49aff', 1.3) }), SLEEVE.torn({ of: S.bluehide }), SHOULDER.puffed({ of: S.violet, stripe: S.bluehide }), COLLAR.high({ of: S.violet, edge: S.silver }), SKIRT.belt({ of: S.bluehide, buckle: S.silver })]), look({ turn: [7, -21, -1] })],

  // Gloves left behind
  'f76.gloves': () => pair([GLOVE.wraps({ of: S.wool, under: S.bluehide, pose: 'beckon' }), CUFF.chain({ of: S.silver })], undefined, { pose: 'crossed' }),

  // The skipped step
  'f76.boots': () => pair([BOOT.laced({ of: S.bluehide, lace: S.violet, tongue: S.bluehide }), SOLE.thick({ of: S.hide }), SPUR.star({ of: S.silver, strap: S.bluehide })], undefined, { pose: 'tossed' }),

  // The missing link
  'b.omission': () => [CHAIN.links({ of: S.silver, line: LINE.slung }), hang(KEEPSAKE.chainLink(), { of: S.silver, size: 1.26 }), look({ turn: [15, -7, 5] })],
};
