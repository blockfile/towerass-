/** The Sleepless Ward — The king has not slept in two hundred years. Nor has anyone. */
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { BOOT, SOLE, SPUR } from '../parts/boots.js';
import { CHARM } from '../parts/charms.js';
import { HELM, VISOR } from '../parts/helmets.js';
import { BAND, SETTING, ringOf } from '../parts/rings.js';

export default {
  // Cap of open eyes
  'f65.helmet': () => [HELM.cage({ of: S.iron, light: '#7ab4ff', bars: 9 }), VISOR.goggles({ of: S.brass, pane: S.sapphire, strap: S.purple }), look({ turn: [10, 17, 5] })],

  // Shoes for pacing
  'f65.boots': () => pair([BOOT.curled({ of: S.blackhide, edge: S.brass, bell: S.brass }), SOLE.hobnails({ of: S.hide, nail: S.brass }), SPUR.wound({ of: S.purple })], undefined, { pose: 'step' }),

  // The eye that will not close
  'b.insomniac': () => [ringOf({ band: BAND.thorn({ of: S.gold, thorn: S.brass }), top: SETTING.bare(CHARM.eye({ iris: S.sapphire, lid: S.brass, white: S.ivory }), 0.92, { foot: S.brass }) }), look({ turn: [11, -29, 5] })],
};
