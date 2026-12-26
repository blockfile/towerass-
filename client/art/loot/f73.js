/** The Dragon’s Pension — They could not kill it, so they gave it a title. */
import { at } from '../../src/three/forge/bits.js';
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { CHARM } from '../parts/charms.js';
import { CUFF, GLOVE } from '../parts/gloves.js';
import { CHAIN, LINE, hang } from '../parts/necklaces.js';

export default {
  // One last scale
  'f73.necklace': () => [CHAIN.teeth({ of: S.ivory, line: LINE.swag, cord: S.redhide }), hang(CHARM.jewel({ of: S.emerald, frame: S.gold }), { of: S.gold, size: 1.06 }), look({ turn: [12, -19, 2] })],

  // Evening gloves, for claws
  'b.duchessCinder': () => pair([GLOVE.claws({ of: S.red, pose: 'beckon', claw: S.horn }), CUFF.trumpet({ of: S.redhide, edge: S.gold, tassel: S.emerald }), at(CHARM.tooth({ of: S.red, cap: S.gold }), { p: [0, 0.19, -0.16], s: 0.29 })], undefined, { pose: 'laid' }),
};
