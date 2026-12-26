/** Playable classes. `skills` are in unlock order; the first is the free basic attack. */
export const MAX_LEVEL = 100;
export const SKILL_UNLOCKS = [1, 1, 3, 6, 10];

export const CLASSES = {
  warrior: {
    id: 'warrior',
    name: 'Warrior',
    role: 'Frontline fighter',
    summary: 'Forgiving and direct. Stays close, parries, breaks an enemy’s stance and finishes it with one leap.',
    weapon: 'sword',
    base: { hp: 135, mana: 60, atk: 15, def: 13, crit: 5, critDmg: 150, speed: 96 },
    growth: { hp: 17.5, mana: 2.2, atk: 2.85, def: 2.1 },
    skills: ['strike', 'shieldBash', 'whirlwind', 'ironResolve', 'executioner'],
    passive: { id: 'secondWind', name: 'Second wind', desc: 'Take 20% less damage while below half HP. Perfect parries restore twice as much HP.' },
  },
  assassin: {
    id: 'assassin',
    name: 'Assassin',
    role: 'Burst damage',
    summary: 'Fastest and most fragile. Dashes through attacks, poisons, then ends it with a single marked cut.',
    weapon: 'daggers',
    base: { hp: 104, mana: 62, atk: 17, def: 8, crit: 18, critDmg: 170, speed: 118 },
    growth: { hp: 12.5, mana: 2, atk: 3, def: 1.35 },
    skills: ['twinFangs', 'venomBlade', 'shadowstep', 'fanOfKnives', 'deathmark'],
    passive: { id: 'opportunist', name: 'Opportunist', desc: 'One more dodge charge, and 20% more damage to enemies suffering any harmful effect.' },
  },
  mage: {
    id: 'mage',
    name: 'Mage',
    role: 'Area damage',
    summary: 'Fights from a distance and controls space. Every step you give up is a step the enemy gains.',
    weapon: 'staff',
    base: { hp: 98, mana: 100, atk: 18, def: 7, crit: 8, critDmg: 155, speed: 101 },
    growth: { hp: 13, mana: 5, atk: 3.1, def: 1.45 },
    skills: ['arcaneBolt', 'fireball', 'frostNova', 'manaWard', 'starfall'],
    passive: { id: 'arcaneFlow', name: 'Arcane flow', desc: 'Mana comes back twice as fast.' },
  },
  cleric: {
    id: 'cleric',
    name: 'Cleric',
    role: 'Healing and support',
    summary: 'Keeps a party standing and can recover from mistakes alone. Light does the damage.',
    weapon: 'mace',
    base: { hp: 116, mana: 85, atk: 15, def: 11, crit: 6, critDmg: 150, speed: 98 },
    growth: { hp: 12.8, mana: 4, atk: 2.7, def: 1.5 },
    skills: ['smite', 'mend', 'radiance', 'sanctuary', 'judgement'],
    passive: { id: 'grace', name: 'Grace', desc: 'Once per fight, survive a killing blow with 10% HP.' },
  },
};

export const CLASS_IDS = Object.keys(CLASSES);

export function unlockedSkills(classId, level) {
  return CLASSES[classId].skills.filter((_, i) => level >= SKILL_UNLOCKS[i]);
}
