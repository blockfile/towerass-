/** Lantern Trench — Do not follow the kind lights. */
import { look, pair } from '../../src/three/forge/frame.js';
import { S, glow } from '../../src/three/forge/stuff.js';
import { COLLAR, FIGURE, SHOULDER, SKIRT, SLEEVE, TORSO } from '../parts/armor.js';
import { CHARM } from '../parts/charms.js';
import { CUFF, GLOVE } from '../parts/gloves.js';
import { CREST, HELM, VISOR } from '../parts/helmets.js';
import { KEEPSAKE } from '../parts/keepsakes.js';
import { CHAIN, LINE, hang } from '../parts/necklaces.js';
import { BAND, SETTING, ringOf } from '../parts/rings.js';

export default {
  // Angler’s hood
  'f22.helmet': () => [HELM.hood({ of: S.blue, lining: S.bluehide, trim: S.brass }), CREST.fin({ of: S.verdigris, bone: S.brass }), VISOR.goggles({ of: S.brass, pane: S.aqua, strap: S.bluehide }), look({ turn: [12, -22, -5] })],

  // Coat of a hundred suckers
  'f22.armor': () => [FIGURE.wasp([TORSO.scales({ of: S.greenhide, under: S.bluehide, second: S.verdigris }), SLEEVE.short({ of: S.bluehide, cuff: S.brass }), SHOULDER.cap({ of: S.greenhide, trim: S.brass }), COLLAR.scarf({ of: S.bluehide }), SKIRT.belt({ of: S.bluehide, buckle: S.brass })]), look({ turn: [8, -15, 0] })],

  // Squid-grip gloves
  'ab2.gloves': () => pair([GLOVE.scaled({ of: S.violet, under: S.bluehide, pose: 'claw', web: S.aqua }), CUFF.chain({ of: S.brass })], undefined, { pose: 'spread' }),

  // A light to follow
  'f22.ring': () => [ringOf({ band: BAND.twisted({ of: S.verdigris, second: S.verdigris }), top: SETTING.bare(CHARM.lantern({ of: S.brass, light: glow('#8affee', 1.3) }), 0.73, { foot: S.brass }) }), look({ turn: [20, -24, 7] })],

  // A very small lifebuoy
  'ab2.necklace': () => [CHAIN.cord({ of: S.bluehide, line: LINE.v, knot: S.brass }), hang(KEEPSAKE.buoy(), { of: S.brass, size: 1.06 }), look({ turn: [5, -13, 3] })],

  // The kind light’s proposal
  'b.kindLight': () => [ringOf({ band: BAND.split({ of: S.gold, tip: S.aqua }), top: SETTING.held({ of: S.brass, gem: S.aqua }) }), look({ turn: [20, -24, 7] })],
};
