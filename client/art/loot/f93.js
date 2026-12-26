/** The Choir Unnumbered — They know your name and are trying others. */
import { at } from '../../src/three/forge/bits.js';
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { BOOT, SOLE, SPUR } from '../parts/boots.js';
import { CHARM } from '../parts/charms.js';
import { CREST, HELM, VISOR } from '../parts/helmets.js';

export default {
  // Choir master’s mask
  'f93.helmet': () => [HELM.mask({ of: S.pearl, paint: S.purple, eyes: '#8affee' }), at(CREST.plume({ of: S.purple, base: S.silver }), { p: [0, -0.29, 0.61] }), VISOR.veil({ of: S.purple, hem: S.silver }), look({ turn: [11, 29, 0] })],

  // Shoes for keeping time
  'f93.boots': () => pair([BOOT.heeled({ of: S.violet, heel: S.silver, bow: S.violet }), SOLE.heel({ of: S.hide }), SPUR.bells({ of: S.silver, cord: S.purple })], undefined, { pose: 'step' }),

  // Room in here for all of us
  'b.legion': () => [HELM.great({ of: S.amethyst, trim: S.silver, eyes: '#8affee' }), CREST.crystals({ of: S.aqua, n: 9 }), at(CHARM.eye({ iris: S.aqua, lid: S.silver, white: S.ivory }), { p: [0, 0.23, 0.71], s: 0.29 }), look({ turn: [11, 29, 0] })],
};
