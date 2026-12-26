/** Weapons, shields and armor colours. Rarity and region change what the player sees. */
import { attach, box, cone, cyl, glowMaterial, joint, lightbit, octa, plate, part, taper, torus } from './kit.js';
import { buildLute } from './lute.js';

export const RARITY_COLOR = { common: '#b9b0c6', uncommon: '#7fce7a', rare: '#62a8ff', epic: '#c084fc', legendary: '#ffb347' };
export const TRIM = { common: '#8a6a45', uncommon: '#6f9d5c', rare: '#5b8fd0', epic: '#9a6bd8', legendary: '#e9a640' };

/** Metal, shadow and gem colours of each region's equipment. */
export const METAL = { entrance: '#97a1b3', forest: '#8fa58c', wastes: '#c08a62', abyss: '#5f93a0', frost: '#a9c9de', celestial: '#dcd2c4', kings: '#c9a253', unknown: '#8d7fb5' };
export const DARK = { entrance: '#4b4a5c', forest: '#4a4238', wastes: '#6a342c', abyss: '#1f3a52', frost: '#3f5f86', celestial: '#6f63a6', kings: '#5a2436', unknown: '#231b3a' };
export const GEM = { entrance: '#a58bff', forest: '#7ff0c0', wastes: '#ff9a4a', abyss: '#4ff0e0', frost: '#a0e8ff', celestial: '#fff0b8', kings: '#ffd45a', unknown: '#ff7ab0' };
const WOOD = { entrance: '#5a4a55', forest: '#6b4d36' };
const RANK = { common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 4 };

const isBright = (g) => RANK[g.rarity] >= 3 || (g.enhance ?? 0) >= 10;

/** Weapon with its grip at the origin, pointing along +Y. */
export function buildWeapon(parent, type, gear, solid) {
  const g = joint(parent);
  const metal = METAL[gear.region];
  const dark = DARK[gear.region];
  const trim = TRIM[gear.rarity];
  const rank = RANK[gear.rarity];
  const glow = glowMaterial(RARITY_COLOR[gear.rarity], 1.2 + rank * 0.35 + (gear.enhance ?? 0) * 0.05);
  const grow = 1 + rank * 0.05;

  if (type === 'sword') {
    const w = 0.075;
    const L = 0.98 * grow;
    attach(g, [
      part(cyl(0.024, 0.028, 0.2, 6), '#5a3b2c', { p: [0, 0, 0] }),
      part(octa(0.05), trim, { p: [0, -0.13, 0] }),
      part(taper(0.34, 0.24, 0.06, 0.07, 0.07), trim, { p: [0, 0.12, 0] }),
      part(plate([[-w, 0], [w, 0], [w * 0.8, L * 0.8], [0, L], [-w * 0.8, L * 0.8]], 0.035), metal, { p: [0, 0.14, 0], ao: 0.1 }),
      part(plate([[-w * 0.3, 0], [w * 0.3, 0], [0, L * 0.72]], 0.05), dark, { p: [0, 0.15, 0] }),
      ...(rank >= 2 ? [part(cone(0.035, 0.12, 4), trim, { p: [0.19, 0.16, 0], r: [0, 0, -0.5] }), part(cone(0.035, 0.12, 4), trim, { p: [-0.19, 0.16, 0], r: [0, 0, 0.5] })] : []),
    ], solid);
    if (isBright(gear)) lightbit(g, plate([[-0.018, 0.02], [0.018, 0.02], [0, L * 0.8]], 0.056), glow, [0, 0.16, 0]);
  } else if (type === 'dagger') {
    const L = 0.46 * grow;
    attach(g, [
      part(cyl(0.02, 0.024, 0.15, 5), '#3a3340'),
      part(box(0.15, 0.035, 0.05), trim, { p: [0, 0.09, 0] }),
      part(plate([[-0.045, 0], [0.04, 0], [0.055, L * 0.6], [-0.03, L]], 0.028), metal, { p: [0, 0.1, 0], ao: 0.1 }),
    ], solid);
    if (rank >= 1) lightbit(g, plate([[-0.012, 0], [0.014, 0], [0.004, L * 0.62]], 0.04), glow, [0, 0.13, 0]);
  } else if (type === 'staff') {
    attach(g, [
      part(cyl(0.028, 0.036, 1.7, 6), WOOD[gear.region] ?? dark, { p: [0, 0.1, 0] }),
      part(cyl(0.05, 0.05, 0.05, 6), trim, { p: [0, 0.72, 0] }),
      part(cyl(0.05, 0.03, 0.06, 6), trim, { p: [0, -0.72, 0] }),
      ...[0, 1, 2].map((i) => part(taper(0.02, 0.045, 0.32, 0.03, 0.05), trim, { p: [Math.sin((i * Math.PI * 2) / 3) * 0.1, 1.06, Math.cos((i * Math.PI * 2) / 3) * 0.1], r: [Math.cos((i * Math.PI * 2) / 3) * 0.25, 0, -Math.sin((i * Math.PI * 2) / 3) * 0.25] })),
    ], solid);
    g.userData.orb = lightbit(g, octa(0.085 + rank * 0.012), glowMaterial(GEM[gear.region], 2.4), [0, 1.1, 0]);
  } else if (type === 'mace') {
    attach(g, [
      part(cyl(0.026, 0.03, 0.62, 6), '#6b4a34', { p: [0, 0.16, 0] }),
      part(cyl(0.09, 0.07, 0.2, 6), metal, { p: [0, 0.55, 0] }),
      part(cone(0.06, 0.12, 6), trim, { p: [0, 0.71, 0] }),
      ...[0, 1, 2, 3, 4, 5].map((i) => part(taper(0.03, 0.03, 0.2, 0.05, 0.11), trim, { p: [Math.sin((i * Math.PI) / 3) * 0.11, 0.55, Math.cos((i * Math.PI) / 3) * 0.11], r: [0, (i * Math.PI) / 3, 0] })),
    ], solid);
    if (rank >= 1) lightbit(g, torus(0.1, 0.014, 12), glow, [0, 0.67, 0], [Math.PI / 2, 0, 0]);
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
