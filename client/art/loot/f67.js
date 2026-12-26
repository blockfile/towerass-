/** The Unpaid Army — They marched here for wages. */
import { at } from '../../src/three/forge/bits.js';
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { COLLAR, FIGURE, SHOULDER, SKIRT, SLEEVE, TORSO } from '../parts/armor.js';
import { CHARM } from '../parts/charms.js';
import { CUFF, GLOVE } from '../parts/gloves.js';
import { HELM } from '../parts/helmets.js';

export default {
  // Helmet passed around
  'f67.helmet': () => [HELM.nasal({ of: S.rust, trim: S.copper }), look({ turn: [12, -19, -4] })],

  // Unpaid livery
  'f67.armor': () => [FIGURE.broad([TORSO.mail({ of: S.redhide, under: S.redhide }), SLEEVE.mail({ of: S.pewter, under: S.redhide }), SHOULDER.cap({ of: S.redhide, trim: S.copper }), COLLAR.scarf({ of: S.redhide }), SKIRT.rope({ of: S.pewter })]), look({ turn: [8, -12, 0] })],

  // The fist that kept the wages
  'b.paymaster': () => pair([GLOVE.knuckles({ of: S.gold, under: S.redhide, spikes: 0.22 }), CUFF.chain({ of: S.copper }), at(CHARM.coin({ of: S.copper, face: CHARM.die({ of: S.blue }) }), { p: [0, 0.19, -0.16], s: 0.29 })], undefined, { pose: 'spread' }),
};
