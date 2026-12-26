/** The Clockwork Nursery — The toys were given one order: keep the child safe. */
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { COLLAR, FIGURE, SHOULDER, SKIRT, SLEEVE, TORSO } from '../parts/armor.js';
import { BOOT, SOLE, SPUR } from '../parts/boots.js';
import { CHARM } from '../parts/charms.js';
import { CUFF, GLOVE } from '../parts/gloves.js';
import { CREST, HELM, VISOR } from '../parts/helmets.js';
import { KEEPSAKE } from '../parts/keepsakes.js';
import { BAND, SETTING, ringOf } from '../parts/rings.js';

export default {
  // Tin soldier’s hat
  'f62.helmet': () => [HELM.kettle({ of: S.red, rim: S.brass }), CREST.brush({ of: S.redhide, base: S.brass }), VISOR.grille({ of: S.brass }), look({ turn: [16, 30, 2] })],

  // Clockwork bib
  'f62.armor': () => [FIGURE.short([TORSO.barrel({ of: S.gold, hoop: S.brass, strap: S.redhide }), SLEEVE.lames({ of: S.gold, trim: S.brass }), SHOULDER.cap({ of: S.gold, trim: S.brass }), COLLAR.chain({ of: S.brass, medal: S.amber }), SKIRT.belt({ of: S.redhide, buckle: S.brass })]), look({ turn: [8, 23, 0] })],

  // Hands of the clock
  'f62.gloves': () => pair([GLOVE.knuckles({ of: S.brass, under: S.redhide, spikes: 0.09 }), CUFF.rolled({ of: S.redhide, band: S.brass })], undefined, { pose: 'opposed' }),

  // Winding boots
  'f62.boots': () => pair([BOOT.riding({ of: S.redhide, metal: S.brass, top: S.redhide, strap: S.redhide }), SOLE.wheels({ of: S.brass, frame: S.blued }), SPUR.laces({ of: S.brass })], undefined, { pose: 'back' }),

  // Cog of the cradle
  'f62.ring': () => [ringOf({ band: BAND.gear({ of: S.copper, n: 9 }), top: SETTING.bare(CHARM.wheel({ of: S.blued, hub: S.brass }), 0.73, { foot: S.brass }) }), look({ turn: [21, -26, 11] })],

  // A lullaby, overwound
  'b.nanny': () => [KEEPSAKE.musicBox(), look({ turn: [18, 20, 3] })],
};
