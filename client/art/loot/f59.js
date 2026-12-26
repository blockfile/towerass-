/** The Executioner’s Garden — Roses. Very well fed. */
import { look } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { CHARM } from '../parts/charms.js';
import { CHAIN, LINE, PENDANT, hang } from '../parts/necklaces.js';
import { BAND, SETTING, ringOf } from '../parts/rings.js';

export default {
  // The last rose
  'f59.ring': () => [ringOf({ band: BAND.thorn({ of: S.greenhide, thorn: S.red }), top: SETTING.bloom({ of: S.ruby, gem: S.rose, n: 9 }) }), look({ turn: [18, -23, 8] })],

  // Medal for surviving
  'ki2.necklace': () => [CHAIN.ribbon({ of: S.red, line: LINE.v }), PENDANT.medal({ of: S.gold, face: S.bronze, mark: CHARM.skull(), ribbon: S.red }), look({ turn: [9, -20, 1] })],

  // An apology to your neck
  'b.headsman': () => [CHAIN.plates({ of: S.gold, line: LINE.heap, gem: S.rose }), hang(CHARM.heart({ of: S.rose, frame: S.gold }), { of: S.gold, size: 1.26 }), look({ turn: [9, -20, 1] })],
};
