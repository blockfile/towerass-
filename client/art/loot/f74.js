/** The Antechamber — Wait here. */
import { at } from '../../src/three/forge/bits.js';
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { COLLAR, FIGURE, SHOULDER, SKIRT, SLEEVE, TORSO } from '../parts/armor.js';
import { BOOT, SOLE, SPUR } from '../parts/boots.js';
import { CHARM } from '../parts/charms.js';
import { CUFF, GLOVE } from '../parts/gloves.js';
import { CREST, HELM } from '../parts/helmets.js';

export default {
  // Visitor’s good hat
  'f74.helmet': () => [HELM.pointed({ of: S.purple, band: S.gold, tilt: 14 }), CREST.feather({ of: S.redhide, quill: S.gold }), look({ turn: [10, 26, 3] })],

  // Upholstered mail
  'ki2.armor': () => [FIGURE.stout([TORSO.quilt({ of: S.red, second: S.marble, button: S.gold }), SLEEVE.mail({ of: S.marble, under: S.redhide }), SHOULDER.puffed({ of: S.red, stripe: S.redhide }), COLLAR.ruff({ of: S.marble }), SKIRT.belt({ of: S.redhide, buckle: S.gold })]), look({ turn: [10, 19, 2] })],

  // Hands folded politely
  'f74.gloves': () => pair([GLOVE.evening({ of: S.blue, pose: 'grip', button: S.ruby, lace: S.marble }), CUFF.folded({ of: S.redhide, inside: S.marble, button: S.ruby })], undefined, { pose: 'crossed' }),

  // The statue’s boots
  'ki2.boots': () => pair([BOOT.block({ of: S.marble, gap: S.ruby, seed: 74 }), SOLE.heel({ of: S.hide }), SPUR.shield({ of: S.gold, mark: CHARM.star({ of: S.ruby }) })], undefined, { pose: 'stand' }),

  // An hour to spare
  'f74.artifact': () => [CHARM.hourglass({ of: S.brass, sand: S.ruby }), look({ turn: [17, 19, 26] })],

  // Polished while waiting
  'b.chamberKnight': () => [FIGURE.slim([TORSO.plate({ of: S.bright, trim: S.gold, under: S.redhide }), SLEEVE.lames({ of: S.bright, trim: S.gold }), SHOULDER.layered({ of: S.gold, trim: S.gold }), COLLAR.gorget({ of: S.gold, trim: S.marble }), SKIRT.tassets({ of: S.bright, trim: S.gold }), at(CHARM.jewel({ of: S.ruby, frame: S.gold }), { p: [0, 0.04, 0.48], s: 0.49 })]), look({ turn: [10, 19, 2] })],
};
