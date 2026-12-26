/** The Weightless Chapel — Prayers float up. So do the pews. */
import { at } from '../../src/three/forge/bits.js';
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { COLLAR, FIGURE, SHOULDER, SKIRT, SLEEVE, TORSO } from '../parts/armor.js';
import { BOOT, SOLE, SPUR } from '../parts/boots.js';
import { CHARM } from '../parts/charms.js';
import { CREST, HELM } from '../parts/helmets.js';
import { CHAIN, LINE, hang } from '../parts/necklaces.js';

export default {
  // Halo of the unseated
  'f44.helmet': () => [HELM.circlet({ of: S.ivory, high: 0.27, inner: S.gold }), CREST.wings({ of: S.bright }), at(CREST.halo({ color: '#ffdb69' }), { p: [0, -0.37, 0] }), at(CHARM.star({ of: S.gold }), { p: [0, 0.19, 0.72], s: 0.44 }), look({ turn: [16, 28, -5] })],

  // Cloudbank coat
  'ce2.armor': () => [FIGURE.stout([TORSO.shaggy({ of: S.snow, seed: 44 }), SLEEVE.long({ of: S.snow, cuff: S.gold }), SHOULDER.fur({ of: S.bright, seed: 44 }), COLLAR.high({ of: S.bright, edge: S.gold }), SKIRT.rope({ of: S.bright })]), look({ turn: [10, 21, 2] })],

  // Pillars, cut to size
  'ce2.boots': () => pair([BOOT.block({ of: S.marble, gap: S.diamond, seed: 44 }), SOLE.flat({ of: S.hide }), SPUR.wound({ of: S.blue })], undefined, { pose: 'stand' }),

  // Anchor for a prayer
  'f44.necklace': () => [CHAIN.pearls({ of: S.bright, second: S.diamond, line: LINE.heart }), hang(CHARM.anchor({ of: S.gold, bar: S.bright }), { of: S.gold, size: 1.06 }), look({ turn: [5, -20, -1] })],

  // Slippers that never touched down
  'b.abbessNil': () => pair([BOOT.heeled({ of: S.pearl, heel: S.gold, bow: S.bright }), SOLE.heel({ of: S.hide }), SPUR.wings({ of: S.bright })], undefined, { pose: 'heels' }),
};
