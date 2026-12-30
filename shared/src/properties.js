import { RARE_TRAITS } from './rareTraits.js';

// Each property has four tiers. Columns run from strong resistance to strong weakness.
// Values are percentages of damage taken, including the base 100%.
const rows = [
  [80, 90, 100, 115, 125],
  [65, 80, 100, 125, 140],
  [50, 70, 100, 135, 155],
  [35, 60, 100, 150, 175],
];

export const PROPERTIES = {
  neutral: {},
  fire: { water: 2, ice: 1, fire: -2 },
  water: { lightning: 2, fire: -1, water: -2 },
  earth: { fire: 2, lightning: -1, earth: -2 },
  wind: { earth: 2, water: -1, lightning: -2 },
  undead: { light: 2, fire: 2, poison: -2, shadow: -1 },
  shadow: { light: 2, shadow: -2, poison: -1 },
  holy: { shadow: 2, light: -2 },
  poison: { light: 2, poison: -2 },
  ghost: { arcane: 2, shadow: 1, blade: -1, blunt: -1 },
  ice: { fire: 2, blunt: 1, ice: -2 },
};

export const TIER_NAMES = ['', 'I', 'II', 'III', 'IV'];
export const propertyName = id => id[0].toUpperCase() + id.slice(1);
export const propertyLabel = foe => propertyName(foe.property) + ' ' + TIER_NAMES[foe.propertyLevel];
export const monsterRank = (foe, crowned = false) => foe.rank === 'boss' ? 'Boss' : crowned ? 'Elite' : 'Normal';

export function propertyRate(foe, element) {
  const grade = PROPERTIES[foe?.property]?.[element];
  const base = grade ? rows[foe.propertyLevel - 1][2 + grade] : 100;
  if (foe?.traits && element) for (const id of foe.traits) {
    const trait = RARE_TRAITS[id];
    if (trait.resist === element) return Math.round(base * trait.factor);
  }
  return base;
}

export const IMBUEMENTS = ['fire', 'ice', 'lightning', 'water', 'earth', 'light', 'shadow', 'poison', 'arcane'];
// A quiver is a separate inventory. Only the element selected by the
// player is consumed. Empty quivers fall back to the equipped bow.
export const ARROW_BUNDLE = 500;
export const ARROW_PRICE = 15;
export const MAX_ARROWS = 99999;
export const ITEM_KEYS = ['5', '6', '7', '8', '9', '0'];
export const QUIVER_SWAP = .5;
export const EQUIPMENT_SWAP = 3;

export function arrowStock(stock) {
  const result = {};
  for (const id of IMBUEMENTS) {
    const n = stock?.[id];
    if (Number.isSafeInteger(n) && n > 0) result[id] = Math.min(MAX_ARROWS, n);
  }
  return result;
}

export function bestElements(foe) {
  const rates = IMBUEMENTS.map(id => propertyRate(foe, id));
  const best = Math.max(...rates);
  return best > 100 ? IMBUEMENTS.filter((_, i) => rates[i] === best) : [];
}

export const imbueCost = (item, element) => element ? 20 + 2 * item.level : 0;

// A size advantage applies to direct weapon hits only. Unfavoured sizes keep full damage.
export const FAVORED_SIZE = {
  sword: 'medium', daggers: 'small', bow: 'large', mace: 'large', staff: 'medium', lute: 'small', grimoire: 'medium', knuckles: 'medium',
};
export const SIZE_BONUS = 5;

export function weaponContact(skill, basic) {
  return skill.id === basic || skill.element === 'blade' || skill.element === 'blunt';
}

// Blessing offers Light only when it improves a weapon's current matchup.
export function weaponElement(foe, native, imbued, blessed) {
  const element = imbued || native;
  return blessed && propertyRate(foe, 'light') > propertyRate(foe, element) ? 'light' : element;
}
