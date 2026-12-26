/** The Drowned Court — The dance never stopped. It slowed. */
import { at } from '../../src/three/forge/bits.js';
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { COLLAR, FIGURE, SHOULDER, SKIRT, SLEEVE, TORSO } from '../parts/armor.js';
import { CHARM } from '../parts/charms.js';
import { CUFF, GLOVE } from '../parts/gloves.js';

export default {
  // Evening scales
  'f27.armor': () => [FIGURE.wasp([TORSO.scales({ of: S.violet, under: S.bluehide, second: S.bright }), SLEEVE.short({ of: S.bluehide, cuff: S.gold }), SHOULDER.puffed({ of: S.violet, stripe: S.bluehide }), COLLAR.ruff({ of: S.bright }), SKIRT.fringe({ of: S.bright })]), look({ turn: [8, -20, 0] })],

  // Gloves for a slow dance
  'f27.gloves': () => pair([GLOVE.evening({ of: S.purple, pose: 'beckon', button: S.pearl, lace: S.bright }), CUFF.rolled({ of: S.bluehide, band: S.gold })], undefined, { pose: 'crossed' }),

  // The hand she offers
  'b.ladyUndine': () => pair([GLOVE.evening({ of: S.ivory, pose: 'blessing', button: S.pearl, lace: S.bright }), CUFF.trumpet({ of: S.bluehide, edge: S.gold, tassel: S.pearl }), at(CHARM.jewel({ of: S.pearl, frame: S.gold }), { p: [0, 0.19, -0.16], s: 0.29 })], undefined, { pose: 'spread' }),
};
