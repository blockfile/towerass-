/** The Inverted Sea — Look up. Hold your breath. */
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { BOOT, SOLE, SPUR } from '../parts/boots.js';
import { CREST, HELM, VISOR } from '../parts/helmets.js';

export default {
  // Diver’s upside
  'f79.helmet': () => [HELM.dome({ of: S.blued, rim: S.copper }), VISOR.porthole({ of: S.copper, pane: '#8affee' }), look({ turn: [15, -31, -3] })],

  // Boots for the ceiling
  'f79.boots': () => pair([BOOT.taloned({ of: S.verdigris, trim: S.copper, claw: S.bright }), SOLE.crampon({ of: S.copper, strap: S.bluehide }), SPUR.wound({ of: S.bluehide })], undefined, { pose: 'hung' }),

  // A hat against rising rain
  'b.overtow': () => [HELM.kettle({ of: S.aqua, rim: S.copper }), CREST.fin({ of: S.bright, bone: S.copper }), look({ turn: [15, -31, -3] })],
};
