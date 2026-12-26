/** Choir of Wings — Nine voices, one throat. */
import { at } from '../../src/three/forge/bits.js';
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { BOOT, SOLE, SPUR } from '../parts/boots.js';
import { CHARM } from '../parts/charms.js';
import { CREST, HELM } from '../parts/helmets.js';
import { KEEPSAKE } from '../parts/keepsakes.js';

export default {
  // Shoes of the grounded
  'f49.boots': () => pair([BOOT.sabaton({ of: S.brass, trim: S.gold }), SOLE.thick({ of: S.hide }), SPUR.laces({ of: S.gold })], undefined, { pose: 'step' }),

  // A feather from each
  'f49.artifact': () => [KEEPSAKE.feathers(), look({ turn: [18, -20, 7] })],

  // Nine faces, one opinion
  'b.ninefold': () => [HELM.mask({ of: S.gold, paint: S.redhide, eyes: '#fff6ee' }), at(CREST.wings({ of: S.bright }), { p: [0, 0, 0.41], s: [0.87, 1.15, 1] }), at(CHARM.eye({ iris: S.pearl, lid: S.gold, white: S.ivory }), { p: [0, 0.23, 0.71], s: 0.29 }), look({ turn: [12, -17, 0] })],
};
