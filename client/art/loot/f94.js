/** The Door Behind the Door — You have been here. You were smaller. */
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { COLLAR, FIGURE, SHOULDER, SKIRT, SLEEVE, TORSO } from '../parts/armor.js';
import { CHARM } from '../parts/charms.js';
import { CUFF, GLOVE } from '../parts/gloves.js';
import { KEEPSAKE } from '../parts/keepsakes.js';
import { CHAIN, LINE, hang } from '../parts/necklaces.js';
import { BAND, SETTING, ringOf } from '../parts/rings.js';

export default {
  // Childhood overcoat
  'f94.armor': () => [FIGURE.short([TORSO.coat({ of: S.blue, under: S.redhide, button: S.brass, lining: S.redhide }), SLEEVE.short({ of: S.redhide, cuff: S.brass }), SHOULDER.fur({ of: S.linen, seed: 94 }), COLLAR.scarf({ of: S.redhide }), SKIRT.belt({ of: S.redhide, buckle: S.brass })]), look({ turn: [10, -23, 2] })],

  // Hands on the latch
  'f94.gloves': () => pair([GLOVE.fingerless({ of: S.leather, edge: S.linen, pose: 'grip' }), CUFF.rolled({ of: S.redhide, band: S.brass })], undefined, { pose: 'laid' }),

  // The inner lock
  'f94.ring': () => [ringOf({ band: BAND.chain({ of: S.brass }), top: SETTING.bare(CHARM.lock({ of: S.brass, bar: S.linen }), 0.73, { foot: S.brass }) }), look({ turn: [14, -39, 7] })],

  // A door in miniature
  'f94.artifact': () => [KEEPSAKE.door(), look({ turn: [11, -13, 1] })],

  // The last keyhole
  'b.secondGatekeeper': () => [CHAIN.ribbon({ of: S.redhide, line: LINE.v }), hang(KEEPSAKE.keyhole(), { of: S.brass, size: 1.26 }), look({ turn: [11, -10, -3] })],
};
