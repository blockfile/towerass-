/** From the bits of a recipe to what a hero holds: one mesh of plain colours, one of light, and what the skills need to know. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { seeded } from '../kit.js';
import { flat } from './bits.js';
import { HELD, kindOf } from './frame.js';
import { setDetail } from './shapes.js';

const DETAIL = 0.55;
/** Metres */
const NARROW = 0.085;
const seedOf = (id) => [...id].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);

function merged(bits, paint) {
  if (!bits.length) return null;
  const g = mergeGeometries(bits.map((b) => {
    const { color } = b.g.attributes;
    paint?.(b, color);
    const part = new THREE.BufferGeometry();
    part.setAttribute('position', b.g.attributes.position);
    part.setAttribute('color', color);
    return part;
  }));
  g.computeVertexNormals();
  return g;
}
const fill = (color, c, k = 1) => { for (let i = 0; i < color.count; i++) color.setXYZ(i, c.r * k, c.g * k, c.b * k); };

/**
 * What cuts, seen from the front, as rows of [height, left, right]: `rows` its whole outline, `spine` one piece of metal from bottom to
 * top without the air between tines, jaws or twin blades.
 */
function edgeOf(bits, n = 14) {
  const [rows, spine] = [[], []];
  let [low, high] = [Infinity, -Infinity];
  for (const { g } of bits) {
    const { array } = g.attributes.position;
    for (let i = 0; i < array.length; i += 3) { low = Math.min(low, array[i + 1]); high = Math.max(high, array[i + 1]); }
  }
  for (let k = 0; k <= n; k++) {
    const y = low + ((high - low) * Math.min(Math.max(k / n, 0.004), 0.996));
    // Every triangle that this height passes through covers a stretch of it.
    const covered = [];
    for (const { g } of bits) {
      const { array: a } = g.attributes.position;
      for (let i = 0; i < a.length; i += 9) {
        const xs = [];
        for (const [p, q] of [[i, i + 3], [i + 3, i + 6], [i + 6, i]]) {
          const [y0, y1] = [a[p + 1], a[q + 1]];
          if ((y0 - y) * (y1 - y) <= 0 && y0 !== y1) xs.push(a[p] + ((a[q] - a[p]) * (y - y0)) / (y1 - y0));
        }
        if (xs.length) covered.push([Math.min(...xs), Math.max(...xs)]);
      }
    }
    if (!covered.length) continue;
    const pieces = [];
    for (const [l, r] of covered.sort((a, b) => a[0] - b[0])) {
      if (pieces.length && l <= pieces.at(-1)[1] + 1e-3) pieces.at(-1)[1] = Math.max(pieces.at(-1)[1], r);
      else pieces.push([l, r]);
    }
    rows.push([y, pieces[0][0], pieces.at(-1)[1]]);
    const before = spine.at(-1);
    // Go on where the row below was, and stay there when a jaw or a barb widens the blade.
    const near = ([l, r]) => (before ? Math.abs(Math.min(Math.max((before[1] + before[2]) / 2, l), r) - (before[1] + before[2]) / 2) : l - r);
    let [l, r] = pieces.sort((a, b) => near(a) - near(b))[0];
    const reach = before && (before[2] - before[1]) * 0.65;
    if (reach && r - l > reach * 2) {
      const middle = Math.min(Math.max((before[1] + before[2]) / 2, l), r);
      [l, r] = [Math.max(l, middle - reach), Math.min(r, middle + reach)];
    }
    spine.push([y, l, r]);
  }
  // Its light takes a fifth of this width. On a narrow edge that would be less than a pixel.
  const wider = (l, r) => Math.max(0, NARROW - (r - l)) / 2;
  return { rows, spine: spine.map(([y, l, r]) => [y, l - wider(l, r), r + wider(l, r)]) };
}

/**
 * `trim`: the colour of the rarity. For daggers `side` is 'R' or 'L'.
 * => { body, light, strings: geometries or null, orb: { geometry, at, color }, rows, spine: see edgeOf, or null, thick, collars }
 */
export function forgeForHand(id, recipe, { trim, side = 'R', draw = false } = {}) {
  setDetail(DETAIL);
  let bits;
  try {
    bits = flat(recipe({ rand: seeded(seedOf(id)) })).filter((b) => b.g && (!b.hand || b.hand === side));
  } finally {
    setDetail(1);
  }
  const { long, wide, palm } = HELD[kindOf(id)];
  const hold = new THREE.Matrix4().makeScale(wide, long, wide).multiply(new THREE.Matrix4().makeTranslation(0, -palm, 0));
  for (const b of bits) b.g.applyMatrix4(hold);

  // A stowed bow can share one baked mesh. In hand its string moves independently.
  const string = draw && bits.find((b) => b.tag === 'bowstring');
  let nock;
  if (string) {
    string.g.computeBoundingBox();
    const { min, max } = string.g.boundingBox;
    nock = [(min.x + max.x) / 2, max.y];
    bits = bits.filter((b) => b !== string);
    string.g.dispose();
  }
  const rarity = trim && new THREE.Color(trim);
  const [solid, shining, strings, orbs, edge] = [bits.filter((b) => !b.of.glow), bits.filter((b) => b.of.glow && b.tag !== 'orb' && b.tag !== 'strings'), bits.filter((b) => b.tag === 'strings'), bits.filter((b) => b.tag === 'orb' && b.of.glow), bits.filter((b) => b.tag === 'edge')];
  let orb = null;
  if (orbs.length) {
    const geometry = merged(orbs);
    geometry.computeBoundingBox();
    const at = geometry.boundingBox.getCenter(new THREE.Vector3());
    orb = { geometry: geometry.translate(-at.x, -at.y, -at.z), at: at.toArray(), color: orbs[0].of.low };
  }
  // Collars with the colour of the rarity, as [height, radius].
  const collars = bits.filter((b) => b.tag === 'trim').map((b) => {
    b.g.computeBoundingBox();
    const { min, max } = b.g.boundingBox;
    return [(min.y + max.y) / 2, (max.x - min.x) / 2];
  });
  const thick = Math.max(0.02, ...edge.flatMap((b) => { b.g.computeBoundingBox(); return b.g.boundingBox.max.z * 2; }));
  return {
    nock,
    collars,
    thick,
    body: merged(solid, (b, color) => b.tag === 'trim' && rarity && fill(color, rarity)),
    light: merged(shining, (b, color) => fill(color, new THREE.Color(b.of.low), Math.min(2.2, b.of.glow * 1.1))),
    strings: merged(strings),
    orb,
    ...(edge.length ? edgeOf(edge) : { rows: null, spine: null }),
  };
}
export const triangles = (made) => ['body', 'light', 'strings'].reduce((n, k) => n + (made[k]?.attributes.position.count ?? 0) / 3, 0) + (made.orb?.geometry.attributes.position.count ?? 0) / 3;
