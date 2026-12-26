/** The Painted Battle — Look long enough and it is moving. */
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { BOOT, SOLE, SPUR } from '../parts/boots.js';
import { CHARM } from '../parts/charms.js';
import { CREST, HELM, VISOR } from '../parts/helmets.js';

export default {
  // Boots with painted mud
  'f63.boots': () => pair([BOOT.riding({ of: S.leather, metal: S.gold, top: S.red, strap: S.red }), SOLE.heel({ of: S.hide }), SPUR.wound({ of: S.red })], undefined, { pose: 'tossed' }),

  // The artist’s left eye
  'f63.artifact': () => [CHARM.eye({ iris: S.ruby, lid: S.gold, white: S.ivory }), look({ turn: [19, -21, 4] })],

  // A victory, repainted
  'b.brushmarshal': () => [HELM.morion({ of: S.red, trim: S.gold }), CREST.brush({ of: S.red, base: S.gold }), VISOR.wedge({ of: S.gold, trim: S.bluehide, eyes: '#ff5a6a' }), look({ turn: [8, 31, 3] })],
};
