/** Where Maps End — Here the mapmaker drew a small picture of himself. */
import { at } from '../../src/three/forge/bits.js';
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { CHARM } from '../parts/charms.js';
import { CUFF, GLOVE } from '../parts/gloves.js';
import { CHAIN, LINE, hang } from '../parts/necklaces.js';
import { BAND, SETTING, ringOf } from '../parts/rings.js';

export default {
  // Compass with no north
  'f87.ring': () => [ringOf({ band: BAND.cornered({ of: S.brass, n: 6 }), top: SETTING.bare(CHARM.star({ of: S.gold }), 0.73, { foot: S.brass }) }), look({ turn: [20, -32, 9] })],

  // End of the line
  'f87.necklace': () => [CHAIN.rope({ of: S.purple, line: LINE.slung }), hang(CHARM.spiral({ of: S.violet }), { of: S.brass, size: 1.06 }), look({ turn: [15, -18, 3] })],

  // The hand that drew you
  'b.cartographer': () => pair([GLOVE.wraps({ of: S.paper, under: S.purple, pose: 'point' }), CUFF.strapped({ of: S.purple, buckle: S.brass, strap: S.ivory }), at(CHARM.eye({ iris: S.aqua, lid: S.brass, white: S.ivory }), { p: [0, 0.19, -0.16], s: 0.29 })], undefined, { pose: 'spread' }),
};
