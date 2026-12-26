/** Icebound Fleet — The ships are still at full sail. */
import { look } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { COLLAR, FIGURE, SHOULDER, SKIRT, SLEEVE, TORSO } from '../parts/armor.js';
import { KEEPSAKE } from '../parts/keepsakes.js';
import { CHAIN, LINE, PENDANT } from '../parts/necklaces.js';

export default {
  // Hot stone on a string
  'fr2.necklace': () => [CHAIN.cord({ of: S.bluehide, line: LINE.v, knot: S.brass }), PENDANT.wired({ of: S.brass, stone: S.ruby, seed: 33 }), look({ turn: [5, -9, 1] })],

  // North in a box
  'f33.artifact': () => [KEEPSAKE.compass(), look({ turn: [15, -17, -13] })],

  // Coat for the day it thaws
  'b.admiralHoar': () => [FIGURE.broad([TORSO.cloak({ of: S.blue, lining: S.bluehide, clasp: S.amber }), SLEEVE.bell({ of: S.blue, edge: S.brass }), SHOULDER.fur({ of: S.ivory, seed: 33 }), COLLAR.chain({ of: S.brass, medal: S.amber }), SKIRT.tails({ of: S.ivory, edge: S.brass })]), look({ turn: [9, -10, 1] })],
};
