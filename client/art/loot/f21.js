/** The Tide Gate — The sea stands in the doorway like a guest. */
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { BOOT, SOLE, SPUR } from '../parts/boots.js';
import { CHARM } from '../parts/charms.js';
import { CHAIN, LINE, hang } from '../parts/necklaces.js';

export default {
  // Ferryman’s waders
  'f21.boots': () => pair([BOOT.bucket({ of: S.greenhide, metal: S.verdigris, inside: S.redhide }), SOLE.flat({ of: S.hide }), SPUR.wound({ of: S.bluehide })], undefined, { pose: 'stand' }),

  // The sea’s collar
  'b.tidewarden': () => [CHAIN.teeth({ of: S.ivory, line: LINE.swag, cord: S.bluehide }), hang(CHARM.anchor({ of: S.verdigris, bar: S.redhide }), { of: S.verdigris, size: 1.26 }), look({ turn: [15, -12, 2] })],
};
