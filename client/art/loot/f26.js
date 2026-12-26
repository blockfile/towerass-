/** Pearl Vault — Each pearl grew around a secret. */
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { BOOT, SOLE, SPUR } from '../parts/boots.js';
import { CHARM } from '../parts/charms.js';
import { KEEPSAKE } from '../parts/keepsakes.js';
import { CHAIN, LINE, hang } from '../parts/necklaces.js';

export default {
  // Clam-shut boots
  'ab2.boots': () => pair([BOOT.sabaton({ of: S.shell, trim: S.gold }), SOLE.flat({ of: S.hide }), SPUR.toecap({ of: S.gold })], undefined, { pose: 'heels' }),

  // Oyster’s diary
  'f26.necklace': () => [CHAIN.pearls({ of: S.linen, second: S.pearl, line: LINE.heart }), hang(CHARM.book({ of: S.coral, clasp: S.gold, pages: S.paper }), { of: S.gold, size: 1.06 }), look({ turn: [9, -17, -6] })],

  // The first grain of sand
  'f26.artifact': () => [CHARM.shell({ of: S.shell, pearl: S.pearl }), look({ turn: [8, 10, 1] })],

  // The pearl that told
  'b.oysterEye': () => [CHAIN.graded({ of: S.linen, second: S.pearl, line: LINE.loop }), hang(KEEPSAKE.pearlEye(), { of: S.gold, size: 1.26 }), look({ turn: [9, -17, -6] })],
};
