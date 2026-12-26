/** The Second Moon — It turned to face you. */
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { BOOT, SOLE, SPUR } from '../parts/boots.js';
import { CHARM } from '../parts/charms.js';
import { KEEPSAKE } from '../parts/keepsakes.js';
import { CHAIN, LINE, hang } from '../parts/necklaces.js';

export default {
  // A familiar shadow
  'f89.necklace': () => [CHAIN.pearls({ of: S.amethyst, second: S.diamond, line: LINE.swag }), hang(CHARM.moon({ of: S.amethyst, star: S.diamond }), { of: S.silver, size: 1.06 }), look({ turn: [6, -20, 5] })],

  // The far side’s eye
  'f89.artifact': () => [KEEPSAKE.moonEye(), look({ turn: [19, 21, -4] })],

  // First steps on the far side
  'b.farSide': () => pair([BOOT.hoof({ of: S.pearl, hair: S.amethyst, band: S.silver, seed: 89 }), SOLE.thick({ of: S.hide }), SPUR.wings({ of: S.amethyst })], undefined, { pose: 'stand' }),
};
