/** The Winter Seat — She stopped the seasons at her favourite. */
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { CHARM } from '../parts/charms.js';
import { CUFF, GLOVE } from '../parts/gloves.js';
import { KEEPSAKE } from '../parts/keepsakes.js';
import { CHAIN, LINE, hang } from '../parts/necklaces.js';
import { BAND, SETTING, ringOf } from '../parts/rings.js';

export default {
  // January’s fingers
  'f40.gloves': () => pair([GLOVE.bones({ of: S.snow, pose: 'open', tie: S.blue }), CUFF.fur({ of: S.ice, seed: 40 })], undefined, { pose: 'spread' }),

  // An endless December
  'f40.ring': () => [ringOf({ band: BAND.twisted({ of: S.ice, second: S.ice }), top: SETTING.crown({ of: S.silver, gem: S.pearl }) }), look({ turn: [12, -23, 7] })],

  // The queen’s first snow
  'f40.necklace': () => [CHAIN.pearls({ of: S.ice, second: S.pearl, line: LINE.swag }), hang(CHARM.snowflake({ of: S.ice, heart: S.pearl }), { of: S.silver, size: 1.06 }), look({ turn: [12, -16, -5] })],

  // Somebody’s toy sled
  'fr2.artifact': () => [KEEPSAKE.sled(), look({ turn: [24, -31, -2] })],
};
