/** Throne of the Deep — The king drowned first and forgave nobody. */
import { at } from '../../src/three/forge/bits.js';
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { BOOT, SOLE, SPUR } from '../parts/boots.js';
import { CHARM } from '../parts/charms.js';
import { CREST, HELM } from '../parts/helmets.js';
import { KEEPSAKE } from '../parts/keepsakes.js';
import { CHAIN, LINE, hang } from '../parts/necklaces.js';

export default {
  // Crown of salt
  'f30.helmet': () => [HELM.circlet({ of: S.salt }), CREST.points({ of: S.salt, tip: S.aqua, high: 0.38 }), at(CREST.crystals({ of: S.aqua, n: 5, high: 0.78 }), { p: [0, -0.48, 0.56] }), look({ turn: [11, 30, 3] })],

  // Sovereign’s sea legs
  'f30.boots': () => pair([BOOT.greave({ of: S.verdigris, trim: S.gold, under: S.bluehide }), SOLE.heel({ of: S.hide }), SPUR.wings({ of: S.shell })], undefined, { pose: 'back' }),

  // Pardon in a bottle
  'f30.necklace': () => [CHAIN.plates({ of: S.gold, line: LINE.swag, gem: S.aqua }), hang(CHARM.vial({ of: S.silver, ring: S.gold }), { of: S.gold, size: 1.06 }), look({ turn: [13, -6, -2] })],

  // The king’s spare lung
  'f30.artifact': () => [KEEPSAKE.lung(), look({ turn: [12, -14, 5] })],
};
