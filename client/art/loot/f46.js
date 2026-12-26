/** The Unfinished Star — Someone left the lid off. */
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { BOOT, SOLE, SPUR } from '../parts/boots.js';
import { CHARM } from '../parts/charms.js';
import { CUFF, GLOVE } from '../parts/gloves.js';
import { HELM, VISOR } from '../parts/helmets.js';
import { KEEPSAKE } from '../parts/keepsakes.js';

export default {
  // Welder’s nightcap
  'f46.helmet': () => [HELM.hood({ of: S.iron, lining: S.purple, trim: S.brass }), VISOR.goggles({ of: S.brass, pane: S.amber, strap: S.purple }), look({ turn: [9, -30, -3] })],

  // Gloves for handling dawn
  'f46.gloves': () => pair([GLOVE.gauntlet({ of: S.redhide, trim: S.brass, under: S.purple, pose: 'fist' }), CUFF.flared({ of: S.purple, trim: S.brass })], undefined, { pose: 'spread' }),

  // Star tender’s spats
  'f46.boots': () => pair([BOOT.laced({ of: S.blackhide, lace: S.gold, tongue: S.purple }), SOLE.hobnails({ of: S.hide, nail: S.brass }), SPUR.toecap({ of: S.brass, spike: 0.12 })], undefined, { pose: 'step' }),

  // Wish in progress
  'ce2.artifact': () => [CHARM.star({ of: S.amber }), look({ turn: [15, -17, -18] })],

  // The lid of the star
  'b.stoker': () => [KEEPSAKE.starLid(), look({ turn: [15, -17, -18] })],
};
