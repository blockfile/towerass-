export const RARITIES = [
  { id: 'common', name: 'Common', chance: 0.65, mult: 1, subs: 0, value: 1 },
  { id: 'uncommon', name: 'Uncommon', chance: 0.23, mult: 1.14, subs: 1, value: 1.6 },
  { id: 'rare', name: 'Rare', chance: 0.09, mult: 1.32, subs: 2, value: 3 },
  { id: 'epic', name: 'Epic', chance: 0.025, mult: 1.55, subs: 3, value: 7 },
  { id: 'legendary', name: 'Legendary', chance: 0.005, mult: 1.85, subs: 4, value: 16 },
];
export const RARITY_IDS = RARITIES.map((r) => r.id);
export const rarityOf = (id) => RARITIES.find((r) => r.id === id);
export const rarityRank = (id) => RARITY_IDS.indexOf(id);

export const STATS = {
  atk: { name: 'Attack', base: 2.5, perLevel: 0.62 },
  hp: { name: 'HP', base: 18, perLevel: 6 },
  def: { name: 'Defense', base: 3, perLevel: 0.78 },
  crit: { name: 'Crit rate', base: 1.5, perLevel: 0.06, pct: true },
  critDmg: { name: 'Crit damage', base: 4, perLevel: 0.25, pct: true },
  speed: { name: 'Speed', base: 1.6, perLevel: 0.06 },
  mana: { name: 'Mana', base: 6, perLevel: 0.8 },
};
export const STAT_IDS = Object.keys(STATS);

/** Fixed stats of each slot, as multiples of the stat's level curve. */
export const SLOTS = {
  weapon: { id: 'weapon', name: 'Weapon', main: { atk: 2.3 } },
  helmet: { id: 'helmet', name: 'Helmet', main: { hp: 1.1, def: 0.5 } },
  armor: { id: 'armor', name: 'Armor', main: { def: 1.4, hp: 0.9 } },
  gloves: { id: 'gloves', name: 'Gloves', main: { atk: 0.8, crit: 0.4 } },
  boots: { id: 'boots', name: 'Boots', main: { speed: 1.6, def: 0.4 } },
  ring: { id: 'ring', name: 'Ring', main: { crit: 1.5, atk: 0.3 } },
  necklace: { id: 'necklace', name: 'Necklace', main: { mana: 1.5, hp: 0.7 } },
  artifact: { id: 'artifact', name: 'Artifact', main: { critDmg: 1.6, atk: 0.35 } },
};
export const SLOT_IDS = Object.keys(SLOTS);

/** Names per region, in the order: sword, daggers, staff, mace, lute, helmet, armor, gloves, boots, ring, necklace, artifact. */
const SETS = {
  entrance: ['en', 'Sentry’s blade', 'Drainwater knives', 'Lampkeeper’s staff', 'Chapel mace', 'Watchman’s lute', 'Dented visor', 'Barracks mail', 'Gate-rope gloves', 'Wading boots', 'Sergeant’s band', 'Cold-lamp pendant', 'Unlit wick'],
  forest: ['fo', 'Heartwood saber', 'Silkcutters', 'Listening branch', 'Moonbell mace', 'Singing bough', 'Bark crown', 'Mossplate', 'Briar grips', 'Quietstep boots', 'Growth ring', 'Firefly locket', 'Bottled echo'],
  wastes: ['wa', 'Kesh’s falchion', 'Vulture talons', 'Glassblower’s rod', 'Salt gavel', 'Bone-strung oud', 'Sunblind hood', 'Dunewalker plate', 'Pilgrim’s wraps', 'Red road sandals', 'Marrow ring', 'Dried rose', 'Jar of noon'],
  abyss: ['ab', 'Tideglass sword', 'Eel fangs', 'Coral scepter', 'Anchor maul', 'Conch lyre', 'Diver’s bell', 'Barnacle mail', 'Pearl-diver’s gloves', 'Lead-soled boots', 'Nacre loop', 'Drowned rosary', 'Lure-light'],
  frost: ['fr', 'Icebound cutlass', 'Shiver and Shard', 'Aurora distaff', 'Frozen clapper', 'Icicle harp', 'Rime helm', 'Hallfather’s hide', 'White fur mitts', 'Snowblind greaves', 'Census ring', 'Breath in amber', 'Unmelting flake'],
  celestial: ['ce', 'Meridian blade', 'Twin crescents', 'Orrery staff', 'Comet mace', 'Strings of light', 'Circlet of small moons', 'Starchart mantle', 'Weightless gauntlets', 'Falling-stair boots', 'Orbit band', 'Unfinished star', 'Pocket constellation'],
  kings: ['ki', 'Oath of the Eleventh', 'The Taster’s forks', 'Archivist’s rule', 'Royal Stamp', 'The Fool’s inheritance', 'Borrowed crown', 'Coronation plate', 'Headsman’s gloves', 'Carpet-treaders', 'Signet of errors', 'Chain of office', 'Dynasty bust'],
  unknown: ['un', 'Last argument', 'Left and Other', 'The Undecided bough', 'Therefore', 'The lute that starts first', 'Halo, used', 'Coat of corners', 'Someone’s hands', 'Boots facing back', 'Ring with no inside', 'Your first tooth', 'Blank drawing'],
};
const KINDS = [['sword', 'weapon'], ['daggers', 'weapon'], ['staff', 'weapon'], ['mace', 'weapon'], ['lute', 'weapon'], ['helmet', 'helmet'], ['armor', 'armor'], ['gloves', 'gloves'], ['boots', 'boots'], ['ring', 'ring'], ['necklace', 'necklace'], ['artifact', 'artifact']];

