/** The Unborn Forest — Trees that have not decided to exist. */
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { COLLAR, FIGURE, SHOULDER, SKIRT, SLEEVE, TORSO } from '../parts/armor.js';
import { CHARM } from '../parts/charms.js';
import { CUFF, GLOVE } from '../parts/gloves.js';
import { CHAIN, LINE, hang } from '../parts/necklaces.js';

export default {
  // Bark yet to grow
  'f83.armor': () => [FIGURE.bell([TORSO.plumed({ of: S.bark, second: S.bark, seed: 83 }), SLEEVE.torn({ of: S.greenhide }), SHOULDER.leaves({ of: S.bark }), COLLAR.high({ of: S.bark, edge: S.copper }), SKIRT.rope({ of: S.bark })]), look({ turn: [9, 12, 1] })],

  // Roots with fingers
  'f83.gloves': () => pair([GLOVE.wicker({ of: S.bark, pose: 'claw', leaf: S.greenhide }), CUFF.roped({ of: S.greenhide, under: S.bark })], undefined, { pose: 'laid' }),

  // A yes, in bud
  'b.maybeTree': () => [CHAIN.vine({ of: S.bark, line: LINE.slung, leaf: S.leaf, seed: 83 }), hang(CHARM.acorn({ of: S.emerald, cap: S.copper }), { of: S.copper, size: 1.26 }), look({ turn: [11, -14, -1] })],
};
