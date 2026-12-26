/** Scriptorium of Light — The book is one page long and the size of a field. */
import { at } from '../../src/three/forge/bits.js';
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { CHARM } from '../parts/charms.js';
import { CUFF, GLOVE } from '../parts/gloves.js';
import { KEEPSAKE } from '../parts/keepsakes.js';
import { CHAIN, LINE, hang } from '../parts/necklaces.js';

export default {
  // First light on a chain
  'ce2.necklace': () => [CHAIN.links({ of: S.gold, line: LINE.v }), hang(CHARM.sun({ of: S.gold, face: S.amber }), { of: S.gold, size: 1.06 }), look({ turn: [8, -8, 2] })],

  // A page of morning
  'f47.artifact': () => [KEEPSAKE.page(), look({ turn: [16, 18, -21] })],

  // Red to the wrist
  'b.rubricant': () => pair([GLOVE.evening({ of: S.red, pose: 'blessing', button: S.amber, lace: S.ivory }), CUFF.folded({ of: S.redhide, inside: S.ivory, button: S.amber }), at(CHARM.star({ of: S.red }), { p: [0, 0.19, -0.16], s: 0.29 })], undefined, { pose: 'crossed' }),
};
