/** The Dog Gallery — Portraits of good dogs. Very good dogs. */
import { look } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { COLLAR, FIGURE, SHOULDER, SKIRT, SLEEVE, TORSO } from '../parts/armor.js';
import { CREST, HELM } from '../parts/helmets.js';
import { KEEPSAKE } from '../parts/keepsakes.js';
import { CHAIN, LINE, hang } from '../parts/necklaces.js';

export default {
  // Best in show
  'f53.helmet': () => [HELM.flaps({ of: S.pelt, fur: S.bone }), CREST.ears({ of: S.pelt, inner: S.greenhide }), look({ turn: [16, 21, 4] })],

  // Groom’s best coat
  'f53.armor': () => [FIGURE.stout([TORSO.jerkin({ of: S.greenhide, under: S.greenhide, lace: S.bone }), SLEEVE.short({ of: S.greenhide, cuff: S.brass }), SHOULDER.fur({ of: S.bone, seed: 53 }), COLLAR.scarf({ of: S.greenhide }), SKIRT.belt({ of: S.greenhide, buckle: S.brass })]), look({ turn: [9, 14, 1] })],

  // Collar of a very good dog
  'b.goodBoy': () => [CHAIN.ribbon({ of: S.greenhide, line: LINE.loop, bow: true }), hang(KEEPSAKE.bone(), { of: S.brass, size: 1.26 }), look({ turn: [14, -14, -5] })],
};
