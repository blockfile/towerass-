import { MAX_LEVEL } from './classes.js';
import { ENEMIES, BOSSES, minionsOf } from './foes.js';
import { FLOOR_ROWS } from './tower.js';

/** Regions from section 2.4 of the design document. `prefix` names their equipment. */
export const REGIONS = {
  entrance: { id: 'entrance', name: 'The Forgotten Entrance', floors: [1, 5], prefix: 'en', summary: 'Drowned halls and cold lamps, kept by things that were told to wait.' },
  forest: { id: 'forest', name: 'Forest of Echoes', floors: [6, 10], prefix: 'fo', summary: 'A forest grown inside the Tower. It repeats whatever it hears.' },
  wastes: { id: 'wastes', name: 'The Crimson Wastes', floors: [11, 20], prefix: 'wa', summary: 'A red desert under a stone sky, and the bones that made it.' },
  abyss: { id: 'abyss', name: 'Abyssal Kingdom', floors: [21, 30], prefix: 'ab', summary: 'A drowned city that never stopped holding court.' },
  frost: { id: 'frost', name: 'The Frozen Dominion', floors: [31, 40], prefix: 'fr', summary: 'One winter, kept by someone who liked it.' },
  celestial: { id: 'celestial', name: 'The Celestial Ruins', floors: [41, 50], prefix: 'ce', summary: 'What is left of the sky after everyone moved out.' },
  kings: { id: 'kings', name: 'The Domain of Kings', floors: [51, 75], prefix: 'ki', summary: 'Every crown ever worn, and everyone who will not take theirs off.' },
  unknown: { id: 'unknown', name: 'The Unknown Realm', floors: [76, 100], prefix: 'un', summary: 'No map, no maker, no agreement on which way is up.' },
};
export const REGION_IDS = Object.keys(REGIONS);
export const regionOf = (floorId) => Object.values(REGIONS).find((r) => floorId >= r.floors[0] && floorId <= r.floors[1]);

/** Strength and reward multipliers from section 3.4 of the design document. `relic`: of a hundred wins, how many bring the relic of the boss. */
export const DIFFICULTIES = [
  { id: 'normal', name: 'Normal', strength: 1, reward: 1, itemLevel: 0, relic: 15 },
  { id: 'hard', name: 'Hard', strength: 1.5, reward: 1.3, itemLevel: 4, relic: 19 },
  { id: 'nightmare', name: 'Nightmare', strength: 2.2, reward: 1.7, itemLevel: 8, relic: 24 },
  { id: 'abyssal', name: 'Abyssal', strength: 3.2, reward: 2.3, itemLevel: 12, relic: 32 },
  { id: 'legendary', name: 'Legendary', strength: 4.5, reward: 3, itemLevel: 16, relic: 42 },
];
export const DIFFICULTY_IDS = DIFFICULTIES.map((d) => d.id);
export const difficultyOf = (id) => DIFFICULTIES.find((d) => d.id === id);

export const FLOORS = FLOOR_ROWS.map(([name, lore], i) => {
  const id = i + 1;
  const region = regionOf(id);
  return {
    id, name, lore,
    region: region.id,
    /** Minimum enemy level, item level and the hero level the floor expects. */
    level: id,
    /** Floor multiplier of the reward formula. */
    reward: Math.round((1 + 0.25 * i + 0.012 * i * i) * 100) / 100,
    boss: BOSSES[i].id,
    /** Three kinds of lesser enemies, different from the floors next to it. */
    minions: minionsOf(id, region.id),
  };
});
export const TOP_FLOOR = FLOORS.length;
export const floorOf = (id) => FLOORS[id - 1];
export const bossOf = (floorId) => ENEMIES[floorOf(floorId).boss];

/**
 * progress: { [floorId]: number of difficulties cleared }.
 * Normal opens when the floor below is cleared; each difficulty opens the next.
 */
export function isUnlocked(progress, floorId, difficultyId) {
  const d = DIFFICULTY_IDS.indexOf(difficultyId);
  if (d < 0 || !floorOf(floorId)) return false;
  // A server-granted pass changes access only. Numeric keys record real clears.
  if (progress.allFloorsUnlocked === true) return true;
  if (d > 0) return (progress[floorId] ?? 0) >= d;
  return floorId === 1 || (progress[floorId - 1] ?? 0) >= 1;
}
/** Heroes with full access may have cleared later floors before earlier ones. */
export function nextUncleared(progress) {
  if (progress.allFloorsUnlocked === true) return FLOORS.find(f => !progress[f.id])?.id ?? null;
  const top = highestCleared(progress);
  return top < TOP_FLOOR ? top + 1 : null;
}

export function highestCleared(progress) {
  return FLOORS.reduce((top, f) => ((progress[f.id] ?? 0) > 0 ? f.id : top), 0);
}

/**
 * The level a hero needs to fight on a floor: that of the floor, and more where a harder difficulty drops better gear.
 * The first twenty floors ask for only a part of that, because a few levels weigh more down there. Where the numbers
 * come from: "The level a floor needs" in the core design.
 */
export const levelFor = (floorId, difficultyId) => Math.min(MAX_LEVEL, floorId + Math.round(difficultyOf(difficultyId).itemLevel * Math.min(1, floorId / 20)));
/** How many levels a hero of this level lacks, or 0. */
export const levelsShort = (level, floorId, difficultyId) => Math.max(0, levelFor(floorId, difficultyId) - level);

/**
 * What keeps a hero { level, progress } from entering: 'floor' (the one below is not cleared yet), 'difficulty' (the
 * easier one is not), 'level', or null. Screens and server both ask here. Whoever a leader takes along needs only the
 * level: levelsShort.
 */
export function entryBlock({ level, progress }, floorId, difficultyId) {
  if (!isUnlocked(progress, floorId, difficultyId)) return isUnlocked(progress, floorId, DIFFICULTY_IDS[0]) ? 'difficulty' : 'floor';
  return levelsShort(level, floorId, difficultyId) ? 'level' : null;
}
/** The hardest difficulty a hero can enter on a floor, or undefined. */
export const hardestFor = (hero, floorId) => DIFFICULTY_IDS.findLast((id) => !entryBlock(hero, floorId, id));
/** The highest floor a hero can enter. */
export const highestFor = (hero) => FLOORS.findLast((f) => !entryBlock(hero, f.id, DIFFICULTY_IDS[0])).id;

/**
 * The nearest place below that everyone has the level for: an easier difficulty of the same floor, or else the highest
 * floor under it on Normal. Whoever may lead a party to the first one may lead it there too.
 */
export function withinReach(levels, floorId, difficultyId) {
  const all = Math.min(...levels);
  const easier = DIFFICULTY_IDS.slice(0, DIFFICULTY_IDS.indexOf(difficultyId) + 1).findLast((id) => !levelsShort(all, floorId, id));
  if (easier) return { floorId, difficultyId: easier };
  return { floorId: FLOORS.findLast((f) => f.id < floorId && !levelsShort(all, f.id, DIFFICULTY_IDS[0])).id, difficultyId: DIFFICULTY_IDS[0] };
}
