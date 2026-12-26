/** The Pressure Halls — The walls lean in to listen. */
import { look } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { COLLAR, FIGURE, SHOULDER, SKIRT, SLEEVE, TORSO } from '../parts/armor.js';
import { CREST, HELM, VISOR } from '../parts/helmets.js';

export default {
  // The patient turtle
  'ab2.helmet': () => [HELM.dome({ of: S.verdigris, rim: S.blued }), CREST.fin({ of: S.bronze, bone: S.blued }), VISOR.grille({ of: S.blued }), look({ turn: [15, -25, -2] })],

  // Whaleskin coat
  'ab2.armor': () => [FIGURE.broad([TORSO.coat({ of: S.bluehide, under: S.greenhide, button: S.blued, lining: S.greenhide }), SLEEVE.long({ of: S.bluehide, cuff: S.blued }), SHOULDER.layered({ of: S.blued, trim: S.blued }), COLLAR.high({ of: S.bronze, edge: S.blued }), SKIRT.rope({ of: S.bronze })]), look({ turn: [6, -18, -2] })],

  // What the sea sat on
  'b.anvilhead': () => [HELM.bucket({ of: S.copper, hoop: S.blued }), VISOR.porthole({ of: S.blued, pane: '#8affee' }), look({ turn: [15, -25, -2] })],
};
