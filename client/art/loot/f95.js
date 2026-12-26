/** The Mirror That Won — It walked out. Guess who stayed. */
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { COLLAR, FIGURE, SHOULDER, SKIRT, SLEEVE, TORSO } from '../parts/armor.js';
import { BOOT, SOLE, SPUR } from '../parts/boots.js';
import { CREST, HELM } from '../parts/helmets.js';

export default {
  // The face that stayed
  'f95.helmet': () => [HELM.mask({ of: S.silver, paint: S.bluehide, eyes: '#ffffff' }), HELM.dome({ of: S.blued, rim: S.bright, neck: false }), CREST.fin({ of: S.blued, bone: S.bright }), look({ turn: [13, 31, 2] })],

  // Your coat, reversed
  'f95.armor': () => [FIGURE.slim([TORSO.coat({ of: S.ice, under: S.bluehide, button: S.bright, lining: S.bluehide }), SLEEVE.long({ of: S.ice, cuff: S.bright }), SHOULDER.crystals({ of: S.blued }), COLLAR.high({ of: S.blued, edge: S.bright }), SKIRT.belt({ of: S.bluehide, buckle: S.bright })]), look({ turn: [6, 24, -2] })],

  // The boots that walked out
  'b.victorious': () => pair([BOOT.sabaton({ of: S.bright, trim: S.bright }), SOLE.heel({ of: S.hide }), SPUR.laces({ of: S.bright })], undefined, { pose: 'step' }),
};
