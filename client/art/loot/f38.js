/** The Frozen Bell — It was rung once. The sound is still in there. */
import { look } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { COLLAR, FIGURE, SHOULDER, SKIRT, SLEEVE, TORSO } from '../parts/armor.js';
import { CHARM } from '../parts/charms.js';
import { KEEPSAKE } from '../parts/keepsakes.js';
import { CHAIN, LINE, hang } from '../parts/necklaces.js';
import { BAND, SETTING, ringOf } from '../parts/rings.js';

export default {
  // Ringer’s vest
  'f38.armor': () => [FIGURE.short([TORSO.jerkin({ of: S.redhide, under: S.bluehide, lace: S.gold }), SLEEVE.short({ of: S.bluehide, cuff: S.bronze }), SHOULDER.cap({ of: S.redhide, trim: S.bronze }), COLLAR.gorget({ of: S.bronze, trim: S.gold }), SKIRT.belt({ of: S.bluehide, buckle: S.bronze })]), look({ turn: [9, 15, 1] })],

  // A crack in bronze
  'f38.ring': () => [ringOf({ band: BAND.split({ of: S.copper, tip: S.ruby }), top: SETTING.bare(CHARM.bell({ of: S.copper, band: S.bronze }), 0.73, { foot: S.bronze }) }), look({ turn: [23, -21, 5] })],

  // Clapper on a cord
  'f38.necklace': () => [CHAIN.rope({ of: S.bluehide, line: LINE.loop }), hang(CHARM.drop({ of: S.brass, cap: S.bronze }), { of: S.bronze, size: 1.06 }), look({ turn: [10, -14, 6] })],

  // The second stroke
  'b.bellringer': () => [KEEPSAKE.bells(), look({ turn: [20, 22, -4] })],
};
