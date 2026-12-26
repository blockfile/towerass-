/** The Hunter’s Echo — You hear your own last fight, from the other side. */
import { look } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { CHARM } from '../parts/charms.js';
import { CREST, HELM } from '../parts/helmets.js';
import { KEEPSAKE } from '../parts/keepsakes.js';
import { CHAIN, LINE, hang } from '../parts/necklaces.js';
import { BAND, SETTING, ringOf } from '../parts/rings.js';

export default {
  // Hood of the hunted
  'f84.helmet': () => [HELM.hood({ of: S.black, lining: S.blackhide, trim: S.silver, eyes: '#ffa4cc' }), CREST.antlers({ of: S.bone }), look({ turn: [11, 20, 2] })],

  // Return of the fang
  'f84.ring': () => [ringOf({ band: BAND.bone({ of: S.bone, tie: S.blackhide }), top: SETTING.bare(CHARM.tooth({ of: S.bone, cap: S.silver }), 0.73, { foot: S.silver }) }), look({ turn: [17, -29, 6] })],

  // Somebody else’s heartbeat
  'un2.necklace': () => [CHAIN.rope({ of: S.blackhide, line: LINE.heart }), hang(CHARM.heart({ of: S.rose, frame: S.silver }), { of: S.silver, size: 1.06 }), look({ turn: [12, -15, 0] })],

  // The other hunter’s mark
  'f84.artifact': () => [KEEPSAKE.target(), look({ turn: [14, -16, 8] })],

  // A howl from every side
  'b.packOfOne': () => [KEEPSAKE.howl(), look({ turn: [14, -16, 8] })],
};
