/** From the bits of a recipe (../src/three/forge/bits.js) to a picture: every stuff gets its surface, light becomes light. */
import * as THREE from 'three';
import { ITEM_TEMPLATES } from '@ascension/shared';
import { flat } from '../src/three/forge/bits.js';
import { kindOf } from '../src/three/forge/frame.js';
import { softNormals } from '../src/three/forge/shapes.js';
import * as kit from './kit.js';
import * as light from './light.js';

const SURFACES = Object.fromEntries(['steel', 'gold', 'bone', 'bark', 'wood', 'stone', 'leather', 'cloth', 'fur', 'moss', 'coral', 'ice', 'jewel', 'glass', 'skin'].map((k) => [k, kit[k]]));

/** One object out of a list of bits, as many meshes as it has stuffs. */
export function build(bits, stage) {
  const root = new THREE.Group();
  const kinds = new Map();
  for (const b of flat(bits)) {
    if (b.lamp) {
      const place = new THREE.Object3D();
      place.position.set(...b.lamp[0]);
      root.add(place);
      stage?.lamp(place, ...b.lamp.slice(1));
    }
    else if (b.room) root.add(unseen(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(b.room.flat(), 3))));
    else if (b.fx) {
      let o = kit.put(light[b.fx](...b.args), b.place);
      for (const m of [...(b.inside ?? [])].reverse()) {
        const outer = new THREE.Group().add(o);
        outer.applyMatrix4(m);
        o = outer;
      }
      root.add(o);
    } else if (b.of?.glow) {
      root.add(light.lit(b.g, b.of.low, b.of.glow, b.of.white), unseen(b.g));
    }
    else if (b.g) {
      if (!SURFACES[b.of.m]) throw new Error(`There is no surface "${b.of.m}".`);
      const key = b.of.m + JSON.stringify(b.of.o ?? {});
      if (!kinds.has(key)) kinds.set(key, { of: b.of, parts: [] });
      kinds.get(key).parts.push(softNormals(b.g));
    }
  }
  for (const { of, parts } of kinds.values()) root.add(kit.solid(parts, SURFACES[of.m](of.o)));
  return root;
}
/** Light is not measured when a picture is framed; this is. */
const unseen = (geometry) => Object.assign(new THREE.Mesh(geometry), { visible: false });

/** Where the two daggers of a pair lie: [right, left] as place in degrees. The blade points up, the hand is near the origin. */
export const POSES = {
  cross: [{ p: [0.5, -0.5, 0.14], r: [0, 14, 42] }, { p: [-0.5, -0.5, -0.14], r: [0, -14, -42] }],
  fan: [{ p: [0.17, -0.5, 0.1], r: [0, 16, -30] }, { p: [-0.17, -0.5, -0.1], r: [0, -10, 30] }],
  hang: [{ p: [0.42, 0.5, 0.1], r: [0, 18, 194] }, { p: [-0.42, 0.5, -0.1], r: [0, 18, 166] }],
  meet: [{ p: [0.56, 0.5, 0.1], r: [0, 18, 152] }, { p: [-0.56, 0.5, -0.1], r: [0, 24, 208] }],
  side: [{ p: [0.16, -0.62, 0.12], r: [0, 24, -45] }, { p: [-0.5, -0.24, -0.12], r: [0, 24, -45] }],
  turned: [{ p: [0.62, -0.16, 0.1], r: [0, 18, 40] }, { p: [-0.62, 0.16, -0.1], r: [0, 18, 220] }],
  behind: [{ p: [-0.42, -0.52, 0.16], r: [0, 22, -45] }, { p: [0.5, -0.36, -0.22], r: [0, -16, 52] }],
  level: [{ p: [-0.5, 0.34, 0.1], r: [0, 10, -84] }, { p: [0.5, -0.34, -0.1], r: [0, 10, 96] }],
  upright: [{ p: [0.36, -0.4, 0.1], r: [0, 20, -6] }, { p: [-0.36, -0.4, -0.1], r: [0, 20, 6] }],
  // boots
  stand: [{ p: [-0.02, 0, 0.27], r: [16, -78, 0] }, { p: [0.4, 0.07, -0.26], r: [16, -52, 0] }],
  step: [{ p: [-0.36, 0, 0.3], r: [16, -74, 0] }, { p: [0.46, 0.16, -0.2], r: [16, -74, 28] }],
  back: [{ p: [-0.3, 0, 0.1], r: [14, 130, 0] }, { p: [0.3, 0.05, -0.1], r: [14, 160, 0] }],
  heels: [{ p: [-0.24, 0, 0.1], r: [14, -36, 0] }, { p: [0.24, 0, 0.1], r: [14, 36, 0] }],
  tossed: [{ p: [0.3, 0.1, -0.2], r: [16, -66, 0] }, { p: [-0.7, -0.02, 0.3], r: [10, -80, -84] }],
  hung: [{ p: [-0.1, 0.62, 0.12], r: [0, -84, 160] }, { p: [0.2, 0.74, -0.12], r: [0, -84, 196] }],
  // gloves
  spread: [{ p: [0.46, 0, 0], r: [8, 184, 16] }, { p: [-0.46, 0, 0], r: [8, 176, -16] }],
  crossed: [{ p: [-0.36, -0.3, 0.16], r: [6, 184, 40] }, { p: [0.36, -0.3, -0.16], r: [6, 176, -40] }],
  laid: [{ p: [0.12, -0.2, 0.2], r: [6, 190, 40] }, { p: [-0.26, 0.1, -0.2], r: [6, 10, 62] }],
  opposed: [{ p: [0.4, -0.5, 0.1], r: [0, 186, 6] }, { p: [-0.4, 0.5, -0.1], r: [0, 186, 186] }],
};
/** How a thing of its kind is shown if the recipe says nothing. */
const HELD_UP = { sword: { lean: -45, roll: 26 }, staff: { lean: -30, roll: 18 }, mace: { lean: -32, roll: 14, tilt: 6 }, lute: { lean: -40, roll: -30 }, helmet: { turn: [10, 32, -4] }, armor: { turn: [6, -18, 0] }, gloves: { turn: [12, 196, 14] }, boots: { turn: [16, -66, 0] }, ring: { turn: [18, -34, 6] }, necklace: { turn: [6, -12, 0] }, artifact: { turn: [12, -18, 0] } };

/** A recipe as a function for the stage. What it returns may also be an object made with the kit. */
export const pictureOf = (id, recipe) => (stage) => {
  const made = recipe(stage);
  if (made?.isObject3D) return made;
  const bits = flat(made);
  const { lean, roll, tilt, turn, pose, ...rest } = Object.assign({}, HELD_UP[kindOf(id)] ?? HELD_UP[ITEM_TEMPLATES[id]?.slot], ...bits.filter((b) => b.look).map((b) => b.look));
  stage.look(rest);
  if (pose) {
    const places = typeof pose === 'string' ? POSES[pose] : pose;
    if (!places) throw new Error(`There is no pose "${pose}". There are: ${Object.keys(POSES).join(' ')}.`);
    return kit.group(...['R', 'L'].map((side, i) => kit.put(build(bits.filter((b) => b.hand === side), stage), places[i])), build(bits.filter((b) => !b.hand && !b.look), stage));
  }
  const o = build(bits, stage);
  if (turn && lean === undefined) return kit.put(o, { r: turn });
  return lean === undefined ? o : kit.diagonal(o, { lean, roll, tilt });
};
