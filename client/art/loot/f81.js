/** Grandmother Dark — She was here before there was somewhere to be. */
import { at } from '../../src/three/forge/bits.js';
import { look } from '../../src/three/forge/frame.js';
import { S, glow } from '../../src/three/forge/stuff.js';
import { COLLAR, FIGURE, SHOULDER, SKIRT, SLEEVE, TORSO } from '../parts/armor.js';
import { CHARM } from '../parts/charms.js';
import { CREST, HELM, VISOR } from '../parts/helmets.js';

export default {
  // Grandmother’s bonnet
  'f81.helmet': () => [HELM.hood({ of: S.violet, lining: S.purple, trim: S.silver, eyes: '#ffa4cc' }), CREST.ears({ of: S.violet, inner: S.purple }), VISOR.veil({ of: S.purple, hem: S.silver }), look({ turn: [8, 17, -1] })],

  // Coat that wears you
  'un2.armor': () => [FIGURE.wasp([TORSO.ribs({ of: S.black, under: S.purple, light: glow('#ffa4cc', 1.3) }), SLEEVE.long({ of: S.black, cuff: S.silver }), SHOULDER.fur({ of: S.wool, seed: 81 }), COLLAR.scarf({ of: S.purple }), SKIRT.tails({ of: S.wool, edge: S.silver })]), look({ turn: [7, -10, -1] })],

  // Something she knitted you
  'b.grandmother': () => [FIGURE.stout([TORSO.wound({ of: S.purple, under: S.purple, second: S.wool }), SLEEVE.bell({ of: S.purple, edge: S.silver }), SHOULDER.puffed({ of: S.purple, stripe: S.purple }), COLLAR.high({ of: S.wool, edge: S.silver }), SKIRT.rope({ of: S.wool }), at(CHARM.heart({ of: S.rose, frame: S.silver }), { p: [0, 0.04, 0.48], s: 0.49 })]), look({ turn: [7, -10, -1] })],
};
