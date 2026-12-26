/** The Hollow Mesa — It hums when the wind is wrong. */
import { at } from '../../src/three/forge/bits.js';
import { look } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { CHARM } from '../parts/charms.js';
import { CREST, HELM } from '../parts/helmets.js';
import { KEEPSAKE } from '../parts/keepsakes.js';
import { CHAIN, LINE, hang } from '../parts/necklaces.js';

export default {
  // A little of the wind
  'f19.necklace': () => [CHAIN.rope({ of: S.redhide, line: LINE.slung }), hang(CHARM.spiral({ of: S.silver }), { of: S.brass, size: 1.06 }), look({ turn: [13, -10, 0] })],

  // Grave pinwheel
  'wa2.artifact': () => [KEEPSAKE.pinwheel(), look({ turn: [14, -16, 14] })],

  // Crown with nine hundred heirs
  'b.mesaQueen': () => [HELM.circlet({ of: S.gold }), CREST.points({ of: S.gold, base: 0.09, tip: S.aqua, n: 13, high: 0.49 }), at(CHARM.crown({ of: S.brass, gem: S.aqua }), { p: [0, 0.23, 0.71], s: 0.29 }), look({ turn: [9, -19, 3] })],
};
