/** The Long Carpet — Red for a reason. */
import { look } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { CREST, HELM } from '../parts/helmets.js';
import { KEEPSAKE } from '../parts/keepsakes.js';

export default {
  // Powdered wig of state
  'ki2.helmet': () => [HELM.turban({ of: S.fur, second: S.ivory, jewel: S.ruby }), CREST.comb({ of: S.ivory }), look({ turn: [14, 19, 2] })],

  // Black-edged invitation
  'b.chamberlain': () => [KEEPSAKE.invitation(), look({ turn: [20, -22, 17] })],
};
