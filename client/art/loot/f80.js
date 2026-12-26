/** The Theorem — It proves you should not be here. */
import { bit } from '../../src/three/forge/bits.js';
import { look, pair } from '../../src/three/forge/frame.js';
import { tube } from '../../src/three/forge/shapes.js';
import { S } from '../../src/three/forge/stuff.js';
import { COLLAR, FIGURE, SHOULDER, SKIRT, SLEEVE, TORSO } from '../parts/armor.js';
import { CHARM } from '../parts/charms.js';
import { CUFF, GLOVE } from '../parts/gloves.js';
import { CHAIN, LINE, hang } from '../parts/necklaces.js';
import { BAND, SETTING, ringOf } from '../parts/rings.js';

export default {
  // Coat of many angles
  'f80.armor': () => [FIGURE.short([TORSO.bands({ of: S.violet, trim: S.silver, stud: S.diamond }), SLEEVE.lames({ of: S.violet, trim: S.silver }), SHOULDER.crystals({ of: S.violet }), COLLAR.high({ of: S.violet, edge: S.silver }), SKIRT.belt({ of: S.purple, buckle: S.silver })]), look({ turn: [6, 9, -2] })],

  // Counting gloves
  'f80.gloves': () => pair([GLOVE.fingerless({ of: S.bluehide, edge: S.violet, pose: 'point' }), CUFF.flared({ of: S.purple, trim: S.silver })], undefined, { pose: 'spread' }),

  // A circle, roughly
  'un2.ring': () => [ringOf({ band: BAND.cornered({ of: S.pewter, n: 7 }), top: SETTING.three({ of: S.silver, gem: S.diamond, side: S.violet }) }), look({ turn: [13, -25, 11] })],

  // A line with two ends
  'f80.necklace': () => [CHAIN.cord({ of: S.purple, line: LINE.straight, knot: S.silver }), hang(CHARM.spiral({ of: S.silver }), { of: S.silver, size: 1.06 }), look({ turn: [8, -11, -4] })],

  // The exception
  'f80.artifact': () => [CHARM.die({ of: S.purple, dots: S.silver }), look({ turn: [10, 12, 21] })],

  // Proof that you have six fingers
  'b.proof': () => pair([GLOVE.bones({ of: S.bright, pose: 'horns', tie: S.purple }), CUFF.spiked({ of: S.silver, thorn: S.violet }), bit(tube([[0.15, 0.18, 0], [0.23, 0.41, -0.04], [0.34, 0.74, -0.09]], 0.045), S.bright)], undefined, { pose: 'spread' }),
};
