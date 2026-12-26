/** The Whisper Council — Seven chairs, one voice, no speaker. */
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { COLLAR, FIGURE, SHOULDER, SKIRT, SLEEVE, TORSO } from '../parts/armor.js';
import { BOOT, SOLE, SPUR } from '../parts/boots.js';
import { CREST, HELM } from '../parts/helmets.js';
import { KEEPSAKE } from '../parts/keepsakes.js';
import { CHAIN, LINE, hang } from '../parts/necklaces.js';

export default {
  // Cap with listening holes
  'f58.helmet': () => [HELM.cage({ of: S.black, light: '#c49aff', bars: 8 }), CREST.ears({ of: S.black, inner: S.purple }), look({ turn: [12, -26, -2] })],

  // Council robes
  'f58.armor': () => [FIGURE.stout([TORSO.robe({ of: S.purple, edge: S.gold, belt: S.gold }), SLEEVE.long({ of: S.purple, cuff: S.gold }), SHOULDER.layered({ of: S.gold, trim: S.gold }), COLLAR.high({ of: S.violet, edge: S.gold }), SKIRT.belt({ of: S.purple, buckle: S.gold })]), look({ turn: [9, -19, 1] })],

  // Soft shoes of office
  'f58.boots': () => pair([BOOT.stocking({ of: S.blackhide, heel: S.gold, stripe: S.purple }), SOLE.flat({ of: S.hide }), SPUR.laces({ of: S.gold })], undefined, { pose: 'heels' }),

  // The seventh seal
  'f58.necklace': () => [CHAIN.links({ of: S.gold, line: LINE.loop }), hang(KEEPSAKE.seal(), { of: S.gold, size: 1.06 }), look({ turn: [8, -19, 0] })],

  // Minutes of silence
  'f58.artifact': () => [KEEPSAKE.minutes(), look({ turn: [14, -16, -1] })],

  // The vote nobody cast
  'b.eighthChair': () => [KEEPSAKE.ballot(), look({ turn: [14, -16, -1] })],
};
