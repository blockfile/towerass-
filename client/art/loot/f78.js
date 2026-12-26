/** The Teeth of the Hour — Time has a mouth. This is it. */
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { COLLAR, FIGURE, SHOULDER, SKIRT, SLEEVE, TORSO } from '../parts/armor.js';
import { CHARM } from '../parts/charms.js';
import { CUFF, GLOVE } from '../parts/gloves.js';
import { CREST, HELM, VISOR } from '../parts/helmets.js';
import { CHAIN, LINE, hang } from '../parts/necklaces.js';
import { BAND, SETTING, ringOf } from '../parts/rings.js';

export default {
  // Hat of the hour
  'f78.helmet': () => [HELM.great({ of: S.gunmetal, trim: S.gold }), CREST.spikes({ of: S.ivory, n: 12 }), VISOR.grille({ of: S.gold }), look({ turn: [14, 30, -4] })],

  // Minute mail
  'f78.armor': () => [FIGURE.broad([TORSO.mail({ of: S.iron, under: S.blackhide }), SLEEVE.short({ of: S.blackhide, cuff: S.gold }), SHOULDER.spiked({ of: S.gold, thorn: S.ivory }), COLLAR.chain({ of: S.gold, medal: S.ruby }), SKIRT.fringe({ of: S.ivory })]), look({ turn: [9, -23, 1] })],

  // Time keeper’s claws
  'f78.gloves': () => pair([GLOVE.claws({ of: S.bone, pose: 'grip', claw: S.ivory }), CUFF.bracer({ of: S.blackhide, trim: S.gold })], undefined, { pose: 'crossed' }),

  // Sixty little bites
  'f78.ring': () => [ringOf({ band: BAND.gear({ of: S.ivory, n: 12 }), top: SETTING.bare(CHARM.tooth({ of: S.ivory, cap: S.gold }), 0.73, { foot: S.gold }) }), look({ turn: [11, -23, 9] })],

  // The hour’s first tooth
  'f78.necklace': () => [CHAIN.teeth({ of: S.ivory, line: LINE.loop, cord: S.blackhide }), hang(CHARM.tooth({ of: S.ivory, cap: S.gold }), { of: S.gold, size: 1.06 }), look({ turn: [6, -9, -6] })],

  // The year it took
  'b.devourHour': () => [ringOf({ band: BAND.bone({ of: S.gold, tie: S.blackhide, n: 12 }), top: SETTING.bare(CHARM.hourglass({ of: S.gold, sand: S.ruby }), 0.92, { foot: S.gold }) }), look({ turn: [11, -23, 9] })],
};
