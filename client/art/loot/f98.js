/** The First Voice — The word the forest kept. Now it is saying it. */
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { BOOT, SOLE, SPUR } from '../parts/boots.js';
import { CHARM } from '../parts/charms.js';
import { CREST, HELM } from '../parts/helmets.js';
import { KEEPSAKE } from '../parts/keepsakes.js';
import { CHAIN, LINE, hang } from '../parts/necklaces.js';
import { BAND, SETTING, ringOf } from '../parts/rings.js';

export default {
  'secret.echo': () => [CHAIN.pearls({ of: S.silver, second: S.aqua, line: LINE.heart }), hang(CHARM.bell({ of: S.amethyst, band: S.gold }), { of: S.silver, size: 1.13 }), look({ turn: [16, -20, 7] })],

  // The listening wood
  'f98.helmet': () => [HELM.nasal({ of: S.bark, trim: S.copper }), CREST.antlers({ of: S.birch }), look({ turn: [16, 18, 5] })],

  // First roots
  'f98.boots': () => pair([BOOT.roots({ of: S.bark, leaf: S.leaf, seed: 98 }), SOLE.flat({ of: S.hide }), SPUR.leaves({ of: S.leaf })], undefined, { pose: 'stand' }),

  // An echo in the grain
  'f98.ring': () => [ringOf({ band: BAND.vine({ of: S.oak, leaf: S.leaf, n: 6 }), top: SETTING.bare(CHARM.spiral({ of: S.oak }), 0.73, { foot: S.copper }) }), look({ turn: [18, -24, 11] })],

  // The forest’s tongue
  'f98.necklace': () => [CHAIN.vine({ of: S.bark, line: LINE.loop, leaf: S.leaf, seed: 98 }), hang(CHARM.leaf({ of: S.leaf, rib: S.copper }), { of: S.copper, size: 1.06 }), look({ turn: [15, -14, 1] })],

  // A seed that speaks
  'f98.artifact': () => [KEEPSAKE.seed(), look({ turn: [15, 17, 5] })],

  // The word before the echo
  'b.firstVoice': () => [ringOf({ band: BAND.twisted({ of: S.gold, second: S.birch }), top: SETTING.bare(CHARM.leaf({ of: S.leaf, rib: S.copper }), 0.92, { foot: S.copper }) }), look({ turn: [18, -24, 11] })],
};
