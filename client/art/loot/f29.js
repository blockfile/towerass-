/** The Eel Stair — A thousand steps. Some of them move. */
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { CHARM } from '../parts/charms.js';
import { CUFF, GLOVE } from '../parts/gloves.js';
import { BAND, SETTING, ringOf } from '../parts/rings.js';

export default {
  // Eel handler’s mistake
  'f29.gloves': () => pair([GLOVE.hook({ of: S.blued, cup: S.brass }), CUFF.folded({ of: S.bluehide, inside: S.verdigris, button: S.aqua })], undefined, { pose: 'laid' }),

  // The thousandth step
  'f29.ring': () => [ringOf({ band: BAND.gear({ of: S.verdigris }), top: SETTING.stepped({ of: S.brass, gem: S.aqua }) }), look({ turn: [14, -31, 5] })],

  // The step that moved
  'b.longTeeth': () => [ringOf({ band: BAND.snake({ of: S.gold, eyes: S.aqua }), top: SETTING.bare(CHARM.fish({ of: S.verdigris, fin: S.bluehide }), 0.92, { foot: S.brass }) }), look({ turn: [14, -31, 5] })],
};
