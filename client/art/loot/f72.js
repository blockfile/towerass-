/** The Sealed Archive — Everything that did not happen is written here. */
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { COLLAR, FIGURE, SHOULDER, SKIRT, SLEEVE, TORSO } from '../parts/armor.js';
import { BOOT, SOLE, SPUR } from '../parts/boots.js';
import { CHARM } from '../parts/charms.js';
import { HELM, VISOR } from '../parts/helmets.js';
import { CHAIN, LINE, hang } from '../parts/necklaces.js';
import { BAND, SETTING, ringOf } from '../parts/rings.js';

export default {
  // Librarian’s blindfold
  'f72.helmet': () => [HELM.hood({ of: S.violet, lining: S.black, trim: S.gold, eyes: '#ffa451' }), VISOR.veil({ of: S.purple, hem: S.gold }), look({ turn: [8, 24, 1] })],

  // Catalogue of omissions
  'f72.armor': () => [FIGURE.slim([TORSO.coat({ of: S.blue, under: S.black, button: S.gold, lining: S.black }), SLEEVE.long({ of: S.blue, cuff: S.gold }), SHOULDER.epaulette({ of: S.gold, fringe: S.paper }), COLLAR.high({ of: S.paper, edge: S.gold }), SKIRT.tails({ of: S.paper, edge: S.gold })]), look({ turn: [8, -17, 0] })],

  // Quiet in the stacks
  'f72.boots': () => pair([BOOT.stocking({ of: S.blackhide, heel: S.gold, stripe: S.black }), SOLE.flat({ of: S.hide }), SPUR.wound({ of: S.violet })], undefined, { pose: 'step' }),

  // Key to the unwritten
  'f72.necklace': () => [CHAIN.rope({ of: S.black, line: LINE.v }), hang(CHARM.key({ of: S.gold }), { of: S.gold, size: 1.06 }), look({ turn: [11, -18, 1] })],

  // An empty volume
  'f72.artifact': () => [CHARM.book({ of: S.black, clasp: S.gold, pages: S.paper }), look({ turn: [15, -17, -4] })],

  // The wedding that never happened
  'b.archivist': () => [ringOf({ band: BAND.double({ of: S.gold, bars: S.gold }), top: SETTING.bare(CHARM.heart({ of: S.violet, frame: S.gold }), 0.92, { foot: S.gold }) }), look({ turn: [18, -36, 3] })],
};
