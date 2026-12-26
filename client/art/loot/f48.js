/** The Falling Stair — You climb. It descends. You climb. */
import { at } from '../../src/three/forge/bits.js';
import { look } from '../../src/three/forge/frame.js';
import { S, glow } from '../../src/three/forge/stuff.js';
import { COLLAR, FIGURE, SHOULDER, SKIRT, SLEEVE, TORSO } from '../parts/armor.js';
import { CHARM } from '../parts/charms.js';
import { CREST, HELM } from '../parts/helmets.js';
import { BAND, SETTING, ringOf } from '../parts/rings.js';

export default {
  // Hard hat for heaven
  'f48.helmet': () => [HELM.kettle({ of: S.brass, rim: S.gold }), CREST.comb({ of: S.steel }), look({ turn: [11, 16, -1] })],

  // The climbing habit
  'f48.armor': () => [FIGURE.slim([TORSO.robe({ of: S.blue, edge: S.gold, belt: S.gold }), SLEEVE.short({ of: S.bluehide, cuff: S.gold }), SHOULDER.cap({ of: S.blue, trim: S.gold }), COLLAR.high({ of: S.steel, edge: S.gold }), SKIRT.rope({ of: S.steel })]), look({ turn: [9, -9, 1] })],

  // One more flight
  'f48.ring': () => [ringOf({ band: BAND.cornered({ of: S.silver, n: 8 }), top: SETTING.stepped({ of: S.gold, gem: S.sapphire }) }), look({ turn: [20, -31, 6] })],

  // The stair, shed
  'b.stairWyrm': () => [FIGURE.broad([TORSO.bands({ of: S.marble, trim: S.gold, stud: S.sapphire }), SLEEVE.lames({ of: S.marble, trim: S.gold }), SHOULDER.layered({ of: S.gold, trim: S.gold }), COLLAR.gorget({ of: S.gold, trim: S.steel }), SKIRT.tassets({ of: S.marble, trim: S.gold }), at(CHARM.tower({ of: S.ivory, light: glow('#7ab4ff', 1.3), roof: S.bluehide }), { p: [0, 0.04, 0.48], s: 0.49 })]), look({ turn: [9, -9, 1] })],
};
