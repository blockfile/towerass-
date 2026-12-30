/** Weapons, shields and armor colours. Rarity and region change what the player sees. */
import { attach, cone, cyl, glowMaterial, joint, lightbit, octa, part, plate, torus } from './kit.js';
import { forgedNow, isForged, loadForged } from './forge/load.js';
import { buildLute } from './lute.js';
import { lamp, lights } from './monsters/common.js';
import { FORGED, outline, seam } from './weapons.js';

export const RARITY_COLOR = { common: '#b9b0c6', uncommon: '#7fce7a', rare: '#62a8ff', epic: '#c084fc', legendary: '#ffb347' };
export const TRIM = { common: '#8a6a45', uncommon: '#6f9d5c', rare: '#5b8fd0', epic: '#9a6bd8', legendary: '#e9a640' };

/** Metal and gem colours of each region's equipment. */
export const METAL = { entrance: '#97a1b3', forest: '#8fa58c', wastes: '#c08a62', abyss: '#5f93a0', frost: '#a9c9de', celestial: '#dcd2c4', kings: '#c9a253', unknown: '#8d7fb5' };
export const GEM = { entrance: '#a58bff', forest: '#7ff0c0', wastes: '#ff9a4a', abyss: '#4ff0e0', frost: '#a0e8ff', celestial: '#fff0b8', kings: '#ffd45a', unknown: '#ff7ab0' };
const RANK = { common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 4 };

const isBright = (g) => RANK[g.rarity] >= 3 || (g.enhance ?? 0) >= 10;

/** A stone turns by itself and grows with a great skill, so it is there from the start, however late its shape comes. */
const NOTHING = () => octa(0.001);

function bowString(g, [x, y], solid, tint) {
  // Each half runs from a fixed limb tip to the same moving nocking point.
  const halves = [-1, 1].map((side) => {
    const half = attach(g, [part(cyl(.008, .008, 1, 5), '#fff5cf')], solid);
    half.position.y = side * y / 2;
    return half;
  });
  const arrow = attach(g, [
    part(cyl(.012, .012, .88, 5), '#ffebae', { p: [.44, 0, .042], r: [0, 0, -Math.PI / 2] }),
    part(octa(.057), tint, { p: [.86, 0, .042], s: [2.1, 1, .45] }),
    part(octa(.05), '#fff4dc', { p: [.087, 0, .042], s: [1.75, .92, .32] }),
  ], solid);
  const draw = (pull, loaded) => {
    const offset = (.72 + x) * pull;
    halves.forEach((half, i) => {
      half.position.x = x - offset / 2;
      half.rotation.z = (i ? -1 : 1) * Math.atan2(offset, y);
      half.scale.y = Math.hypot(offset, y);
    });
    arrow.visible = loaded;
    arrow.position.x = x - offset;
    return arrow.position.x;
  };
  draw(0, false);
  return draw;
}

/** Weapons can load after the rig. Keep references to their working parts on the grip. */
function buildForged(g, type, gear, solid, glow, draw) {
  const rank = RANK[gear.rarity];
  const bright = isBright(gear);
  const orb = type === 'staff' ? lightbit(g, NOTHING(), glowMaterial(GEM[gear.region], 2.4)) : null;
  const strings = type === 'lute' ? lamp(bright ? RARITY_COLOR[gear.rarity] : '#f0e2c4', bright ? 1.9 : 0.85) : null;
  Object.assign(g.userData, { orb, strings, edge: null });
  const fill = ({ recipe, forgeForHand }) => {
    const made = forgeForHand(gear.id, recipe, { trim: TRIM[gear.rarity], side: gear.side, draw });
    if (made.nock) g.userData.draw = bowString(g, made.nock, solid, RARITY_COLOR[gear.rarity]);
    if (made.body) attach(g, made.body, solid);
    if (made.light) lightbit(g, made.light, glowMaterial('#fff', 1, { vertexColors: true }));
    if (strings && made.strings) lightbit(g, made.strings, strings);
    if (orb && made.orb) {
      orb.geometry.dispose();
      orb.geometry = made.orb.geometry;
      orb.position.set(...made.orb.at);
      orb.material.color.set(made.orb.color).multiplyScalar(2.2);
    }
    if (made.rows) {
      g.userData.edge = outline(made.rows, 0.016);
      if (type === 'sword' ? bright : rank >= 1) lightbit(g, seam(made.spine, made.thick + 0.012), glow);
    } else if (type !== 'grimoire' && rank >= 1 && made.collars.length) lights(g, made.collars.map(([y, r]) => part(torus(r + 0.008, 0.01, 8), '#fff', { p: [0, y, 0], r: [Math.PI / 2, 0, 0] })), glow);
    g.userData.shine?.();
  };
  const here = forgedNow(gear.id, gear.rarity);
  if (here) fill(here);
  else loadForged(gear.id, gear.rarity).then((made) => made && fill(made)).catch((e) => console.warn(`The shape of ${gear.id} did not load`, e));
}
/** The outline of a blade in light, for the moment a great skill builds up. */
export function edgeLight(weapon, material) {
  const shape = () => plate(weapon.userData.edge ?? [[0, 0], [0.001, 0], [0, 0.001]], 0.02);
  const m = lightbit(weapon, shape(), material);
  weapon.userData.shine = () => {
    m.geometry.dispose();
    m.geometry = shape();
  };
  return m;
}

