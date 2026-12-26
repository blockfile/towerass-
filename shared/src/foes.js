/** Everything that fights heroes: lesser enemies by floor and region, and one boss per floor (see tower.js). */
import { PATTERNS } from './patterns.js';
import { FLOOR_ROWS } from './tower.js';

/** Colour schemes: [main, dark, accent, glow]. */
export const PALETTES = {
  iron: ['#565a70', '#3a3850', '#b57a34', '#ff8a3c'],
  bone: ['#cfc3a8', '#5e5668', '#8a5a45', '#6fd8ff'],
  slate: ['#7a7f92', '#474a5e', '#8fa3b8', '#8fd4ff'],
  bog: ['#5c7a62', '#33463f', '#a5b36a', '#9be36a'],
  moss: ['#6b7a4a', '#3d4430', '#c9b58a', '#7ff0c0'],
  bark: ['#6b4f3a', '#3f2e28', '#8fae5a', '#a8f08a'],
  silk: ['#8a8fa8', '#3b3a52', '#e8e6f2', '#b8a0ff'],
  moon: ['#3f5568', '#22303f', '#e2d8be', '#b8e8ff'],
  rust: ['#a8523a', '#5b2a26', '#e0a35a', '#ff7a3c'],
  sand: ['#c9925a', '#7a4a32', '#f0d9a0', '#ffd27a'],
  blood: ['#8c2f3a', '#4a1a26', '#d9b08a', '#ff5a5a'],
  brine: ['#2f6a78', '#17303f', '#9ad8c8', '#4ff0e0'],
  abyss: ['#3a3f78', '#1a1a3a', '#7a8ae0', '#7a9bff'],
  coral: ['#b85a78', '#4a2340', '#f0b8a8', '#ff8ac0'],
  ice: ['#9cc8e0', '#4a6a90', '#e8f6ff', '#a0e8ff'],
  glacier: ['#5a86b0', '#2c3f66', '#c8e0f0', '#7fc8ff'],
  aurora: ['#4a8a8a', '#26405a', '#b8f0d0', '#7affc0'],
  marble: ['#d8d0c8', '#8a8298', '#e8c880', '#fff0b8'],
  astral: ['#7a6ac8', '#352a66', '#e8dcff', '#c8a8ff'],
  dawn: ['#e0a890', '#7a4a66', '#ffe0a8', '#ffc890'],
  crown: ['#8a6a38', '#3f2a2a', '#f0c860', '#ffd45a'],
  velvet: ['#6a2a5a', '#2f1636', '#e0b060', '#ff9ae0'],
  verdict: ['#4a5a4a', '#232c2c', '#d8c890', '#c8ff8a'],
  void: ['#2f2a4a', '#120f22', '#b8a8e0', '#c07aff'],
  static: ['#c8c8d8', '#3a3a4a', '#7a7a90', '#ffffff'],
  eclipse: ['#1f1a2e', '#0d0a16', '#f0a060', '#ffb060'],
  rose: ['#c06a8a', '#4f2440', '#ffd8e0', '#ff7ab0'],
};
const colors = (key) => {
  const [main, dark, accent, glow] = PALETTES[key];
  return { main, dark, accent, glow };
};

/** Footprint of each model at scale 1, in world units. */
const BODY_RADIUS = { bat: 0.45, golem: 0.6, slime: 0.55, wolf: 0.55, sprout: 0.45, spider: 0.6, wisp: 0.4, hollow: 0.42, gatekeeper: 0.55, priest: 0.5, colossus: 1.5, broodmother: 1.5, treant: 1.3, wyrm: 1.4, serpent: 1.2, scarab: 1.1, seraph: 0.8, reaper: 0.6, orrery: 0.9, king: 1.2, warrior: 0.42, assassin: 0.42, mage: 0.42, cleric: 0.42, bard: 0.42, rat: 0.42, candle: 0.36, toad: 0.52, snail: 0.52, mimic: 0.55, crab: 0.6, crow: 0.42, bellcap: 0.44, moth: 0.42, boar: 0.62 };
const radiusOf = (model, scale) => Math.min(2.1, Math.round(BODY_RADIUS[model] * scale * 100) / 100);

const minion = (id, name, model, hp, speed, patterns, palette, scale = 1) => ({ id, name, model, rank: 'minion', hp, speed, patterns, palette: palette && colors(palette), adorn: [], scale, radius: radiusOf(model, scale) });

