/** The Armory of Vows — Each blade was sworn on. Each oath was kept. */
import { at } from '../../src/three/forge/bits.js';
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { BOOT, SOLE, SPUR } from '../parts/boots.js';
import { CHARM } from '../parts/charms.js';
import { CUFF, GLOVE } from '../parts/gloves.js';
import { CREST, HELM } from '../parts/helmets.js';
import { KEEPSAKE } from '../parts/keepsakes.js';
import { CHAIN, LINE, hang } from '../parts/necklaces.js';
import { BAND, SETTING, ringOf } from '../parts/rings.js';

export default {
  // Helm of the witness
  'f56.helmet': () => [HELM.barbute({ of: S.steel, trim: S.gold }), CREST.plume({ of: S.redhide, base: S.gold }), look({ turn: [10, 24, -4] })],

  // Boots planted firmly
  'f56.boots': () => pair([BOOT.sabaton({ of: S.iron, trim: S.gold }), SOLE.hobnails({ of: S.hide, nail: S.gold }), SPUR.shield({ of: S.gold, mark: CHARM.star({ of: S.ruby }) })], undefined, { pose: 'stand' }),

  // A binding promise
  'f56.ring': () => [ringOf({ band: BAND.twisted({ of: S.gold, second: S.blued }), top: SETTING.crossed({ of: S.gold, one: S.ruby, other: S.blued }) }), look({ turn: [15, -39, 5] })],

  // Sworn on a tooth
  'f56.necklace': () => [CHAIN.teeth({ of: S.ivory, line: LINE.v, cord: S.redhide }), hang(CHARM.tooth({ of: S.bone, cap: S.gold }), { of: S.gold, size: 1.06 }), look({ turn: [6, -17, -2] })],

  // The oath in writing
  'f56.artifact': () => [KEEPSAKE.oath(), look({ turn: [12, 14, -3] })],

  // The hand he swore with
  'b.oathkeeper': () => pair([GLOVE.gauntlet({ of: S.gold, trim: S.gold, under: S.redhide, pose: 'blessing' }), CUFF.flared({ of: S.redhide, trim: S.gold }), at(CHARM.crown({ of: S.gold, gem: S.ruby }), { p: [0, 0.19, -0.16], s: 0.29 })], undefined, { pose: 'spread' }),
};
