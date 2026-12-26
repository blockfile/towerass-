/** The Summit — You were told someone built it. You were not told why. */
import { look, pair } from '../../src/three/forge/frame.js';
import { S, glow } from '../../src/three/forge/stuff.js';
import { COLLAR, FIGURE, SHOULDER, SKIRT, SLEEVE, TORSO } from '../parts/armor.js';
import { BOOT, SOLE, SPUR } from '../parts/boots.js';
import { CHARM } from '../parts/charms.js';
import { CREST, HELM } from '../parts/helmets.js';
import { CHAIN, LINE, hang } from '../parts/necklaces.js';

export default {
  // The builder’s hat
  'f100.helmet': () => [HELM.morion({ of: S.gold, trim: S.gold }), CREST.wings({ of: S.bright }), look({ turn: [9, -20, -4] })],

  // A hundred stories
  'f100.armor': () => [FIGURE.broad([TORSO.bands({ of: S.silver, trim: S.gold, stud: S.amber }), SLEEVE.lames({ of: S.silver, trim: S.gold }), SHOULDER.epaulette({ of: S.gold, fringe: S.bright }), COLLAR.chain({ of: S.gold, medal: S.amber }), SKIRT.tassets({ of: S.silver, trim: S.gold })]), look({ turn: [6, -13, -2] })],

  // Boots with nowhere to go
  'f100.boots': () => pair([BOOT.greave({ of: S.gold, trim: S.gold, under: S.bluehide }), SOLE.thick({ of: S.hide }), SPUR.wings({ of: S.bright })], undefined, { pose: 'heels' }),

  // The reason why
  'f100.necklace': () => [CHAIN.graded({ of: S.bright, second: S.amber, line: LINE.swag }), hang(CHARM.tower({ of: S.ivory, light: glow('#ffd05a', 1.3), roof: S.bluehide }), { of: S.gold, size: 1.06 }), look({ turn: [6, -16, 3] })],
};
