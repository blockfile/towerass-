/** Throne of Rain — The roof was sold to pay for the crown. */
import { look, pair } from '../../src/three/forge/frame.js';
import { box } from '../../src/three/forge/shapes.js';
import { S } from '../../src/three/forge/stuff.js';
import { BOOT, SOLE, SPUR } from '../parts/boots.js';
import { CHARM } from '../parts/charms.js';
import { CHAIN, LINE, hang } from '../parts/necklaces.js';
import { BAND, SETTING, ringOf } from '../parts/rings.js';

export default {
  // Puddle jumpers
  'f70.boots': () => pair([BOOT.bucket({ of: S.bluehide, metal: S.silver, inside: S.gold }), SOLE.thick({ of: S.hide }), SPUR.laces({ of: S.silver })], undefined, { pose: 'step' }),

  // A hole in the roof
  'f70.ring': () => [ringOf({ band: BAND.flat({ of: S.iron, edge: S.silver }), top: SETTING.box({ of: S.silver, inside: S.aqua }) }), look({ turn: [16, -34, 10] })],

  // One royal raindrop
  'f70.necklace': () => [CHAIN.graded({ of: S.gold, second: S.aqua, line: LINE.v }), hang(CHARM.drop({ of: S.aqua, cap: S.silver }), { of: S.silver, size: 1.06 }), look({ turn: [9, -16, -1] })],
};
