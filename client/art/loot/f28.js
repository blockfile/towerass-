/** Kelp Cathedral — Something kneels at the altar. It is the altar. */
import { look, pair } from '../../src/three/forge/frame.js';
import { S, glow } from '../../src/three/forge/stuff.js';
import { BOOT, SOLE, SPUR } from '../parts/boots.js';
import { CHARM } from '../parts/charms.js';
import { CREST, HELM } from '../parts/helmets.js';
import { BAND, SETTING, ringOf } from '../parts/rings.js';

export default {
  // Abbot’s anemone
  'f28.helmet': () => [HELM.pointed({ of: S.coral, band: S.gold }), CREST.crystals({ of: S.amber }), look({ turn: [9, -28, 1] })],

  // Knot of kelp
  'f28.ring': () => [ringOf({ band: BAND.vine({ of: S.moss, leaf: S.leaf }), top: SETTING.bloom({ of: S.amber, gem: S.amber }) }), look({ turn: [13, -30, 4] })],

  // The altar’s offering
  'f28.artifact': () => [CHARM.candle({ of: S.wax, light: glow('#ffd05a', 1.3) }), look({ turn: [10, -12, 3] })],

  // Worn through at the knees
  'b.kelpFather': () => pair([BOOT.sandal({ of: S.greenhide, metal: S.gold, sole: S.verdigris }), SOLE.hobnails({ of: S.hide, nail: S.gold }), SPUR.leaves({ of: S.leaf })], undefined, { pose: 'stand' }),
};
