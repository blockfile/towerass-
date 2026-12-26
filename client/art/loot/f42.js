/** Garden of Small Moons — Prune them or they drift. */
import { at } from '../../src/three/forge/bits.js';
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { COLLAR, FIGURE, SHOULDER, SKIRT, SLEEVE, TORSO } from '../parts/armor.js';
import { BOOT, SOLE, SPUR } from '../parts/boots.js';
import { CHARM } from '../parts/charms.js';
import { KEEPSAKE } from '../parts/keepsakes.js';
import { CHAIN, LINE, hang } from '../parts/necklaces.js';
import { BAND, SETTING, ringOf } from '../parts/rings.js';

export default {
  // Gardener’s clogs
  'f42.boots': () => pair([BOOT.clog({ of: S.oak, paint: S.rose }), SOLE.thick({ of: S.hide }), SPUR.leaves({ of: S.leaf, y: 0.43 })], undefined, { pose: 'step' }),

  // A planet’s spare ring
  'ce2.ring': () => [ringOf({ band: BAND.double({ of: S.violet, bars: S.gold }), top: SETTING.globe({ of: S.gold, ball: S.rose }) }), look({ turn: [14, -25, 9] })],

  // A moon on a leash
  'f42.necklace': () => [CHAIN.links({ of: S.gold, line: LINE.slung }), hang(CHARM.moon({ of: S.pearl, star: S.rose }), { of: S.gold, size: 1.06 }), look({ turn: [14, -18, -3] })],

  // The smallest harvest
  'f42.artifact': () => [KEEPSAKE.moonCrop(), look({ turn: [11, -13, 0] })],

  // Apron full of small moons
  'b.gardener': () => [FIGURE.bell([TORSO.jerkin({ of: S.green, under: S.greenhide, lace: S.pearl }), SLEEVE.short({ of: S.greenhide, cuff: S.gold }), SHOULDER.puffed({ of: S.green, stripe: S.greenhide }), COLLAR.scarf({ of: S.greenhide }), SKIRT.belt({ of: S.greenhide, buckle: S.gold }), at(CHARM.moon({ of: S.pearl, star: S.rose }), { p: [0, 0.04, 0.48], s: 0.49 })]), look({ turn: [8, -19, 0] })],
};
