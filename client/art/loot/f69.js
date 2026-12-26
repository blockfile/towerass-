/** The Broken Dynasty — Eleven busts. Ten are smashed. */
import { at } from '../../src/three/forge/bits.js';
import { look, pair } from '../../src/three/forge/frame.js';
import { S, glow } from '../../src/three/forge/stuff.js';
import { COLLAR, FIGURE, SHOULDER, SKIRT, SLEEVE, TORSO } from '../parts/armor.js';
import { CHARM } from '../parts/charms.js';
import { CUFF, GLOVE } from '../parts/gloves.js';
import { CREST, HELM } from '../parts/helmets.js';

export default {
  // Bust of the penultimate king
  'f69.armor': () => [FIGURE.broad([TORSO.plate({ of: S.marble, trim: S.gold, under: S.redhide }), SLEEVE.short({ of: S.redhide, cuff: S.gold }), SHOULDER.cap({ of: S.marble, trim: S.gold }), COLLAR.chain({ of: S.gold, medal: S.diamond }), SKIRT.tassets({ of: S.marble, trim: S.gold })]), look({ turn: [10, -14, 2] })],

  // Stone carver’s hands
  'f69.gloves': () => pair([GLOVE.stone({ of: S.stone, pose: 'grip', light: glow('#ffffff', 1.3), seed: 69 }), CUFF.strapped({ of: S.redhide, buckle: S.gold, strap: S.marble })], undefined, { pose: 'laid' }),

  // The face they left him
  'b.eleventh': () => [HELM.mask({ of: S.marble, paint: S.redhide, eyes: '#ffffff' }), at(CREST.comb({ of: S.marble }), { p: [0, -0.16, 0.37], s: 0.82 }), at(CHARM.star({ of: S.marble }), { p: [0, 0.23, 0.71], s: 0.29 }), look({ turn: [14, 21, -2] })],
};
