/** Banner Field — Two armies. One banner between them. */
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { BOOT, SOLE, SPUR } from '../parts/boots.js';
import { CUFF, GLOVE } from '../parts/gloves.js';
import { CREST, HELM } from '../parts/helmets.js';
import { KEEPSAKE } from '../parts/keepsakes.js';

export default {
  // Standard bearer’s plume
  'f18.helmet': () => [HELM.morion({ of: S.brass, trim: S.bronze }), CREST.plume({ of: S.red, base: S.bronze }), look({ turn: [8, 18, 2] })],

  // Gauntlets of the losing side
  'f18.gloves': () => pair([GLOVE.gauntlet({ of: S.steel, trim: S.bronze, under: S.red, pose: 'grip' }), CUFF.strapped({ of: S.red, buckle: S.bronze, strap: S.linen })], undefined, { pose: 'crossed' }),

  // Camel-foot boots
  'wa2.boots': () => pair([BOOT.hoof({ of: S.tan, hair: S.linen, band: S.bronze, seed: 18 }), SOLE.hobnails({ of: S.hide, nail: S.bronze }), SPUR.wound({ of: S.red })], undefined, { pose: 'stand' }),

  // The last flag
  'f18.artifact': () => [KEEPSAKE.flag(), look({ turn: [13, -15, 22] })],

  // The march after the war
  'b.warlordKesh': () => pair([BOOT.greave({ of: S.blued, trim: S.bronze, under: S.red }), SOLE.thick({ of: S.hide }), SPUR.star({ of: S.bronze, strap: S.red })], undefined, { pose: 'step' }),
};
