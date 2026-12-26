/** Weapons, shields and armor colours. Rarity and region change what the player sees. */
import { attach, cone, cyl, glowMaterial, joint, lightbit, octa, part, plate } from './kit.js';
import { buildLute } from './lute.js';
import { lights } from './monsters/common.js';
import { FORGED } from './weapons.js';

export const RARITY_COLOR = { common: '#b9b0c6', uncommon: '#7fce7a', rare: '#62a8ff', epic: '#c084fc', legendary: '#ffb347' };
export const TRIM = { common: '#8a6a45', uncommon: '#6f9d5c', rare: '#5b8fd0', epic: '#9a6bd8', legendary: '#e9a640' };

/** Metal and gem colours of each region's equipment. */
export const METAL = { entrance: '#97a1b3', forest: '#8fa58c', wastes: '#c08a62', abyss: '#5f93a0', frost: '#a9c9de', celestial: '#dcd2c4', kings: '#c9a253', unknown: '#8d7fb5' };
export const GEM = { entrance: '#a58bff', forest: '#7ff0c0', wastes: '#ff9a4a', abyss: '#4ff0e0', frost: '#a0e8ff', celestial: '#fff0b8', kings: '#ffd45a', unknown: '#ff7ab0' };
const RANK = { common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 4 };

const isBright = (g) => RANK[g.rarity] >= 3 || (g.enhance ?? 0) >= 10;

/** Weapon with its grip at the origin, pointing along +Y. */
export function buildWeapon(parent, type, gear, solid) {
  const g = joint(parent);
  const metal = METAL[gear.region];
  const trim = TRIM[gear.rarity];
  const rank = RANK[gear.rarity];
  const glow = glowMaterial(RARITY_COLOR[gear.rarity], 1.2 + rank * 0.35 + (gear.enhance ?? 0) * 0.05);

  if (FORGED[type]) {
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
