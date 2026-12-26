/** Everything that fights heroes: minions shared by a region, and one boss per floor (see tower.js). */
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
const BODY_RADIUS = { bat: 0.45, golem: 0.6, slime: 0.55, wolf: 0.55, sprout: 0.45, spider: 0.6, wisp: 0.4, hollow: 0.42, gatekeeper: 0.55, priest: 0.5, colossus: 1.5, broodmother: 1.5, treant: 1.3, wyrm: 1.4, serpent: 1.2, scarab: 1.1, seraph: 0.8, reaper: 0.6, orrery: 0.9, king: 1.2, warrior: 0.42, assassin: 0.42, mage: 0.42, cleric: 0.42 };
const radiusOf = (model, scale) => Math.min(2.1, Math.round(BODY_RADIUS[model] * scale * 100) / 100);

const minion = (id, name, model, hp, speed, patterns, palette, scale = 1) => ({ id, name, model, rank: 'minion', hp, speed, patterns, palette: palette && colors(palette), adorn: [], scale, radius: radiusOf(model, scale) });

const MINIONS = [
  minion('hollow', 'Hollow sentry', 'hollow', 1.1, 3.1, ['bite', 'bite', 'smash']),
  minion('gloomwing', 'Gloomwing', 'bat', 0.7, 4.6, ['bite', 'hop']),
  minion('golem', 'Rubble golem', 'golem', 1.6, 2.1, ['smash']),
  minion('ooze', 'Cistern ooze', 'slime', 1, 2.3, ['hop', 'spit']),
  minion('wolf', 'Echo wolf', 'wolf', 0.9, 4.8, ['bite', 'hop', 'hop']),
  minion('thornling', 'Thornling', 'sprout', 0.9, 2.8, ['bite', 'burst']),
  minion('weaver', 'Silk weaver', 'spider', 1, 3.8, ['bite', 'spit']),
  minion('wisp', 'Drowned lantern', 'wisp', 0.7, 3.2, ['spit', 'burst']),
  minion('duneScarab', 'Dune scarab', 'scarab', 1.2, 3, ['bite', 'smash'], 'rust', 0.6),
  minion('redHollow', 'Red pilgrim', 'hollow', 1.1, 3.4, ['bite', 'hop'], 'blood'),
  minion('cinderBat', 'Cinder kite', 'bat', 0.7, 4.8, ['bite', 'spit'], 'rust'),
  minion('brineOoze', 'Brine ooze', 'slime', 1.1, 2.6, ['hop', 'burst'], 'brine'),
  minion('deepWeaver', 'Trench crawler', 'spider', 1.1, 4, ['bite', 'hop'], 'abyss'),
  minion('lure', 'Lure', 'wisp', 0.8, 3.4, ['spit', 'burst'], 'coral'),
  minion('rimeWolf', 'Rime wolf', 'wolf', 1, 5, ['bite', 'hop'], 'ice'),
  minion('frostGolem', 'Frost golem', 'golem', 1.7, 2.3, ['smash', 'spit'], 'glacier'),
  minion('paleWisp', 'Polar light', 'wisp', 0.8, 3.6, ['burst'], 'aurora'),
  minion('marbleGuard', 'Marble guard', 'hollow', 1.3, 3.4, ['bite', 'smash'], 'marble'),
  minion('starling', 'Starling', 'bat', 0.8, 5, ['hop', 'spit'], 'astral'),
  minion('orbiter', 'Orbiter', 'orrery', 1, 3, ['burst', 'spit'], 'dawn', 0.45),
  minion('courtier', 'Hollow courtier', 'hollow', 1.2, 3.8, ['bite', 'hop'], 'velvet'),
  minion('gilded', 'Gilded golem', 'golem', 1.8, 2.5, ['smash'], 'crown'),
  minion('hound', 'Royal hound', 'wolf', 1, 5.2, ['bite', 'hop', 'hop'], 'verdict'),
  minion('voidling', 'Voidling', 'slime', 1.2, 3.2, ['hop', 'burst'], 'void'),
  minion('echo', 'Broken echo', 'wisp', 0.9, 4, ['burst', 'spit'], 'static'),
  minion('stalker', 'Stalker', 'spider', 1.2, 4.6, ['bite', 'hop'], 'eclipse'),
];

export const REGION_MINIONS = {
  entrance: ['hollow', 'gloomwing', 'golem', 'ooze'],
  forest: ['wolf', 'thornling', 'weaver', 'wisp'],
  wastes: ['duneScarab', 'redHollow', 'cinderBat'],
  abyss: ['brineOoze', 'deepWeaver', 'lure'],
  frost: ['rimeWolf', 'frostGolem', 'paleWisp'],
  celestial: ['marbleGuard', 'starling', 'orbiter'],
  kings: ['courtier', 'gilded', 'hound'],
  unknown: ['voidling', 'echo', 'stalker'],
};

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
