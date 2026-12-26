/** Mudlark Market — Everything here was lost by someone. */
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { COLLAR, FIGURE, SHOULDER, SKIRT, SLEEVE, TORSO } from '../parts/armor.js';
import { CHARM } from '../parts/charms.js';
import { CUFF, GLOVE } from '../parts/gloves.js';
import { KEEPSAKE } from '../parts/keepsakes.js';
import { CHAIN, LINE, hang } from '../parts/necklaces.js';
import { BAND, SETTING, ringOf } from '../parts/rings.js';

export default {
  // Lost and foundry mail
  'f24.armor': () => [FIGURE.short([TORSO.mail({ of: S.iron, under: S.greenhide }), SLEEVE.lames({ of: S.iron, trim: S.copper }), SHOULDER.spiked({ of: S.copper, thorn: S.steel }), COLLAR.gorget({ of: S.copper, trim: S.steel }), SKIRT.belt({ of: S.greenhide, buckle: S.copper })]), look({ turn: [10, -17, 2] })],

  // Pockets with fingers
  'f24.gloves': () => pair([GLOVE.fingerless({ of: S.tan, edge: S.steel, pose: 'open' }), CUFF.folded({ of: S.greenhide, inside: S.steel, button: S.amber })], undefined, { pose: 'laid' }),

  // Ship in a ring
  'ab2.ring': () => [ringOf({ band: BAND.flat({ of: S.brass, edge: S.copper }), top: SETTING.bare(KEEPSAKE.ship(), 0.73, { foot: S.copper }) }), look({ turn: [22, -26, 9] })],

  // Key to a sunken house
  'f24.necklace': () => [CHAIN.links({ of: S.copper, line: LINE.heap }), hang(CHARM.key({ of: S.verdigris }), { of: S.copper, size: 1.06 }), look({ turn: [7, -15, 5] })],

  // The courier seahorse
  'ab2.artifact': () => [KEEPSAKE.seahorse(), look({ turn: [19, -21, -1] })],

  // The thing you lost
  'b.mudlark': () => [KEEPSAKE.lost(), look({ turn: [19, -21, -1] })],
};
