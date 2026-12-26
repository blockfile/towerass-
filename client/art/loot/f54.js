/** The Poisoned Table — Dinner is served. It is always served. */
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { BOOT, SOLE, SPUR } from '../parts/boots.js';
import { CHARM } from '../parts/charms.js';
import { CUFF, GLOVE } from '../parts/gloves.js';
import { KEEPSAKE } from '../parts/keepsakes.js';
import { CHAIN, LINE, hang } from '../parts/necklaces.js';
import { BAND, SETTING, ringOf } from '../parts/rings.js';

export default {
  // Kitchen whites
  'f54.gloves': () => pair([GLOVE.wraps({ of: S.linen, under: S.tan, tail: false, pose: 'open' }), CUFF.rolled({ of: S.greenhide, band: S.gold })], undefined, { pose: 'laid' }),

  // Slippers of the late guest
  'f54.boots': () => pair([BOOT.heeled({ of: S.purple, heel: S.gold, bow: S.pewter }), SOLE.heel({ of: S.hide }), SPUR.bells({ of: S.gold, cord: S.greenhide })], undefined, { pose: 'step' }),

  // The last olive
  'f54.ring': () => [ringOf({ band: BAND.split({ of: S.gold, tip: S.emerald }), top: SETTING.cup({ of: S.gold, ball: S.emerald }) }), look({ turn: [13, -37, 3] })],

  // A drop of antidote
  'f54.necklace': () => [CHAIN.links({ of: S.gold, line: LINE.heart }), hang(CHARM.drop({ of: S.emerald, cap: S.gold }), { of: S.gold, size: 1.06 }), look({ turn: [15, -15, -4] })],

  // One clean cup
  'f54.artifact': () => [KEEPSAKE.cup({ of: S.pewter }), look({ turn: [25, -12, -5] })],

  // The taster’s last course
  'b.taster': () => [ringOf({ band: BAND.beads({ of: S.gold, second: S.pewter }), top: SETTING.bare(CHARM.skull({ of: S.ivory, eyes: S.ink }), 0.92, { foot: S.gold }) }), look({ turn: [13, -37, 3] })],
};
