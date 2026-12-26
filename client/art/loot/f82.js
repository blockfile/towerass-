/** The Red Silence — Nothing here has ever made a sound. Do not be first. */
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { BOOT, SOLE, SPUR } from '../parts/boots.js';
import { CHARM } from '../parts/charms.js';
import { CUFF, GLOVE } from '../parts/gloves.js';
import { KEEPSAKE } from '../parts/keepsakes.js';
import { CHAIN, LINE, hang } from '../parts/necklaces.js';
import { BAND, SETTING, ringOf } from '../parts/rings.js';

export default {
  // Velvet hush
  'f82.gloves': () => pair([GLOVE.evening({ of: S.red, pose: 'easy', button: S.rose, lace: S.ruby }), CUFF.rolled({ of: S.red, band: S.gold })], undefined, { pose: 'crossed' }),

  // The unspoken step
  'f82.boots': () => pair([BOOT.stocking({ of: S.redhide, heel: S.gold, stripe: S.red }), SOLE.flat({ of: S.hide }), SPUR.laces({ of: S.gold })], undefined, { pose: 'step' }),

  // The mute ruby
  'f82.ring': () => [ringOf({ band: BAND.round({ of: S.blackgold }), top: SETTING.claw({ of: S.gold, gem: S.rose }) }), look({ turn: [15, -27, 4] })],

  // A bell without a tongue
  'f82.necklace': () => [CHAIN.ribbon({ of: S.red, line: LINE.v }), hang(CHARM.bell({ of: S.red, band: S.gold }), { of: S.gold, size: 1.06 }), look({ turn: [10, -13, -2] })],

  // A held note
  'f82.artifact': () => [KEEPSAKE.music(), look({ turn: [12, -14, 6] })],

  // Footsteps, removed
  'b.hush': () => pair([BOOT.rags({ of: S.rose, second: S.ruby, string: S.gold }), SOLE.flat({ of: S.hide }), SPUR.wings({ of: S.ruby })], undefined, { pose: 'heels' }),
};
