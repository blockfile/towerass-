/** Throne of Ash — The first king burned his own chair to keep warm. */
import { CHARM } from '../parts/charms.js';
import { at } from '../../src/three/forge/bits.js';
import { look, pair } from '../../src/three/forge/frame.js';
import { S, glow } from '../../src/three/forge/stuff.js';
import { BOOT, SOLE, SPUR } from '../parts/boots.js';
import { CREST, HELM } from '../parts/helmets.js';
import { KEEPSAKE } from '../parts/keepsakes.js';
import { CHAIN, LINE, hang } from '../parts/necklaces.js';

export default {
  'secret.cinder': () => [CHAIN.plates({ of: S.gunmetal, gem: S.ruby, line: LINE.swag }), hang(CHARM.sun({ of: S.copper, face: glow('#ff7529'), n: 13 }), { of: S.gold, size: 1.04 }), look({ turn: [15, 20, -7] })],

  // A crown of cinders
  'f60.helmet': () => [HELM.circlet({ of: S.basalt }), CREST.points({ of: S.gunmetal, n: 8, high: 0.58, tip: glow('#ff7a38') }), at(CHARM.sun({ of: S.copper, face: S.ruby }), { p: [0, 0.19, 0.74], s: 0.48 }), look({ turn: [14, 28, 0] })],

  // Ember treads
  'f60.boots': () => pair([BOOT.greave({ of: S.gunmetal, trim: S.gold, under: S.red }), SOLE.thick({ of: S.hide }), SPUR.star({ of: S.gold, strap: S.red })], undefined, { pose: 'step' }),

  // The surviving chair leg
  'f60.artifact': () => [KEEPSAKE.chairLeg(), look({ turn: [16, -18, -33] })],
};
