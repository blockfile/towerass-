/** The Glass Queen’s Hall — Speak softly. She has cracked before. */
import { at } from '../../src/three/forge/bits.js';
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { COLLAR, FIGURE, SHOULDER, SKIRT, SLEEVE, TORSO } from '../parts/armor.js';
import { CHARM } from '../parts/charms.js';
import { CUFF, GLOVE } from '../parts/gloves.js';
import { KEEPSAKE } from '../parts/keepsakes.js';
import { CHAIN, LINE, hang } from '../parts/necklaces.js';
import { BAND, SETTING, ringOf } from '../parts/rings.js';

export default {
  // Mirror mosaic
  'f66.armor': () => [FIGURE.slim([TORSO.scales({ of: S.ice, under: S.bluehide, second: S.ice }), SLEEVE.torn({ of: S.bluehide }), SHOULDER.crystals({ of: S.ice }), COLLAR.high({ of: S.ice, edge: S.gold }), SKIRT.fringe({ of: S.ice })]), look({ turn: [7, -11, -1] })],

  // Glazier’s grip
  'f66.gloves': () => pair([GLOVE.scaled({ of: S.bright, under: S.bluehide, pose: 'easy', web: S.diamond }), CUFF.strapped({ of: S.bluehide, buckle: S.gold, strap: S.ice })], undefined, { pose: 'laid' }),

  // The first fracture
  'f66.ring': () => [ringOf({ band: BAND.split({ of: S.silver, tip: S.diamond }), top: SETTING.bare(CHARM.shards({ of: S.ice }), 0.73, { foot: S.gold }) }), look({ turn: [12, -30, 6] })],

  // The queen’s teardrop
  'f66.necklace': () => [CHAIN.pearls({ of: S.ice, second: S.diamond, line: LINE.v }), hang(CHARM.drop({ of: S.ice, cap: S.gold }), { of: S.gold, size: 1.06 }), look({ turn: [5, -12, -5] })],

  // A face in pieces
  'f66.artifact': () => [KEEPSAKE.mirror(), look({ turn: [9, -11, -24] })],

  // Held together with gold
  'b.glassQueen': () => [FIGURE.wasp([TORSO.carapace({ of: S.gold, under: S.bluehide, edge: S.gold }), SLEEVE.lames({ of: S.gold, trim: S.gold }), SHOULDER.layered({ of: S.gold, trim: S.gold }), COLLAR.gorget({ of: S.gold, trim: S.ice }), SKIRT.tassets({ of: S.gold, trim: S.gold }), at(CHARM.shards({ of: S.ice }), { p: [0, 0.04, 0.48], s: 0.49 })]), look({ turn: [7, -11, -1] })],
};
