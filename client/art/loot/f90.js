/** The Court of Ends — Every ending waits its turn. */
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { COLLAR, FIGURE, SHOULDER, SKIRT, SLEEVE, TORSO } from '../parts/armor.js';
import { BOOT, SOLE, SPUR } from '../parts/boots.js';
import { CHARM } from '../parts/charms.js';
import { CUFF, GLOVE } from '../parts/gloves.js';
import { BAND, SETTING, ringOf } from '../parts/rings.js';

export default {
  // Judge’s evening dress
  'f90.armor': () => [FIGURE.bell([TORSO.coat({ of: S.blued, under: S.black, button: S.gold, lining: S.black }), SLEEVE.bell({ of: S.black, edge: S.gold }), SHOULDER.puffed({ of: S.black, stripe: S.black }), COLLAR.ruff({ of: S.silver }), SKIRT.tails({ of: S.silver, edge: S.gold })]), look({ turn: [6, -19, -2] })],

  // Final gestures
  'f90.gloves': () => pair([GLOVE.bones({ of: S.silver, pose: 'blessing', tie: S.black }), CUFF.bracer({ of: S.black, trim: S.gold })], undefined, { pose: 'crossed' }),

  // Shoes for the last mile
  'f90.boots': () => pair([BOOT.riding({ of: S.blackhide, metal: S.gold, top: S.violet, strap: S.redhide }), SOLE.heel({ of: S.hide }), SPUR.wound({ of: S.steel })], undefined, { pose: 'back' }),

  // Loop with an ending
  'f90.ring': () => [ringOf({ band: BAND.snake({ of: S.gold, eyes: S.ruby }), top: SETTING.bare(CHARM.drop({ of: S.gold, cap: S.gold }), 0.73, { foot: S.gold }) }), look({ turn: [23, -35, 3] })],

  // The robe that rose for you
  'b.finalVerdict': () => [FIGURE.broad([TORSO.robe({ of: S.violet, edge: S.gold, belt: S.gold }), SLEEVE.torn({ of: S.black }), SHOULDER.crystals({ of: S.silver }), COLLAR.chain({ of: S.gold, medal: S.ruby }), SKIRT.fringe({ of: S.silver })]), look({ turn: [6, -19, -2] })],
};
