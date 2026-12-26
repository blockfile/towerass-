/** The Weeping Machine — It was built to feel sorry. */
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { COLLAR, FIGURE, SHOULDER, SKIRT, SLEEVE, TORSO } from '../parts/armor.js';
import { BOOT, SOLE, SPUR } from '../parts/boots.js';
import { CUFF, GLOVE } from '../parts/gloves.js';
import { HELM, VISOR } from '../parts/helmets.js';
import { KEEPSAKE } from '../parts/keepsakes.js';
import { CHAIN, LINE, hang } from '../parts/necklaces.js';

export default {
  // Machinist’s visor
  'f88.helmet': () => [HELM.sallet({ of: S.iron, trim: S.copper, eyes: '#8affee' }), VISOR.goggles({ of: S.copper, pane: S.aqua, strap: S.bluehide }), look({ turn: [15, -24, -5] })],

  // Plate of remorse
  'f88.armor': () => [FIGURE.stout([TORSO.plate({ of: S.gunmetal, trim: S.copper, under: S.bluehide }), SLEEVE.mail({ of: S.gunmetal, under: S.bluehide }), SHOULDER.spiked({ of: S.copper, thorn: S.gunmetal }), COLLAR.chain({ of: S.copper, medal: S.aqua }), SKIRT.belt({ of: S.bluehide, buckle: S.copper })]), look({ turn: [9, -17, 1] })],

  // Oil stained hands
  'f88.gloves': () => pair([GLOVE.knuckles({ of: S.blackhide, under: S.bluehide, spikes: 0.09 }), CUFF.strapped({ of: S.bluehide, buckle: S.copper, strap: S.gunmetal })], undefined, { pose: 'spread' }),

  // Ratchet heels
  'f88.boots': () => pair([BOOT.greave({ of: S.copper, trim: S.copper, under: S.bluehide }), SOLE.wheels({ of: S.copper, frame: S.gunmetal }), SPUR.star({ of: S.copper, strap: S.bluehide })], undefined, { pose: 'step' }),

  // The apology engine
  'f88.artifact': () => [KEEPSAKE.engine(), look({ turn: [18, -20, -5] })],

  // A tear, machined
  'b.sorrowEngine': () => [CHAIN.links({ of: S.copper, line: LINE.v }), hang(KEEPSAKE.machineTear(), { of: S.copper, size: 1.26 }), look({ turn: [5, -19, 4] })],
};
