/** The Long Fall — It is under every floor. It was always this close. */
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { COLLAR, FIGURE, SHOULDER, SKIRT, SLEEVE, TORSO } from '../parts/armor.js';
import { CUFF, GLOVE } from '../parts/gloves.js';
import { CREST, HELM } from '../parts/helmets.js';
import { KEEPSAKE } from '../parts/keepsakes.js';
import { CHAIN, LINE, PENDANT } from '../parts/necklaces.js';
import { BAND, SETTING, ringOf } from '../parts/rings.js';

export default {
  // A hat on the way down
  'f92.helmet': () => [HELM.kettle({ of: S.blue, rim: S.silver }), CREST.feather({ of: S.bluehide, quill: S.silver }), look({ turn: [10, 28, -1] })],

  // Last resort parachute
  'f92.armor': () => [FIGURE.stout([TORSO.cloak({ of: S.linen, lining: S.bluehide, clasp: S.diamond }), SLEEVE.torn({ of: S.bluehide }), SHOULDER.cap({ of: S.linen, trim: S.silver }), COLLAR.scarf({ of: S.bluehide }), SKIRT.rope({ of: S.bright })]), look({ turn: [8, 21, 0] })],

  // Hands reaching up
  'f92.gloves': () => pair([GLOVE.wraps({ of: S.bluehide, under: S.bluehide, pose: 'open' }), CUFF.folded({ of: S.bluehide, inside: S.bright, button: S.diamond })], undefined, { pose: 'spread' }),

  // The vanishing point
  'f92.ring': () => [ringOf({ band: BAND.coil({ of: S.silver }), top: SETTING.globe({ of: S.silver, ball: S.diamond }) }), look({ turn: [12, -37, 5] })],

  // A stone to race
  'f92.necklace': () => [CHAIN.cord({ of: S.bluehide, line: LINE.v, knot: S.silver }), PENDANT.wired({ of: S.silver, stone: S.slate, seed: 92 }), look({ turn: [9, -8, -5] })],

  // Everything falls toward it
  'b.gravity': () => [ringOf({ band: BAND.twisted({ of: S.obsidian, second: S.bright }), top: SETTING.bare(KEEPSAKE.void(), 0.92, { foot: S.silver }) }), look({ turn: [12, -37, 5] })],
};
