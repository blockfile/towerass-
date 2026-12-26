/** Throat of the Wastes — The desert breathes in. That is the wind. */
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { COLLAR, FIGURE, SHOULDER, SKIRT, SLEEVE, TORSO } from '../parts/armor.js';
import { BOOT, SOLE, SPUR } from '../parts/boots.js';
import { CHARM } from '../parts/charms.js';
import { CUFF, GLOVE } from '../parts/gloves.js';
import { CREST, HELM, VISOR } from '../parts/helmets.js';
import { BAND, SETTING, ringOf } from '../parts/rings.js';

export default {
  // Sand strainer
  'f20.helmet': () => [HELM.cage({ of: S.bronze, light: '#7affb0', bars: 13 }), CREST.spikes({ of: S.dark }), VISOR.veil({ of: S.redhide, hem: S.brass }), look({ turn: [10, 20, 4] })],

  // Nine prayer rugs
  'wa2.armor': () => [FIGURE.stout([TORSO.wound({ of: S.sacking, under: S.redhide, second: S.dark }), SLEEVE.bell({ of: S.sacking, edge: S.brass }), SHOULDER.epaulette({ of: S.brass, fringe: S.dark }), COLLAR.scarf({ of: S.redhide }), SKIRT.rope({ of: S.dark })]), look({ turn: [6, 13, -2] })],

  // Dune diggers
  'f20.gloves': () => pair([GLOVE.claws({ of: S.leather, pose: 'easy', claw: S.dark }), CUFF.roped({ of: S.redhide, under: S.leather })], undefined, { pose: 'spread' }),

  // Boots full of yesterday
  'f20.boots': () => pair([BOOT.rags({ of: S.tan, second: S.dark, string: S.brass }), SOLE.thick({ of: S.hide }), SPUR.laces({ of: S.brass })], undefined, { pose: 'tossed' }),

  // One breath of brass
  'f20.ring': () => [ringOf({ band: BAND.coil({ of: S.brass }), top: SETTING.bare(CHARM.drop({ of: S.brass, cap: S.brass }), 0.73, { foot: S.brass }) }), look({ turn: [18, -22, 5] })],
};