/** One relic per milestone boss. Slightly stronger than other items of the same rarity. */
const RELICS = [
  ['b.gatekeeper', 'The First Key', 'artifact', 'entrance', 'gatekeeper'],
  ['b.lampkeeper', 'Cold flame', 'necklace', 'entrance', 'lampkeeper'],
  ['b.eldergrove', 'Heart of the Eldergrove', 'armor', 'forest', 'eldergrove'],
  ['b.embermaw', 'Embermaw’s tooth', 'artifact', 'wastes', 'embermaw'],
  ['b.kingBelow', 'Crown of the drowned', 'helmet', 'abyss', 'kingBelow'],
  ['b.winterQueen', 'Her favourite season', 'ring', 'frost', 'winterQueen'],
  ['b.regentOfNothing', 'Wings of the vacant heaven', 'boots', 'celestial', 'regentOfNothing'],
  ['b.kingAsh', 'Hands of ash', 'gloves', 'kings', 'kingAsh'],
  ['b.kingRain', 'Rain, collected', 'necklace', 'kings', 'kingRain'],
  ['b.kingOfKings', 'The footstool', 'boots', 'kings', 'kingOfKings'],
  ['b.firstAscender', 'Ysolde’s warning', 'ring', 'unknown', 'firstAscender'],
  ['b.theAscendant', 'What the Tower held', 'artifact', 'unknown', 'theAscendant'],
];

export const ITEM_TEMPLATES = Object.fromEntries([
  ...Object.entries(SETS).flatMap(([region, [prefix, ...names]]) =>
    KINDS.map(([kind, slot], i) => ({ id: `${prefix}.${kind}`, name: names[i], slot, region, ...(slot === 'weapon' && { weapon: kind }) }))),
  ...RELICS.map(([id, name, slot, region, boss]) => ({ id, name, slot, region, boss })),
].map((x) => [x.id, x]));

export const MATERIALS = {
  ember: { id: 'ember', name: 'Ember shard', desc: 'Enhances gear to +5. Found on every floor.' },
  resin: { id: 'resin', name: 'Echo resin', desc: 'Enhances gear past +5. Found from floor 6 up.' },
  core: { id: 'core', name: 'Guardian core', desc: 'Enhances gear past +10. Bosses drop it from floor 11 up.' },
};
export const MATERIAL_IDS = Object.keys(MATERIALS);

export const POTIONS = {
  health: { id: 'health', name: 'Health draught', desc: 'Recover 40% of maximum HP.', hpPct: 0.4 },
  mana: { id: 'mana', name: 'Mana draught', desc: 'Recover 60% of maximum mana.', manaPct: 0.6 },
};
export const POTION_IDS = Object.keys(POTIONS);
export const POTIONS_PER_RUN = 3;

const round = (stat, v) => (STATS[stat].pct || stat === 'speed' ? Math.round(v * 10) / 10 : Math.round(v));
const curve = (stat, level) => STATS[stat].base + STATS[stat].perLevel * level;

/** Roll a new item (no owner or id yet). */
export function rollItem(rng, { templateId, rarity, level }) {
  const template = ITEM_TEMPLATES[templateId];
  const r = rarityOf(rarity);
  const bonus = template.boss ? 1.1 : 1;
  const stats = {};
  for (const [stat, mult] of Object.entries(SLOTS[template.slot].main)) {
    stats[stat] = round(stat, curve(stat, level) * mult * r.mult * bonus * rng.range(0.94, 1.06));
  }
  const pool = STAT_IDS.filter((s) => !(s in stats));
  const subs = [];
  for (let i = 0; i < r.subs && pool.length; i++) {
    const stat = pool.splice(rng.int(0, pool.length - 1), 1)[0];
    subs.push({ stat, value: Math.max(1, round(stat, curve(stat, level) * 0.42 * r.mult * rng.range(0.85, 1.15))) });
  }
  return { templateId, slot: template.slot, rarity, level, stats, subs, enhance: 0, failStreak: 0 };
}

export const MAX_ENHANCE = 15;
export const ENHANCE_STEP = 0.07;

/** Total stats of an item, enhancement included. */
export function itemStats(item) {
  const mult = 1 + ENHANCE_STEP * (item.enhance ?? 0);
  const out = {};
  const add = (stat, v) => (out[stat] = round(stat, (out[stat] ?? 0) + v * mult));
  for (const [stat, v] of Object.entries(item.stats)) add(stat, v);
  for (const s of item.subs ?? []) add(s.stat, s.value);
  return out;
}

export const itemName = (item) => ITEM_TEMPLATES[item.templateId].name;
export function canEquip(classWeapon, item) {
  const { weapon } = ITEM_TEMPLATES[item.templateId];
  return !weapon || weapon === classWeapon;
}
