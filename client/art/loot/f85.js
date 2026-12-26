/** The Fallen Ascender — Someone made it this far. */
import { look } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { CHARM } from '../parts/charms.js';
import { BAND, SETTING, ringOf } from '../parts/rings.js';

export default {
  // He meant to come back
  'f85.ring': () => [ringOf({ band: BAND.split({ of: S.iron, tip: S.amber }), top: SETTING.bare(CHARM.heart({ of: S.amber, frame: S.brass }), 0.73, { foot: S.brass }) }), look({ turn: [18, -30, 7] })],
};
