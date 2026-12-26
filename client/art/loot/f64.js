/** The Dovecote — Messages in every language. All of them help. */
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { COLLAR, FIGURE, SHOULDER, SKIRT, SLEEVE, TORSO } from '../parts/armor.js';
import { CHARM } from '../parts/charms.js';
import { CUFF, GLOVE } from '../parts/gloves.js';
import { CREST, HELM } from '../parts/helmets.js';
import { KEEPSAKE } from '../parts/keepsakes.js';
import { CHAIN, LINE, hang } from '../parts/necklaces.js';
import { BAND, SETTING, ringOf } from '../parts/rings.js';

export default {
  // Postmaster’s cap
  'f64.helmet': () => [HELM.sallet({ of: S.blued, trim: S.gold }), CREST.wings({ of: S.ivory }), look({ turn: [9, -16, 4] })],

  // Featherweight mail
  'f64.armor': () => [FIGURE.wasp([TORSO.plumed({ of: S.pearl, second: S.ivory, seed: 64 }), SLEEVE.mail({ of: S.ivory, under: S.blue }), SHOULDER.leaves({ of: S.ivory }), COLLAR.scarf({ of: S.blue }), SKIRT.belt({ of: S.blue, buckle: S.gold })]), look({ turn: [10, -9, 2] })],

  // Dove handler’s cuffs
  'f64.gloves': () => pair([GLOVE.fingerless({ of: S.linen, edge: S.ivory, pose: 'easy' }), CUFF.bracer({ of: S.blue, trim: S.gold })], undefined, { pose: 'spread' }),

  // Seal of safe passage
  'f64.ring': () => [ringOf({ band: BAND.flat({ of: S.gold, edge: S.gold }), top: SETTING.bare(CHARM.feather({ of: S.ivory, quill: S.gold }), 0.73, { foot: S.gold }) }), look({ turn: [23, -28, 4] })],

  // A letter for nobody
  'f64.necklace': () => [CHAIN.ribbon({ of: S.blue, line: LINE.v }), hang(KEEPSAKE.letter(), { of: S.gold, size: 1.06 }), look({ turn: [14, -10, 6] })],

  // Your letter, opened
  'b.feathered': () => [CHAIN.pearls({ of: S.ivory, second: S.sapphire, line: LINE.heart }), hang(KEEPSAKE.openLetter(), { of: S.gold, size: 1.26 }), look({ turn: [14, -10, 6] })],
};
