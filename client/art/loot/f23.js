/** The Choir Below — They sang so the city would know which way was up. */
import { at } from '../../src/three/forge/bits.js';
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { COLLAR, FIGURE, SHOULDER, SKIRT, SLEEVE, TORSO } from '../parts/armor.js';
import { BOOT, SOLE, SPUR } from '../parts/boots.js';
import { CHARM } from '../parts/charms.js';

export default {
  // Lead soles for the soloist
  'f23.boots': () => pair([BOOT.greave({ of: S.iron, trim: S.copper, under: S.blue }), SOLE.thick({ of: S.hide }), SPUR.shield({ of: S.copper, mark: CHARM.star({ of: S.sapphire }) })], undefined, { pose: 'step' }),

  // Vestment of held breath
  'b.cantor': () => [FIGURE.bell([TORSO.robe({ of: S.pearl, edge: S.copper, belt: S.copper }), SLEEVE.bell({ of: S.pearl, edge: S.copper }), SHOULDER.puffed({ of: S.pearl, stripe: S.blue }), COLLAR.ruff({ of: S.pearl }), SKIRT.tails({ of: S.pearl, edge: S.copper }), at(CHARM.shell({ of: S.shell, pearl: S.pearl }), { p: [0, 0.04, 0.48], s: 0.49 })]), look({ turn: [9, 16, 1] })],
};