const MINIONS = [
  // The Forgotten Entrance: every floor has its own company
  minion('cellarRat', 'Cellar rat', 'rat', 0.6, 5, ['gnaw', 'gnaw', 'hop']),
  minion('coldCandle', 'Cold candle', 'candle', 0.75, 2.6, ['cinder', 'cinder', 'gnaw']),
  minion('cisternToad', 'Cistern toad', 'toad', 1, 3, ['lash', 'hop', 'hop']),
  minion('drainSnail', 'Drain snail', 'snail', 1.4, 1.5, ['glob', 'lash']),
  minion('footlocker', 'Biting footlocker', 'mimic', 1.2, 2.8, ['snap', 'hop']),
  minion('barracksCrab', 'Barracks crab', 'crab', 1.3, 3.2, ['pinch', 'pinch', 'smash']),
  minion('graveCrow', 'Court crow', 'crow', 0.75, 4.6, ['dive', 'gnaw']),
  minion('bellcap', 'Grave bellcap', 'bellcap', 0.95, 2.2, ['spores', 'spores', 'hop']),
  minion('lampMoth', 'Lamp moth', 'moth', 0.7, 4, ['dust', 'gnaw']),
  minion('hollow', 'Hollow sentry', 'hollow', 1.1, 3.1, ['bite', 'bite', 'smash']),
  minion('gloomwing', 'Gloomwing', 'bat', 0.7, 4.6, ['bite', 'hop']),
  minion('golem', 'Rubble golem', 'golem', 1.6, 2.1, ['smash']),
  minion('ooze', 'Cistern ooze', 'slime', 1, 2.3, ['hop', 'spit']),
  minion('wolf', 'Echo wolf', 'wolf', 0.9, 4.8, ['bite', 'hop', 'hop']),
  minion('thornling', 'Thornling', 'sprout', 0.9, 2.8, ['bite', 'burst']),
  minion('weaver', 'Silk weaver', 'spider', 1, 3.8, ['bite', 'spit']),
  minion('wisp', 'Drowned lantern', 'wisp', 0.7, 3.2, ['spit', 'burst']),
  minion('rootboar', 'Rootboar', 'boar', 1.4, 3.6, ['ram', 'ram', 'bite']),
  minion('echoMoth', 'Echo moth', 'moth', 0.8, 4.2, ['dust', 'dive'], 'moss'),
  minion('redcap', 'Redcap', 'bellcap', 1, 2.6, ['spores', 'smash'], 'blood'),
  minion('lanternToad', 'Lantern toad', 'toad', 1.1, 3.2, ['lash', 'glob', 'hop'], 'moon'),
  minion('duneScarab', 'Dune scarab', 'scarab', 1.2, 3, ['bite', 'smash'], 'rust', 0.6),
  minion('redHollow', 'Red pilgrim', 'hollow', 1.1, 3.4, ['bite', 'hop'], 'blood'),
  minion('cinderBat', 'Cinder kite', 'bat', 0.7, 4.8, ['bite', 'spit'], 'rust'),
  minion('saltCrab', 'Salt crab', 'crab', 1.4, 3.4, ['pinch', 'smash'], 'sand'),
  minion('boneCrow', 'Bone crow', 'crow', 0.8, 5, ['dive', 'dive', 'gnaw'], 'bone'),
  minion('dustRat', 'Red dune rat', 'rat', 0.7, 5.4, ['gnaw', 'hop'], 'rust'),
  minion('brineOoze', 'Brine ooze', 'slime', 1.1, 2.6, ['hop', 'burst'], 'brine'),
  minion('deepWeaver', 'Trench crawler', 'spider', 1.1, 4, ['bite', 'hop'], 'abyss'),
  minion('lure', 'Lure', 'wisp', 0.8, 3.4, ['spit', 'burst'], 'coral'),
  minion('reefCrab', 'Reef crab', 'crab', 1.4, 3.6, ['pinch', 'lash'], 'coral'),
  minion('nacreSnail', 'Nacre snail', 'snail', 1.6, 1.8, ['glob', 'burst'], 'brine'),
  minion('anglerToad', 'Angler toad', 'toad', 1.2, 3.4, ['lash', 'glob'], 'abyss'),
  minion('rimeWolf', 'Rime wolf', 'wolf', 1, 5, ['bite', 'hop'], 'ice'),
  minion('frostGolem', 'Frost golem', 'golem', 1.7, 2.3, ['smash', 'spit'], 'glacier'),
  minion('paleWisp', 'Polar light', 'wisp', 0.8, 3.6, ['burst'], 'aurora'),
  minion('rimeBoar', 'Rime boar', 'boar', 1.5, 4, ['ram', 'smash'], 'ice'),
  minion('snowMoth', 'Snow moth', 'moth', 0.9, 4.4, ['dust', 'dive'], 'glacier'),
  minion('marbleGuard', 'Marble guard', 'hollow', 1.3, 3.4, ['bite', 'smash'], 'marble'),
  minion('starling', 'Starling', 'bat', 0.8, 5, ['hop', 'spit'], 'astral'),
  minion('orbiter', 'Orbiter', 'orrery', 1, 3, ['burst', 'spit'], 'dawn', 0.45),
  minion('starTaper', 'Star taper', 'candle', 0.9, 3, ['cinder', 'burst'], 'astral'),
  minion('moonSnail', 'Moon snail', 'snail', 1.6, 2, ['glob', 'burst'], 'dawn'),
  minion('courtier', 'Hollow courtier', 'hollow', 1.2, 3.8, ['bite', 'hop'], 'velvet'),
  minion('gilded', 'Gilded golem', 'golem', 1.8, 2.5, ['smash'], 'crown'),
  minion('hound', 'Royal hound', 'wolf', 1, 5.2, ['bite', 'hop', 'hop'], 'verdict'),
  minion('courtRat', 'Court rat', 'rat', 0.8, 5.6, ['gnaw', 'dive'], 'velvet'),
  minion('coffer', 'Royal coffer', 'mimic', 1.5, 3.2, ['snap', 'burst'], 'crown'),
  minion('oathCandle', 'Oath candle', 'candle', 1, 3.2, ['cinder', 'spores'], 'verdict'),
  minion('voidling', 'Voidling', 'slime', 1.2, 3.2, ['hop', 'burst'], 'void'),
  minion('echo', 'Broken echo', 'wisp', 0.9, 4, ['burst', 'spit'], 'static'),
  minion('stalker', 'Stalker', 'spider', 1.2, 4.6, ['bite', 'hop'], 'eclipse'),
  minion('wrongDoor', 'The wrong door', 'mimic', 1.4, 3, ['snap', 'snap', 'dive'], 'void'),
  minion('staticMoth', 'Static moth', 'moth', 1, 4.8, ['dust', 'burst'], 'static'),
  minion('lateCrow', 'Late crow', 'crow', 0.9, 5.4, ['dive', 'spit'], 'eclipse'),
];

