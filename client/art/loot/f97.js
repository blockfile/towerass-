/** The Architect’s Desk — Drawings for a hundred floors. The top one is blank. */
import { look, pair } from '../../src/three/forge/frame.js';
import { S, glow } from '../../src/three/forge/stuff.js';
import { COLLAR, FIGURE, SHOULDER, SKIRT, SLEEVE, TORSO } from '../parts/armor.js';
import { CUFF, GLOVE } from '../parts/gloves.js';

export default {
  // Apron of the architect
  'f97.armor': () => [FIGURE.broad([TORSO.jerkin({ of: S.linen, under: S.bluehide, lace: S.ivory }), SLEEVE.short({ of: S.bluehide, cuff: S.brass }), SHOULDER.layered({ of: S.brass, trim: S.brass }), COLLAR.high({ of: S.ivory, edge: S.brass }), SKIRT.belt({ of: S.bluehide, buckle: S.brass })]), look({ turn: [8, -10, 0] })],

  // Gloves for someone larger
  'un2.gloves': () => pair([GLOVE.stone({ of: S.steel, pose: 'fist', light: glow('#7ab4ff', 1.3), seed: 97 }), CUFF.bracer({ of: S.bluehide, trim: S.brass })], undefined, { pose: 'spread' }),

  // Coat, half erased
  'b.draughtsman': () => [FIGURE.slim([TORSO.cloak({ of: S.paper, lining: S.bluehide, clasp: S.sapphire }), SLEEVE.torn({ of: S.bluehide }), SHOULDER.puffed({ of: S.paper, stripe: S.bluehide }), COLLAR.chain({ of: S.brass, medal: S.sapphire }), SKIRT.tails({ of: S.ivory, edge: S.brass })]), look({ turn: [8, -10, 0] })],
};
