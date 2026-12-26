/** The Broken Meridian — Noon happens here twice, and never together. */
import { at } from '../../src/three/forge/bits.js';
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { COLLAR, FIGURE, SHOULDER, SKIRT, SLEEVE, TORSO } from '../parts/armor.js';
import { CHARM } from '../parts/charms.js';
import { CUFF, GLOVE } from '../parts/gloves.js';
import { CREST, HELM } from '../parts/helmets.js';

export default {
  // Coat of two shadows
  'f41.armor': () => [FIGURE.slim([TORSO.cloak({ of: S.blued, lining: S.bluehide, clasp: S.amber }), SLEEVE.long({ of: S.blued, cuff: S.gold }), SHOULDER.epaulette({ of: S.gold, fringe: S.violet }), COLLAR.chain({ of: S.gold, medal: S.amber }), SKIRT.tails({ of: S.violet, edge: S.gold })]), look({ turn: [7, 18, -1] })],

  // Sundial gloves
  'f41.gloves': () => pair([GLOVE.gauntlet({ of: S.brass, trim: S.gold, under: S.bluehide, pose: 'point' }), CUFF.bracer({ of: S.bluehide, trim: S.gold })], undefined, { pose: 'laid' }),

  // A hat for the second noon
  'b.noonday': () => [HELM.great({ of: S.gold, trim: S.gold, eyes: '#ffd05a' }), CREST.halo({ color: '#ffd05a' }), at(CHARM.sun({ of: S.gold, face: S.amber }), { p: [0, 0.23, 0.71], s: 0.29 }), look({ turn: [13, 25, 3] })],
};
