/** Aurora Loom — Someone weaves the lights. Someone unpicks them. */
import { look, pair } from '../../src/three/forge/frame.js';
import { S } from '../../src/three/forge/stuff.js';
import { BOOT, SOLE, SPUR } from '../parts/boots.js';
import { CREST, HELM } from '../parts/helmets.js';
import { CHAIN, LINE, PENDANT } from '../parts/necklaces.js';

export default {
  // Weaver’s headdress
  'f37.helmet': () => [HELM.turban({ of: S.blue, second: S.ice, jewel: S.emerald }), CREST.feather({ of: S.purple, quill: S.violet }), look({ turn: [9, -21, -1] })],

  // Slippers of spun light
  'f37.boots': () => pair([BOOT.curled({ of: S.purple, edge: S.violet, bell: S.violet }), SOLE.flat({ of: S.hide }), SPUR.wings({ of: S.ice })], undefined, { pose: 'heels' }),

  // Loose end of the sky
  'b.loomMother': () => [CHAIN.pearls({ of: S.ice, second: S.emerald, line: LINE.slung }), PENDANT.tassel({ of: S.aqua, cap: S.violet }), look({ turn: [9, -13, 5] })],
};
