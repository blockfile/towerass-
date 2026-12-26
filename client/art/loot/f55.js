/** The Mint — Every coin has the same face, looking worried. */
import { at } from '../../src/three/forge/bits.js';
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { COLLAR, FIGURE, SHOULDER, SKIRT, SLEEVE, TORSO } from '../parts/armor.js';
import { CHARM } from '../parts/charms.js';
import { CUFF, GLOVE } from '../parts/gloves.js';
import { CREST, HELM } from '../parts/helmets.js';

export default {
  // Coat of small change
  'f55.armor': () => [FIGURE.stout([TORSO.scales({ of: S.brass, under: S.redhide, second: S.silver }), SLEEVE.mail({ of: S.silver, under: S.redhide }), SHOULDER.layered({ of: S.gold, trim: S.gold }), COLLAR.chain({ of: S.gold, medal: S.emerald }), SKIRT.fringe({ of: S.silver })]), look({ turn: [6, -16, -2] })],

  // The moneylender’s grip
  'f55.gloves': () => pair([GLOVE.knuckles({ of: S.blackhide, under: S.redhide, spikes: 0.09 }), CUFF.chain({ of: S.gold })], undefined, { pose: 'crossed' }),

  // Heads, every time
  'b.mintmaster': () => [HELM.mask({ of: S.gold, paint: S.redhide, eyes: '#7affb0' }), at([HELM.circlet({ of: S.bronze }), CREST.points({ of: S.gold, base: 0.09, tip: S.emerald, n: 7, high: 0.28 })], { p: [0, 0.32, 0.1], s: [0.8, 1, 0.82] }), at(CHARM.coin({ of: S.gold, face: CHARM.die({ of: S.blue }) }), { p: [0, 0.23, 0.71], s: 0.29 }), look({ turn: [9, -23, -5] })],
};