/** Weapon with its grip at the origin, pointing along +Y. `gear.side`: 'L' for the dagger in the left hand. */
export function buildWeapon(parent, type, gear, solid, draw = false) {
  const g = joint(parent);
  if (type === 'knuckles') gear = { rarity: 'common', region: 'entrance', ...gear, id: gear?.id || 'en.knuckles' };
  if (type === 'grimoire') gear = { rarity: 'common', region: 'entrance', ...gear, id: gear?.id || 'en.grimoire' };
  const metal = METAL[gear.region];
  const trim = TRIM[gear.rarity];
  const rank = RANK[gear.rarity];
  const glow = glowMaterial(RARITY_COLOR[gear.rarity], 1.2 + rank * 0.35 + (gear.enhance ?? 0) * 0.05);

  if (gear.id && isForged(gear.id, gear.rarity)) buildForged(g, type, gear, solid, glow, draw);
  else if (FORGED[type]) {
    const { parts, glow: shine, lamp: gems, orb, edge } = FORGED[type][gear.region]({ trim, k: 1 + rank * 0.05 });
    attach(g, parts, solid);
    const gem = GEM[gear.region];
    if (shine && (type === 'sword' ? isBright(gear) : rank >= 1)) lights(g, shine.map((x) => part(x, '#fff')), glow);
    if (gems) lights(g, gems.map((x) => part(x, '#fff')), glowMaterial(gem, 1.5));
    if (orb) g.userData.orb = lightbit(g, orb[3].scale(1 + rank * 0.1, 1 + rank * 0.1, 1 + rank * 0.1), glowMaterial(gem, 2.4), orb.slice(0, 3));
    g.userData.edge = edge;
  } else if (type === 'lute') {
    buildLute(g, gear, solid, { metal, trim, gem: GEM[gear.region], rarity: RARITY_COLOR[gear.rarity], rank, bright: isBright(gear), glow });
  } else if (type === 'halberd') {
    attach(g, [
      part(cyl(0.032, 0.036, 2.1, 6), '#4a3a35', { p: [0, 0.25, 0] }),
      part(plate([[0.02, -0.22], [0.38, -0.3], [0.46, 0.02], [0.34, 0.26], [0.02, 0.14]], 0.045), '#7d8494', { p: [0, 1.1, 0] }),
      part(plate([[-0.02, -0.08], [-0.26, 0.05], [-0.02, 0.1]], 0.04), '#7d8494', { p: [0, 1.1, 0] }),
      part(cone(0.06, 0.44, 4), '#8c94a5', { p: [0, 1.5, 0] }),
      part(cyl(0.05, 0.05, 0.1, 6), '#b0752f', { p: [0, 1.0, 0] }),
    ], solid);
  }
  return g;
}

export function buildShield(parent, gear, solid) {
  const g = joint(parent);
  const trim = TRIM[gear.rarity];
  attach(g, [
    part(plate([[-0.25, 0.32], [0.25, 0.32], [0.28, 0], [0, -0.42], [-0.28, 0]], 0.05), trim),
    part(plate([[-0.2, 0.27], [0.2, 0.27], [0.225, 0.01], [0, -0.34], [-0.225, 0.01]], 0.075), '#8d3a44', { ao: 0.35 }),
    part(plate([[-0.035, 0.27], [0.035, 0.27], [0.035, -0.3], [-0.035, -0.3]], 0.09), METAL[gear.region]),
    part(octa(0.075), METAL[gear.region], { p: [0, 0.05, 0.05] }),
  ], solid);
  return g;
}
