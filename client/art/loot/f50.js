/** The Vacant Heaven — The seat is warm. */
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { COLLAR, FIGURE, SHOULDER, SKIRT, SLEEVE, TORSO } from '../parts/armor.js';
import { CHARM } from '../parts/charms.js';
import { CUFF, GLOVE } from '../parts/gloves.js';
import { HELM, VISOR } from '../parts/helmets.js';
import { CHAIN, LINE, hang } from '../parts/necklaces.js';
import { BAND, SETTING, ringOf } from '../parts/rings.js';

export default {
  // Observatory cap
  'ce2.helmet': () => [HELM.pointed({ of: S.blue, band: S.gold, tilt: 30 }), VISOR.goggles({ of: S.gold, pane: S.sapphire, strap: S.blue }), look({ turn: [13, 18, 1] })],

  // Mantle of the absent
  'f50.armor': () => [FIGURE.bell([TORSO.cloak({ of: S.purple, lining: S.blue, clasp: S.sapphire }), SLEEVE.bell({ of: S.purple, edge: S.gold }), SHOULDER.leaves({ of: S.violet }), COLLAR.ruff({ of: S.violet }), SKIRT.tails({ of: S.violet, edge: S.gold })]), look({ turn: [6, 11, -2] })],

  // Warm palms
  'f50.gloves': () => pair([GLOVE.mitten({ of: S.linen, patch: S.gold }), CUFF.folded({ of: S.blue, inside: S.violet, button: S.sapphire })], undefined, { pose: 'spread' }),

  // Lease on heaven
  'f50.ring': () => [ringOf({ band: BAND.flat({ of: S.gold, edge: S.gold }), top: SETTING.bare(CHARM.key({ of: S.gold }), 0.73, { foot: S.gold }) }), look({ turn: [22, -33, 8] })],

  // Key to an empty house
  'f50.necklace': () => [CHAIN.ribbon({ of: S.blue, line: LINE.heap }), hang(CHARM.key({ of: S.brass }), { of: S.gold, size: 1.06 }), look({ turn: [11, -11, 5] })],
};
