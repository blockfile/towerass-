/** The Laughing Gate — It was funny the first time. */
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { BOOT, SOLE, SPUR } from '../parts/boots.js';
import { CHARM } from '../parts/charms.js';
import { CUFF, GLOVE } from '../parts/gloves.js';
import { KEEPSAKE } from '../parts/keepsakes.js';
import { CHAIN, LINE, hang } from '../parts/necklaces.js';
import { BAND, SETTING, ringOf } from '../parts/rings.js';

export default {
  // Fool’s fingers
  'f68.gloves': () => pair([GLOVE.fingerless({ of: S.yellow, edge: S.blue, pose: 'horns' }), CUFF.trumpet({ of: S.red, edge: S.gold, tassel: S.ruby })], undefined, { pose: 'spread' }),

  // The punchline
  'f68.boots': () => pair([BOOT.curled({ of: S.red, edge: S.gold, bell: S.gold }), SOLE.flat({ of: S.hide }), SPUR.bells({ of: S.gold, cord: S.red })], undefined, { pose: 'tossed' }),

  // Band of canned laughter
  'f68.ring': () => [ringOf({ band: BAND.coil({ of: S.brass }), top: SETTING.bare(CHARM.mask({ of: S.brass, eyes: S.ink }), 0.73, { foot: S.gold }) }), look({ turn: [14, -32, 8] })],

  // A smile on a string
  'f68.necklace': () => [CHAIN.cord({ of: S.red, line: LINE.loop, knot: S.gold }), hang(CHARM.mask({ of: S.ivory, eyes: S.ink }), { of: S.gold, size: 1.06 }), look({ turn: [7, -14, -3] })],

  // The first joke
  'f68.artifact': () => [KEEPSAKE.fool(), look({ turn: [11, 13, -8] })],

  // The same joke, twice
  'b.jester': () => pair([BOOT.heeled({ of: S.blue, heel: S.gold, bow: S.blue }), SOLE.wheels({ of: S.gold, frame: S.blue }), SPUR.bells({ of: S.gold, cord: S.red })], undefined, { pose: 'step' }),
};
