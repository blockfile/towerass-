/** The Mirror Lake — It shows you slightly late. */
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { COLLAR, FIGURE, SHOULDER, SKIRT, SLEEVE, TORSO } from '../parts/armor.js';
import { BOOT, SOLE, SPUR } from '../parts/boots.js';
import { CUFF, GLOVE } from '../parts/gloves.js';
import { CREST, HELM } from '../parts/helmets.js';
import { BAND, SETTING, ringOf } from '../parts/rings.js';

export default {
  // Hood of second thoughts
  'f34.helmet': () => [HELM.hood({ of: S.blue, lining: S.blue, trim: S.steel }), CREST.crystals({ of: S.diamond }), look({ turn: [15, -18, -4] })],

  // A moment behind
  'f34.armor': () => [FIGURE.slim([TORSO.plate({ of: S.silver, trim: S.steel, under: S.blue }), SLEEVE.lames({ of: S.silver, trim: S.steel }), SHOULDER.crystals({ of: S.ice }), COLLAR.high({ of: S.ice, edge: S.steel }), SKIRT.tassets({ of: S.silver, trim: S.steel })]), look({ turn: [10, -11, 2] })],

  // Ice-cutter’s gauntlets
  'fr2.gloves': () => pair([GLOVE.gauntlet({ of: S.blued, trim: S.steel, under: S.blue, pose: 'fist' }), CUFF.spiked({ of: S.steel, thorn: S.ice })], undefined, { pose: 'crossed' }),

  // Skates for still water
  'f34.boots': () => pair([BOOT.riding({ of: S.ice, metal: S.steel, top: S.blue, strap: S.blue }), SOLE.blade({ of: S.steel }), SPUR.laces({ of: S.steel })], undefined, { pose: 'stand' }),

  // The fishing hole
  'fr2.ring': () => [ringOf({ band: BAND.stones({ of: S.silver, wire: S.steel }), top: SETTING.cup({ of: S.steel, ball: S.diamond }) }), look({ turn: [19, -36, 10] })],

  // The ring on your other hand
  'b.lateSelf': () => [ringOf({ band: BAND.double({ of: S.bright, bars: S.steel }), top: SETTING.crossed({ of: S.steel, one: S.diamond, other: S.ice }) }), look({ turn: [19, -36, 10] })],
};
