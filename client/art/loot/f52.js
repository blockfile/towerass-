/** Hall of Petitions — Forty thousand requests. One stamp. */
import { at } from '../../src/three/forge/bits.js';
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { COLLAR, FIGURE, SHOULDER, SKIRT, SLEEVE, TORSO } from '../parts/armor.js';
import { CHARM } from '../parts/charms.js';
import { CUFF, GLOVE } from '../parts/gloves.js';
import { KEEPSAKE } from '../parts/keepsakes.js';
import { BAND, SETTING, ringOf } from '../parts/rings.js';

export default {
  // Clerk’s parade uniform
  'f52.armor': () => [FIGURE.broad([TORSO.coat({ of: S.blued, under: S.blue, button: S.brass, lining: S.blue }), SLEEVE.long({ of: S.blued, cuff: S.brass }), SHOULDER.epaulette({ of: S.brass, fringe: S.redhide }), COLLAR.chain({ of: S.brass, medal: S.amber }), SKIRT.belt({ of: S.blue, buckle: S.brass })]), look({ turn: [8, -13, 0] })],

  // Stamping gloves
  'f52.gloves': () => pair([GLOVE.gauntlet({ of: S.redhide, trim: S.brass, under: S.blue, pose: 'fist' }), CUFF.bracer({ of: S.blue, trim: S.brass })], undefined, { pose: 'crossed' }),

  // Ring to be kissed
  'ki2.ring': () => [ringOf({ band: BAND.round({ of: S.gold }), top: SETTING.oval({ of: S.brass, gem: S.amber, beads: S.redhide }) }), look({ turn: [11, -35, 10] })],

  // Permission to ask
  'f52.artifact': () => [KEEPSAKE.permit(), look({ turn: [8, -10, 11] })],

  // Forty thousand refusals
  'b.stamper': () => [FIGURE.bell([TORSO.quilt({ of: S.red, second: S.redhide, button: S.brass }), SLEEVE.short({ of: S.blue, cuff: S.brass }), SHOULDER.layered({ of: S.brass, trim: S.brass }), COLLAR.ruff({ of: S.redhide }), SKIRT.fringe({ of: S.redhide }), at(CHARM.coin({ of: S.brass, face: CHARM.die({ of: S.blue }) }), { p: [0, 0.04, 0.48], s: 0.49 })]), look({ turn: [8, -13, 0] })],
};
