/** The White Census — Every traveller is counted. None are subtracted. */
import { at } from '../../src/three/forge/bits.js';
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { COLLAR, FIGURE, SHOULDER, SKIRT, SLEEVE, TORSO } from '../parts/armor.js';
import { BOOT, SOLE, SPUR } from '../parts/boots.js';
import { CHARM } from '../parts/charms.js';
import { CUFF, GLOVE } from '../parts/gloves.js';
import { CREST, HELM } from '../parts/helmets.js';
import { KEEPSAKE } from '../parts/keepsakes.js';

export default {
  // Hat with ears
  'fr2.helmet': () => [HELM.flaps({ of: S.redhide, fur: S.fur }), CREST.ears({ of: S.redhide, inner: S.red }), look({ turn: [13, 16, 5] })],

  // Three coats at once
  'fr2.armor': () => [FIGURE.stout([TORSO.coat({ of: S.blue, under: S.red, button: S.silver, lining: S.red }), SLEEVE.long({ of: S.blue, cuff: S.silver }), SHOULDER.fur({ of: S.fur, seed: 32 }), COLLAR.scarf({ of: S.red }), SKIRT.belt({ of: S.red, buckle: S.silver })]), look({ turn: [8, 9, 0] })],

  // Clerk’s ink mitts
  'f32.gloves': () => pair([GLOVE.mitten({ of: S.blackhide, patch: S.silver }), CUFF.rolled({ of: S.red, band: S.silver })], undefined, { pose: 'laid' }),

  // Snowshoes, nailed on
  'fr2.boots': () => pair([BOOT.laced({ of: S.oak, lace: S.fur, tongue: S.red }), SOLE.hoop({ of: S.hide, net: S.fur }), SPUR.wound({ of: S.red })], undefined, { pose: 'step' }),

  // One more tally
  'f32.artifact': () => [KEEPSAKE.tally(), look({ turn: [14, 16, 7] })],

  // Eleven thousand, so far
  'b.censor': () => pair([GLOVE.fingerless({ of: S.blued, edge: S.fur, pose: 'point' }), CUFF.fur({ of: S.fur, seed: 32 }), at(CHARM.coin({ of: S.silver, face: CHARM.die({ of: S.blue }) }), { p: [0, 0.19, -0.16], s: 0.29 })], undefined, { pose: 'spread' }),
};
