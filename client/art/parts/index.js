/** The library as pictures: every part by itself, or on something that shows where it goes. `npm run art -- parts/BLADE --sheet blades.png --dry` */
import { BLADE, GRIP, GUARD, KNIFE, POMMEL, sword } from '../../src/three/forge/blades.js';
import { at, bit, under } from '../../src/three/forge/bits.js';
import { look, pair } from '../../src/three/forge/frame.js';
import { BODY, NECK, PEGBOX, lute } from '../../src/three/forge/lutes.js';
import { HANDLE, MACE, mace } from '../../src/three/forge/maces.js';
import { cyl } from '../../src/three/forge/shapes.js';
import { HEAD, SHAFT, staff } from '../../src/three/forge/staffs.js';
import { S } from '../../src/three/forge/stuff.js';
import { COLLAR, FIGURE, HEM, SHOULDER, SKIRT, SLEEVE, TORSO } from './armor.js';
import { BOOT, SOLE, SPUR } from './boots.js';
import { CHARM } from './charms.js';
import { CUFF, GLOVE } from './gloves.js';
import { CREST, HELM, VISOR } from './helmets.js';
import { CHAIN, LINE, PENDANT, hang } from './necklaces.js';
import { BAND, SETTING, ringOf } from './rings.js';

const chest = { turn: [6, -18, 0], fill: 0.92 };
const up = { lean: -45, roll: 26 };
const rod = () => bit(cyl(0.05, 0.05, 0.5, 8), S.dark, { p: [0, -0.2, 0] });
const SHELVES = {
  BLADE: [BLADE, (f) => [sword({ blade: f(), guard: GUARD.collar({ of: S.iron }), grip: GRIP.plain({ of: S.dark }) }), look(up)]],
  GUARD: [GUARD, (f) => [f(), rod(), look({ lean: 0, roll: 24, tilt: 14 })]],
  GRIP: [GRIP, (f) => [f(), look({ lean: 0, roll: 20 })]],
  POMMEL: [POMMEL, (f) => [f(), at(rod(), { p: [0, 0.4, 0] }), look({ lean: 0, roll: 20 })]],
  KNIFE: [KNIFE, (f) => [f(), look(up)]],
  HEAD: [HEAD, (f) => [staff({ head: f(), shaft: SHAFT.straight({ fit: null }) }), look({ lean: -30, roll: 18 })]],
  SHAFT: [SHAFT, (f) => [f(), look(up)]],
  MACE: [MACE, (f) => [mace({ head: f(), handle: HANDLE.wood() }), look({ lean: -32, roll: 14, tilt: 6 })]],
  HANDLE: [HANDLE, (f) => [f(), look(up)]],
  BODY: [BODY, (f) => [lute({ body: f() }), look({ lean: -40, roll: -30 })]],
  NECK: [NECK, (f) => [f(), look({ ...up, roll: -30 })]],
  TORSO: [TORSO, (f) => [f(), look(chest)]],
  SHOULDER: [SHOULDER, (f) => [TORSO.jerkin({ of: S.hide }), f(), look(chest)]],
  COLLAR: [COLLAR, (f) => [TORSO.jerkin({ of: S.hide }), f(), look(chest)]],
  SKIRT: [SKIRT, (f) => [TORSO.jerkin({ of: S.hide }), f(), look(chest)]],
  SLEEVE: [SLEEVE, (f) => [TORSO.jerkin({ of: S.hide }), f(), look(chest)]],
  FIGURE: [FIGURE, (f) => [f([TORSO.plate(), SKIRT.tails()]), look(chest)]],
  HEM: [HEM, (f, name) => [under([TORSO.robe()], HEM[name], true), look(chest)]],
  GLOVE: [GLOVE, (f) => [f(), look({ turn: [12, 196, 14] })]],
  CUFF: [CUFF, (f) => [GLOVE.knuckles({ under: S.hide, spikes: 0 }), f(), look({ turn: [12, 196, 14] })]],
  BOOT: [BOOT, (f) => pair(f(), undefined, { pose: 'stand' })],
  SOLE: [SOLE, (f) => [BOOT.laced({ of: S.hide }), f(), look({ turn: [16, -66, 0] })]],
  SPUR: [SPUR, (f) => [BOOT.riding({ of: S.hide }), f(), look({ turn: [16, -66, 0] })]],
  CHARM: [CHARM, (f) => [f(), look({ turn: [6, -18, 0] })]],
  BAND: [BAND, (f) => [ringOf({ band: f() }), look({ turn: [18, -34, 6] })]],
  SETTING: [SETTING, (f, name) => [ringOf({ band: BAND.round(), top: name === 'bare' ? f(CHARM.mushroom()) : f() }), look({ turn: [18, -34, 6] })]],
  CHAIN: [CHAIN, (f, name) => [name === 'own' ? f(() => bit(cyl(0.1, 0.1, 0.05, 6), S.verdigris)) : f(), name !== 'torque' && hang(CHARM.jewel()), look({ turn: [6, -12, 0] })]],
  LINE: [Object.fromEntries(Object.entries(LINE).map(([k, line]) => [k, () => CHAIN.links({ line })])), (f) => [f(), hang(CHARM.drop()), look({ turn: [6, -12, 0] })]],
  PENDANT: [PENDANT, (f) => [CHAIN.links(), f(), look({ turn: [6, -12, 0] })]],
  HELM: [HELM, (f) => [f(), look({ turn: [10, 32, -4] })]],
  CREST: [CREST, (f) => [HELM.dome({ of: S.iron, rim: S.iron, neck: false }), f(), look({ turn: [10, 32, -4] })]],
  VISOR: [VISOR, (f) => [HELM.dome({ of: S.iron, rim: S.iron }), f(), look({ turn: [10, 32, -4] })]],
  PEGBOX: [PEGBOX, (f) => [f(), look({ lean: 0, roll: -30 })]],
};
export const PARTS = Object.fromEntries(Object.entries(SHELVES).flatMap(([shelf, [parts, show]]) => Object.entries(parts).map(([name, make]) => [`${shelf}.${name}`, () => show(make, name)])));
