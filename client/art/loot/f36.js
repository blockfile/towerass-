/** The Quiet Avalanche — It has been falling for years. */
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { CHARM } from '../parts/charms.js';
import { CUFF, GLOVE } from '../parts/gloves.js';
import { CREST, HELM, VISOR } from '../parts/helmets.js';
import { CHAIN, LINE, hang } from '../parts/necklaces.js';
import { BAND, SETTING, ringOf } from '../parts/rings.js';

export default {
  // Catchers of snow
  'f36.gloves': () => pair([GLOVE.muff({ of: S.snow, inside: S.bluehide }), CUFF.fur({ of: S.snow, seed: 36 })], undefined, { pose: 'crossed' }),

  // A slope in silver
  'f36.ring': () => [ringOf({ band: BAND.peaked({ of: S.silver, n: 3 }), top: SETTING.grown({ of: S.ice }) }), look({ turn: [21, -38, 3] })],

  // The quietest bell
  'f36.necklace': () => [CHAIN.ribbon({ of: S.bluehide, line: LINE.swag }), hang(CHARM.bell({ of: S.ice, band: S.silver }), { of: S.silver, size: 1.06 }), look({ turn: [8, -12, 4] })],

  // Snow that has not landed
  'b.avalanche': () => [HELM.dome({ of: S.snow, rim: S.silver }), CREST.wings({ of: S.snow }), VISOR.veil({ of: S.bluehide, hem: S.silver }), look({ turn: [8, 20, -2] })],
};
