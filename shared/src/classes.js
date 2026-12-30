/** Playable classes. Each has a free basic attack and two paths of seven skills, in the order they open. */
export const MAX_LEVEL = 100;
/** Job level at which the skills of a path open, first to last. */
export const PATH_LEVELS = [1, 3, 6, 10, 15, 20, 25];

export const CLASSES = {
  warrior: {
    id: 'warrior',
    name: 'Warrior',
    role: 'Tank or damage',
    summary: 'Forgiving and direct. Stays close, parries, and either stands between the party and the boss or cuts it down.',
    weapon: 'sword',
    base: { hp: 135, mana: 60, atk: 15, def: 13, crit: 5, critDmg: 150, speed: 96 },
    growth: { hp: 17.5, mana: 2.2, atk: 2.85, def: 2.1 },
    basic: 'strike',
    starter: 'shieldBash',
    paths: [
      { id: 'bulwark', name: 'Bulwark', role: 'Tank', desc: 'Draw the enemy, take the blows, keep the others alive.', skills: ['shieldBash', 'ironResolve', 'thickSkin', 'oathguard', 'earthshaker', 'riposte', 'unbroken'] },
      { id: 'warpath', name: 'Warpath', role: 'Damage', desc: 'Break its stance, then finish it with one leap.', skills: ['whirlwind', 'rend', 'weaponMaster', 'executioner', 'battleTrance', 'noQuarter', 'skysplitter'] },
    ],
    passive: { id: 'secondWind', name: 'Second wind', desc: 'Take 20% less damage while below half HP. Perfect parries restore twice as much HP.' },
  },
  assassin: {
    id: 'assassin',
    name: 'Assassin',
    role: 'Damage or weakening',
    summary: 'Fastest and most fragile. Dashes through attacks, poisons, then ends it with a single marked cut.',
    weapon: 'daggers',
    base: { hp: 104, mana: 62, atk: 17, def: 8, crit: 18, critDmg: 170, speed: 118 },
    growth: { hp: 12.5, mana: 2, atk: 3, def: 1.35 },
    basic: 'twinFangs',
    starter: 'venomBlade',
    paths: [
      { id: 'venom', name: 'Venom', role: 'Weakener', desc: 'Poison it, numb it, and let time do the killing.', skills: ['venomBlade', 'numbingDart', 'toxicology', 'venomCloud', 'rupture', 'opening', 'thousandStings'] },
      { id: 'shadow', name: 'Shadow', role: 'Damage', desc: 'Never where the blow lands, always behind its back.', skills: ['fanOfKnives', 'shadowstep', 'keenEdge', 'smokeVeil', 'deathmark', 'afterimage', 'moonless'] },
    ],
    passive: { id: 'opportunist', name: 'Opportunist', desc: 'One more dodge charge, and 20% more damage to enemies suffering any harmful effect.' },
  },
  mage: {
    id: 'mage',
    name: 'Mage',
    role: 'Area damage or control',
    summary: 'Fights from a distance and controls space. Every step you give up is a step the enemy gains.',
    weapon: 'staff',
    base: { hp: 98, mana: 100, atk: 18, def: 7, crit: 8, critDmg: 155, speed: 101 },
    growth: { hp: 13, mana: 5, atk: 3.1, def: 1.45 },
    basic: 'arcaneBolt',
    starter: 'fireball',
    paths: [
      { id: 'ruin', name: 'Ruin', role: 'Damage', desc: 'Fire, lightning and falling stars.', skills: ['fireball', 'arcLightning', 'kindling', 'cinderfield', 'starfall', 'surge', 'cataclysm'] },
      { id: 'rime', name: 'Rime', role: 'Control', desc: 'Slow the enemy, shield the party, quicken its spells.', skills: ['frostNova', 'icelance', 'deepWell', 'manaWard', 'spellweave', 'coldSnap', 'blizzard'] },
    ],
    passive: { id: 'arcaneFlow', name: 'Arcane flow', desc: 'Mana comes back twice as fast.' },
  },
  cleric: {
    id: 'cleric',
    name: 'Cleric',
    role: 'Healer or buffer',
    summary: 'Keeps a party standing and can recover from mistakes alone. Light does the damage.',
    weapon: 'mace',
    base: { hp: 116, mana: 85, atk: 15, def: 11, crit: 6, critDmg: 150, speed: 98 },
    growth: { hp: 12.8, mana: 4, atk: 2.7, def: 1.5 },
    basic: 'smite',
    starter: 'mend',
    paths: [
      { id: 'mercy', name: 'Mercy', role: 'Healer', desc: 'Close wounds, lift curses, bring back the fallen.', skills: ['mend', 'renewal', 'gentleHands', 'purify', 'sanctuary', 'overflowing', 'callBack'] },
      { id: 'dawn', name: 'Dawn', role: 'Buffer', desc: 'Bless the party and stop blows before they land.', skills: ['radiance', 'blessing', 'devotion', 'aegis', 'judgement', 'lastingLight', 'daybreak'] },
    ],
    passive: { id: 'grace', name: 'Grace', desc: 'Once per fight, survive a killing blow with 10% HP.' },
  },
  bard: {
    id: 'bard',
    name: 'Bard',
    role: 'Buffer or weakener',
    summary: 'Fights with a lute. One song at a time follows the bard, and everyone who hears it fights better, or worse.',
    weapon: 'lute',
    base: { hp: 112, mana: 90, atk: 15.5, def: 10, crit: 9, critDmg: 152, speed: 107 },
    growth: { hp: 14.5, mana: 4.2, atk: 2.8, def: 1.65 },
    basic: 'chord',
    starter: 'hymnOfValor',
    paths: [
      { id: 'hymns', name: 'Hymns', role: 'Buffer', desc: 'Songs that make the whole party stronger, faster and harder to stop.', skills: ['hymnOfValor', 'quickstep', 'carryingVoice', 'hearthsong', 'crescendo', 'onTheBeat', 'anthem'] },
      { id: 'dirges', name: 'Dirges', role: 'Weakener', desc: 'Songs the enemy would rather not hear.', skills: ['dissonance', 'lullaby', 'perfectPitch', 'dirgeOfDoubt', 'shatterpoint', 'heckler', 'requiem'] },
    ],
    passive: { id: 'encore', name: 'Encore', desc: 'A song keeps sounding for 5 s after you start another one.' },
  },
  archer: {
    id: 'archer',
    name: 'Archer',
    role: 'Ranged damage or control',
    summary: 'Shoot on the move. Keep your distance for heavier hits, or pin enemies in place with snares and volleys.',
    weapon: 'bow',
    base: { hp: 105, mana: 72, atk: 16, def: 8, crit: 12, critDmg: 158, speed: 108 },
    growth: { hp: 13, mana: 2.8, atk: 2.9, def: 1.45 },
    basic: 'quickArrow',
    starter: 'twinShot',
    paths: [
      { id: 'marksman', name: 'Marksman', role: 'Damage', desc: 'Find a clear line and pierce the whole formation.', skills: ['twinShot', 'broadhead', 'eagleEye', 'splitVolley', 'longDraw', 'steadyGrip', 'skyfallVolley'] },
      { id: 'trapper', name: 'Trapper', role: 'Control', desc: 'Lay snares, harry pursuers and keep a way out.', skills: ['pinningShot', 'thornSnare', 'woodcraft', 'windstep', 'viperShot', 'trailSense', 'briarMaze'] },
    ],
    passive: { id: 'clearShot', name: 'Clear shot', desc: 'Your arrows deal 12% more damage to targets at least 6 m away on impact.' },
  },
  necromancer: {
    id: 'necromancer',
    name: 'Necromancer',
    role: 'Summoner or weakener',
    summary: 'Raise fallen monsters to fight at your side. Bind enemies with curses or call the dead to finish them.',
    weapon: 'grimoire',
    base: { hp: 103, mana: 94, atk: 17, def: 8, crit: 7, critDmg: 150, speed: 100 },
    growth: { hp: 13.4, mana: 4.6, atk: 3, def: 1.5 },
    basic: 'soulBolt',
    starter: 'raiseDead',
    paths: [
      { id: 'revenants', name: 'Revenants', role: 'Damage', desc: 'Summon the dead and direct their attacks.', skills: ['raiseDead', 'boneLance', 'soulKeeper', 'boneMantle', 'soulSiphon', 'deadLetters', 'phantomHost'] },
      { id: 'hexes', name: 'Hexes', role: 'Weakener', desc: 'Spread curses, bind foes and shelter the living.', skills: ['evilEye', 'graspingHands', 'graveChill', 'wakeBell', 'graveMist', 'lastRites', 'deathKnell'] },
    ],
    passive: { id: 'soulHarvest', name: 'Soul harvest', desc: 'Your basic attacks restore 1% of maximum mana on hitting a cursed enemy, once every 2 s.' },
  },
  monk: {
    id: 'monk', name: 'Monk', role: 'Burst damage or tank',
    summary: 'Fight with paired knuckles. Build Spirit Spheres, enter Fury and turn your remaining mana into a single decisive punch.',
    weapon: 'knuckles',
    base: { hp: 122, mana: 82, atk: 16, def: 10, crit: 7, critDmg: 152, speed: 104 },
    growth: { hp: 15.4, mana: 3.8, atk: 2.98, def: 1.7 },
    basic: 'palmStrike', starter: 'gatherSpirit',
    paths: [
      { id: 'tempestFist', name: 'Tempest fist', role: 'Damage', desc: 'Build momentum with your fists. STR strengthens punches and INT deepens the mana reserve for Asura.',
        skills: ['gatherSpirit', 'throwSphere', 'ironFists', 'fury', 'risingPalm', 'deepBreath', 'asuraStrike'] },
      { id: 'stillMountain', name: 'Still mountain', role: 'Tank', desc: 'Guard the front, turn attacks aside and draw enemies off your allies.',
        skills: ['tigerStep', 'stoneStance', 'rootedFeet', 'bellPalm', 'lotusWard', 'quietMind', 'diamondBody'] },
    ],
    passive: { id: 'discipline', name: 'Discipline', desc: 'Every third basic attack that lands and each perfect dodge or parry grants a Spirit Sphere. Hold up to five for 60 s.' },
  },
};

// Cosmetic only. Older heroes have no selection and keep their original model.
export const GENDERS = ['male', 'female'];
export const CLASS_IDS = Object.keys(CLASSES);
