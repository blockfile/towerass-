/** Throne of Thrones — Every king below this one was his footstool. */
import { look } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { KEEPSAKE } from '../parts/keepsakes.js';
import { CHAIN, LINE, hang } from '../parts/necklaces.js';

export default {
  // A crown for each king
  'f75.necklace': () => [CHAIN.plates({ of: S.gold, line: LINE.swag, gem: S.ruby }), hang(KEEPSAKE.crowns(), { of: S.gold, size: 1.06 }), look({ turn: [14, -6, 4] })],

  // The getaway coach
  'ki2.artifact': () => [KEEPSAKE.coach(), look({ turn: [14, -20, -1] })],
};