/** Who waits on the first floors, floor by floor. */
const FIRST_FLOORS = [
  ['cellarRat', 'coldCandle', 'hollow'],
  ['cisternToad', 'ooze', 'drainSnail'],
  ['footlocker', 'barracksCrab', 'hollow'],
  ['golem', 'graveCrow', 'bellcap'],
  ['lampMoth', 'gloomwing', 'coldCandle'],
  ['weaver', 'echoMoth', 'thornling'],
  ['wolf', 'rootboar', 'echoMoth'],
  ['rootboar', 'redcap', 'thornling'],
  ['wisp', 'lanternToad', 'echoMoth'],
  ['thornling', 'wolf', 'redcap'],
];
/** Above them each region has its own, and every floor three of those. */
const REGION_MINIONS = {
  wastes: ['duneScarab', 'boneCrow', 'redHollow', 'saltCrab', 'cinderBat', 'dustRat'],
  abyss: ['brineOoze', 'reefCrab', 'deepWeaver', 'nacreSnail', 'lure', 'anglerToad'],
  frost: ['rimeWolf', 'frostGolem', 'snowMoth', 'paleWisp', 'rimeBoar'],
  celestial: ['marbleGuard', 'starTaper', 'starling', 'moonSnail', 'orbiter'],
  kings: ['courtier', 'courtRat', 'gilded', 'oathCandle', 'hound', 'coffer'],
  unknown: ['voidling', 'wrongDoor', 'echo', 'staticMoth', 'stalker', 'lateCrow'],
};
export function minionsOf(floorId, regionId) {
  if (floorId <= FIRST_FLOORS.length) return FIRST_FLOORS[floorId - 1];
  const all = REGION_MINIONS[regionId];
  return [0, 1, 3].map((step) => all[(floorId + step) % all.length]);
}

/** Walking speed of each model as a boss. */
const BODY_SPEED = { bat: 4.6, golem: 2.6, slime: 2.8, wolf: 4.8, sprout: 3.2, spider: 4, wisp: 3.6, hollow: 3.6, gatekeeper: 2.9, priest: 3, colossus: 2.3, broodmother: 3.2, treant: 2.2, wyrm: 3.6, serpent: 3.2, scarab: 3.4, seraph: 3.8, reaper: 4, orrery: 3, king: 3, warrior: 4, assassin: 4.8, mage: 3.6, cleric: 3.6 };

export const BOSSES = FLOOR_ROWS.map((row, i) => {
  const [, , id, name, title, model, scale, palette, adorn, patterns, later] = row;
  const watch = patterns.split(' ').map((p) => PATTERNS[p].hint);
  return {
    id, name, title, model, scale,
    /** What to watch for, in the player's words. */
    desc: `Watch for ${watch[0]} and ${watch[1]}.`,
    rank: 'boss',
    floorId: i + 1,
    palette: palette && colors(palette),
    adorn: adorn ? adorn.split(' ') : [],
    speed: BODY_SPEED[model],
    radius: radiusOf(model, scale),
    hp: 1,
    patterns: patterns.split(' '),
    later: later.split(' '),
  };
});

export const ENEMIES = Object.fromEntries([...MINIONS, ...BOSSES].map((e) => [e.id, e]));
