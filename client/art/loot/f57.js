/** Hedge of Heirs — The maze is older than the crown. */
import { at } from '../../src/three/forge/bits.js';
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { COLLAR, FIGURE, SHOULDER, SKIRT, SLEEVE, TORSO } from '../parts/armor.js';
import { CHARM } from '../parts/charms.js';
import { CUFF, GLOVE } from '../parts/gloves.js';
import { BAND, SETTING, ringOf } from '../parts/rings.js';

export default {
  // Gloves for slapping dukes
  'ki2.gloves': () => pair([GLOVE.evening({ of: S.linen, pose: 'open', button: S.emerald, lace: S.linen }), CUFF.flared({ of: S.greenhide, trim: S.gold })], undefined, { pose: 'laid' }),

  // Ring of the next in line
  'f57.ring': () => [ringOf({ band: BAND.vine({ of: S.verdigris, leaf: S.leaf }), top: SETTING.crown({ of: S.gold, gem: S.emerald }) }), look({ turn: [16, -21, 6] })],

  // Christening gown, let out
  'b.greenPrince': () => [FIGURE.bell([TORSO.robe({ of: S.ivory, edge: S.gold, belt: S.gold }), SLEEVE.bell({ of: S.ivory, edge: S.gold }), SHOULDER.puffed({ of: S.ivory, stripe: S.greenhide }), COLLAR.ruff({ of: S.linen }), SKIRT.tails({ of: S.linen, edge: S.gold }), at(CHARM.flower({ of: S.ivory, heart: S.emerald }), { p: [0, 0.04, 0.48], s: 0.49 })]), look({ turn: [8, -18, 0] })],
};
