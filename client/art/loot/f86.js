/** The Hungry Geometry — Count the corners. Count them again. */
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { BOOT, SOLE, SPUR } from '../parts/boots.js';
import { CHARM } from '../parts/charms.js';
import { CREST, HELM, VISOR } from '../parts/helmets.js';
import { KEEPSAKE } from '../parts/keepsakes.js';
import { CHAIN, LINE, hang } from '../parts/necklaces.js';

export default {
  // Helmet with an extra side
  'f86.helmet': () => [HELM.cage({ of: S.violet, light: '#7ab4ff', bars: 6 }), CREST.comb({ of: S.violet }), VISOR.wedge({ of: S.bright, trim: S.violet, eyes: '#7ab4ff' }), look({ turn: [13, 22, 4] })],

  // Unequal angles
  'f86.boots': () => pair([BOOT.block({ of: S.blue, gap: S.sapphire, seed: 86 }), SOLE.blade({ of: S.bright }), SPUR.shield({ of: S.bright, mark: CHARM.star({ of: S.sapphire }) })], undefined, { pose: 'heels' }),

  // The hungry triangle
  'f86.necklace': () => [CHAIN.links({ of: S.bright, line: LINE.v }), hang(KEEPSAKE.triangle(), { of: S.bright, size: 1.06 }), look({ turn: [14, -17, 2] })],

  // A cube at large
  'f86.artifact': () => [KEEPSAKE.cube(), look({ turn: [26, -33, 16] })],

  // Tricorn with five corners
  'b.fifthCorner': () => [HELM.pointed({ of: S.black, band: S.bright, tilt: 12 }), CREST.points({ of: S.black, base: 0.09, tip: S.sapphire, n: 5, high: 0.39 }), look({ turn: [13, 22, 4] })],
};
