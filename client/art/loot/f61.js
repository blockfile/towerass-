/** The Queue of Ghosts — They are waiting to be told. */
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { BOOT, SOLE, SPUR } from '../parts/boots.js';
import { CHARM } from '../parts/charms.js';
import { KEEPSAKE } from '../parts/keepsakes.js';
import { CHAIN, LINE, hang } from '../parts/necklaces.js';

export default {
  // A number on a string
  'f61.necklace': () => [CHAIN.cord({ of: S.black, line: LINE.heap, knot: S.silver }), hang(CHARM.coin({ of: S.silver, face: CHARM.die({ of: S.blue }) }), { of: S.silver, size: 1.06 }), look({ turn: [11, -7, 3] })],

  // Next, please
  'f61.artifact': () => [KEEPSAKE.ticket(), look({ turn: [17, -19, 15] })],

  // One step a year
  'b.usher': () => pair([BOOT.stocking({ of: S.violet, heel: S.silver, stripe: S.black }), SOLE.flat({ of: S.hide }), SPUR.bells({ of: S.silver, cord: S.black })], undefined, { pose: 'step' }),
};
