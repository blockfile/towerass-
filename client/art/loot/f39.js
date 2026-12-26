/** Shiverglass Peak — The summit of a mountain inside a tower. */
import { at } from '../../src/three/forge/bits.js';
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { COLLAR, FIGURE, SHOULDER, SKIRT, SLEEVE, TORSO } from '../parts/armor.js';
import { CHARM } from '../parts/charms.js';
import { CUFF, GLOVE } from '../parts/gloves.js';
import { CREST, HELM, VISOR } from '../parts/helmets.js';

export default {
  // Climber’s crown
  'f39.helmet': () => [HELM.kettle({ of: S.iron, rim: S.silver }), CREST.crystals({ of: S.sapphire, n: 6 }), VISOR.goggles({ of: S.silver, pane: S.sapphire, strap: S.bluehide }), look({ turn: [11, 23, 1] })],

  // Coat of a thousand cuts
  'f39.armor': () => [FIGURE.wasp([TORSO.carapace({ of: S.ice, under: S.bluehide, edge: S.silver }), SLEEVE.torn({ of: S.bluehide }), SHOULDER.spiked({ of: S.silver, thorn: S.diamond }), COLLAR.high({ of: S.diamond, edge: S.silver }), SKIRT.fringe({ of: S.diamond })]), look({ turn: [10, -16, 2] })],

  // Scratches on the ceiling
  'b.skyrend': () => pair([GLOVE.claws({ of: S.ice, pose: 'claw', claw: S.diamond }), CUFF.spiked({ of: S.silver, thorn: S.diamond }), at(CHARM.shards({ of: S.diamond }), { p: [0, 0.19, -0.16], s: 0.29 })], undefined, { pose: 'spread' }),
};
