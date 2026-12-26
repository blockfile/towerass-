/** Comet Yard — They come home to cool. */
import { look } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { CHARM } from '../parts/charms.js';
import { BAND, SETTING, ringOf } from '../parts/rings.js';

export default {
  // Band of cooling slag
  'f45.ring': () => [ringOf({ band: BAND.stones({ of: S.basalt, wire: S.copper }), top: SETTING.claw({ of: S.copper, gem: S.ruby }) }), look({ turn: [17, -28, 3] })],

  // Still too hot to wear
  'b.coalheart': () => [ringOf({ band: BAND.thorn({ of: S.gold, thorn: S.copper }), top: SETTING.bare(CHARM.sun({ of: S.gold, face: S.ruby }), 0.92, { foot: S.copper }) }), look({ turn: [17, -28, 3] })],
};
