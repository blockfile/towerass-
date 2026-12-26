/** The Last Lamp — If it goes out, there was never a Tower. */
import { at } from '../../src/three/forge/bits.js';
import { look, pair } from '../../src/three/forge/frame.js';
import { S, glow } from '../../src/three/forge/stuff.js';
import { BOOT, SOLE, SPUR } from '../parts/boots.js';
import { CHARM } from '../parts/charms.js';
import { CUFF, GLOVE } from '../parts/gloves.js';
import { CHAIN, LINE, PENDANT } from '../parts/necklaces.js';
import { BAND, SETTING, ringOf } from '../parts/rings.js';

export default {
  // Wick trimmers
  'f96.gloves': () => pair([GLOVE.pincer({ of: S.gunmetal, teeth: S.blackgold }), CUFF.folded({ of: S.redhide, inside: S.blackgold, button: S.amber })], undefined, { pose: 'spread' }),

  // Where you last stood
  'un2.boots': () => pair([BOOT.bucket({ of: S.blackhide, metal: S.gold, inside: S.blackgold }), SOLE.hobnails({ of: S.hide, nail: S.gold }), SPUR.wound({ of: S.redhide })], undefined, { pose: 'stand' }),

  // The lamp keeper’s band
  'f96.ring': () => [ringOf({ band: BAND.double({ of: S.gold, bars: S.gold }), top: SETTING.bare(CHARM.lantern({ of: S.gold, light: glow('#ffd05a', 1.3) }), 0.73, { foot: S.gold }) }), look({ turn: [16, -22, 9] })],

  // A coal against the heart
  'f96.necklace': () => [CHAIN.links({ of: S.gold, line: LINE.heart }), PENDANT.wired({ of: S.gold, stone: S.ruby, seed: 96 }), look({ turn: [13, -12, -1] })],

  // Oil for one more night
  'f96.artifact': () => [CHARM.vial({ of: S.honey, ring: S.gold }), look({ turn: [13, -15, -21] })],

  // Hands around the last light
  'b.lastFlame': () => pair([GLOVE.gauntlet({ of: S.gold, trim: S.gold, under: S.redhide, pose: 'grip' }), CUFF.trumpet({ of: S.redhide, edge: S.gold, tassel: S.amber }), at(CHARM.sun({ of: S.gold, face: S.amber }), { p: [0, 0.19, -0.16], s: 0.29 })], undefined, { pose: 'crossed' }),
};
