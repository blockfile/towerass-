import { CLASSES, MAX_LEVEL } from './classes.js';
import { difficultyOf, regionOf } from './floors.js';
import { LOOT_ROWS, WEAPON_KINDS } from './loot/index.js';
import { traitsOf } from './traits.js';
import { SECRET_KEEPERS } from './discoveries.js';
import { RELIC_ROWS, powerFrom } from './relics.js';

/**
 * `power` is how much of a power of the relics a find of this rarity brings along, in shares. A relic has its own instead.
 * How often each is found: drops.js. Players read Mythical where the data says epic, because saved items carry that id.
 */
export const RARITIES = [
  { id: 'common', name: 'Common', mult: 1, subs: 0, value: 1 },
  { id: 'uncommon', name: 'Uncommon', mult: 1.14, subs: 1, value: 1.6 },
  { id: 'rare', name: 'Rare', mult: 1.32, subs: 2, value: 3 },
  { id: 'epic', name: 'Mythical', mult: 1.55, subs: 3, value: 7, power: 0.5 },
  { id: 'legendary', name: 'Legendary', mult: 1.85, subs: 4, value: 16, power: 1 },
];
export const RARITY_IDS = RARITIES.map((r) => r.id);
export const rarityOf = (id) => RARITIES.find((r) => r.id === id);
export const rarityRank = (id) => RARITY_IDS.indexOf(id);

export const STATS = {
  atk: { name: 'ATK', base: 2.5, perLevel: 0.62 },
  matk: { name: 'M.ATK', base: 2.5, perLevel: 0.62 },
  hp: { name: 'HP', base: 18, perLevel: 6 },
  def: { name: 'Defense', base: 3, perLevel: 0.78 },
  crit: { name: 'Crit rate', base: 1.5, perLevel: 0.06, pct: true },
  critDmg: { name: 'Crit damage', base: 4, perLevel: 0.25, pct: true },
  speed: { name: 'Speed', base: 1.6, perLevel: 0.06 },
  mana: { name: 'Mana', base: 6, perLevel: 0.8 },
  cdr: { name: 'Cooldown reduction', base: 1.1, perLevel: .012, pct: true },
};
export const STAT_IDS = Object.keys(STATS);

/**
 * The slots, and the ways a piece can lean in each: its fixed stats, as multiples of the stat's level curve, named after the
 * stat it has more of than the others. All ways of a slot are worth the same (see the tests). The first is the plain one,
 * which enemies are measured against.
 */
export const SLOTS = {
  weapon: { id: 'weapon', name: 'Weapon', leans: { atk: { atk: 2.3 }, crit: { atk: 1.9, crit: 0.85 }, speed: { atk: 2.05, speed: 1.2 } } },
  helmet: { id: 'helmet', name: 'Helmet', leans: { hp: { hp: 1.1, def: 0.5 }, mana: { mana: 0.9, def: 1 }, crit: { crit: 0.5, hp: 1, def: 0.3 } } },
  armor: { id: 'armor', name: 'Armor', leans: { def: { def: 1.4, hp: 0.9 }, hp: { hp: 1.6, def: 0.5 }, speed: { speed: 0.8, hp: 1.1, def: 0.9 } } },
  gloves: { id: 'gloves', name: 'Gloves', leans: { crit: { atk: 0.8, crit: 0.4 }, speed: { atk: 0.8, speed: 0.9 }, atk: { atk: 1 } } },
  boots: { id: 'boots', name: 'Boots', leans: { speed: { speed: 1.6, def: 0.4 }, def: { def: 0.55, speed: 0.8 }, hp: { hp: 0.5, speed: 0.8 } } },
  ring: { id: 'ring', name: 'Ring', leans: { crit: { crit: 1.5, atk: 0.3 }, critDmg: { critDmg: 1.3, atk: 0.4 }, mana: { mana: 0.8, atk: 0.2 } } },
  necklace: { id: 'necklace', name: 'Necklace', leans: { mana: { mana: 1.5, hp: 0.7 }, hp: { hp: 0.95, mana: 1.1 }, def: { def: 0.85, mana: 1.1, hp: 0.3 } } },
  artifact: { id: 'artifact', name: 'Artifact', leans: { critDmg: { critDmg: 1.6, atk: 0.35 }, crit: { crit: 1.6, atk: 0.35 }, atk: { atk: 0.75, critDmg: 0.4 } } },
};
export const SLOT_IDS = Object.keys(SLOTS);

const pieceOf = (id, floor, name, kind, lean) => {
  const weapon = WEAPON_KINDS.includes(kind);
  return { id, name, slot: weapon ? 'weapon' : kind, region: regionOf(floor).id, floor, lean, ...(weapon && { weapon: kind }) };
};
/**
 * Everything there is to wear: { id, name, slot, region, floor, lean, weapon?, boss?, power? }.
 *   floor   the only one it is found on             lean   which of SLOTS[slot].leans it has
 *   weapon  its kind, which decides the class       boss   who leaves this relic behind
 *   power   mods the relic gives while worn, see relics.js
 */
export const ITEM_TEMPLATES = Object.fromEntries([
  ...Object.entries(LOOT_ROWS).flatMap(([floor, rows]) => rows.filter(([, name]) => name).map(([id, ...row]) => pieceOf(id, Number(floor), ...row))),
  ...RELIC_ROWS.map(([boss, name, slot, lean, power], i) => ({ ...pieceOf(`b.${boss}`, i + 1, name, slot, lean), boss, power: powerFrom(power) })),
  ...Object.entries(SECRET_KEEPERS).map(([floor, v]) => ({ ...pieceOf(v.gear, Number(floor), v.title, 'necklace', v.lean), keeper: v.name, power: powerFrom(v.power) })),
].map((x) => [x.id, x]));

// A binding belongs to the template. W denotes each of the class weapons for that floor.
const bindings = [
  [50, 'b.regentOfNothing', 'elsewhere'],
  [51, 'W', 'thirdStroke'],
  [52, 'necklace', 'smallSips'],
  [53, 'helmet', 'longArm'],
  [54, 'b.taster', 'finishingTouch'],
  [56, 'b.oathkeeper', 'coldHandshake'],
  [57, 'gloves', 'returnToSender'],
  [58, 'boots', 'behindYou'],
  [59, 'b.headsman', 'drinkFirst'],
  [60, 'boots', 'burntGround'],
  [61, 'W', 'onTheRun'],
  [62, 'gloves', 'notAnotherWord'],
  [63, 'W', 'itComesBack'],
  [65, 'boots', 'thinIce'],
  [66, 'necklace', 'putItDown'],
  [67, 'b.paymaster', 'comeCloser'],
  [68, 'b.jester', 'standIn'],
  [70, 'b.kingRain', 'spilledCup'],
  [71, 'W', 'rightDistance'],
  [72, 'boots', 'longGlide'],
  [74, 'gloves', 'armsLength'],
  [75, 'b.kingOfKings', 'bothFeet'],
  [76, 'b.omission', 'smallSips'],
  [78, 'b.devourHour', 'onTheRun'],
  [80, 'b.proof', 'returnToSender'],
  [82, 'gloves', 'notAnotherWord'],
  [83, 'W', 'thirdStroke'],
  [84, 'boots', 'behindYou'],
  [85, 'gloves', 'coldHandshake'],
  [86, 'boots', 'thinIce'],
  [87, 'W', 'itComesBack'],
  [88, 'b.sorrowEngine', 'putItDown'],
  [89, 'necklace', 'spilledCup'],
  [90, 'gloves', 'comeCloser'],
  [91, 'boots', 'burntGround'],
  [92, 'b.gravity', 'rightDistance'],
  [93, 'b.legion', 'longArm'],
  [94, 'b.secondGatekeeper', 'drinkFirst'],
  [95, 'b.victorious', 'standIn'],
  [96, 'boots', 'elsewhere'],
  [97, 'gloves', 'armsLength'],
  [98, 'b.firstVoice', 'finishingTouch'],
  [100, 'boots', 'longGlide'],
];
for (const [floor, kind, id] of bindings) {
  for (const t of Object.values(ITEM_TEMPLATES)) {
    if (t.floor === floor && (t.boss ? kind === t.id : kind === 'W' ? t.weapon : kind === t.slot)) t.bound = id;
  }
}

/** The relic a boss leaves behind. Slightly stronger than other items of the same rarity. */
export const relicOf = (bossId) => ITEM_TEMPLATES[`b.${bossId}`];
/** Chance that a win brings each hero this relic. */
export const relicChance = (difficultyId) => difficultyOf(difficultyId).relic / 100;

/** The place of a kind on this floor or on the nearest one of its region that has it, the lower one of two: [id, name, kind, leaning]. */
export function nearestPlace(floorId, kind, ok = () => true) {
  const [first, last] = regionOf(floorId).floors;
  const near = Array.from({ length: last - first + 1 }, (_, i) => first + i).sort((a, b) => Math.abs(a - floorId) - Math.abs(b - floorId) || a - b);
  for (const id of near) {
    const row = LOOT_ROWS[id].find((r) => r[2] === kind && ok(r));
    if (row) return row;
  }
  return null;
}
/** What can be found on a floor besides the relic of its boss. With `weapon`, only what the class with that weapon can use. */
export const lootOf = (floorId, weapon) => LOOT_ROWS[floorId]
  .map(([id, name, kind]) => ITEM_TEMPLATES[name ? id : nearestPlace(floorId, kind, (r) => r[1])[0]])
  .filter((t) => !weapon || !t.weapon || t.weapon === weapon);

/** What a hero visibly wears, reduced to what the model needs: { [slot]: { id, rarity, enhance, region } }. */
export const lookOf = (items) => Object.fromEntries(items.map(({ slot, rarity, enhance, templateId }) => [slot, { id: templateId, rarity, enhance, region: ITEM_TEMPLATES[templateId].region }]));

export const MATERIALS = {
  ember: { id: 'ember', name: 'Ember shard', desc: 'Enhances gear to +4.', source: 'Clear any Tower floor.' },
  resin: { id: 'resin', name: 'Echo resin', desc: 'Enhances gear past +4.', source: 'Clear Tower floor 6 or higher.' },
  core: { id: 'core', name: 'Guardian core', desc: 'Enhances gear past +10.', source: 'Bosses can drop cores from floor 11. Every fifth floor awards a first-clear bonus.' },
};
export const MATERIAL_IDS = Object.keys(MATERIALS);

export const POTIONS = {
  health: { id: 'health', pool: 'health', name: 'Health draught', desc: 'Recover 40% of maximum HP.', hpPct: 0.4 },
  mana: { id: 'mana', pool: 'mana', name: 'Mana draught', desc: 'Recover 60% of maximum mana.', manaPct: 0.6 },
  fullMana: { id: 'fullMana', pool: 'mana', name: 'Full MP draught', desc: 'Recover 100% of maximum mana.', manaPct: 1 },
};
export const POTION_IDS = Object.keys(POTIONS);
/** Maximum bottles of each kind a hero can bring through the whole dungeon. */
export const POTIONS_PER_RUN = 15;

/** Older characters and in-progress fights may lack newer draughts. */
export function potionStock(stock, limit = Infinity) {
  return Object.fromEntries(POTION_IDS.map(id => [id, Math.min(limit, stock?.[id] ?? 0)]));
}

const round = (stat, v) => (STATS[stat].pct || stat === 'speed' ? Math.round(v * 10) / 10 : Math.round(v));
const curve = (stat, level) => STATS[stat].base + STATS[stat].perLevel * level;

const wielders = Object.fromEntries(Object.values(CLASSES).map(c => [c.weapon, c]));
export const weaponClass = (weapon) => wielders[weapon];

/** Rarity unlocks the next fixed trait. No part of a piece depends on its finder or the loot RNG. */
export function itemProfile(template, rarity) {
  const { weapon, slot, lean, boss, bound } = template;
  const { affinity, signature, main, order, weights: fixed } = traitsOf(template);
  const r = rarityOf(rarity);
  const ring = slot === 'ring' && !boss;
  const weights = ring ? { [main]: { hp: 1.55, def: 1.3, speed: 1.6, mana: 1.8, atk: .98, matk: 1.08, crit: 2.1, critDmg: 1.85 }[main] }
    : { ...(fixed ?? SLOTS[slot].leans[lean]) };
  if (weapon === 'staff' || weapon === 'grimoire') {
    weights.matk = weights.atk * 1.08;
    delete weights.atk;
    if (weights.crit) {
      weights.mana = weights.crit;
      delete weights.crit;
    }
  } else if (weights.atk && (weapon === 'lute' || weapon === 'mace')) {
    weights.matk = weights.atk * 1.05;
  } else if (!ring && weights.atk && lean === 'mana') {
    weights.matk = weights.atk * 1.25;
    delete weights.atk;
  }
  const subs = [...new Set([...order, 'cdr', 'hp', 'def', 'mana', 'speed'])].filter(stat => !(stat in weights)).slice(0, r.subs);
  const power = !template.power && !bound && (ring || r.power) ? signature : undefined;
  return { affinity, weights, subs, power };
}

/** The caller rolls the drop, rarity and level. This function only materializes that fixed recipe. */
export function makeItem({ templateId, rarity, level }) {
  const template = ITEM_TEMPLATES[templateId];
  const { weights, subs, power } = itemProfile(template, rarity);
  const r = rarityOf(rarity);
  const stats = {};
  for (const [stat, mult] of Object.entries(weights)) {
    stats[stat] = Math.max(1, round(stat, curve(stat, level) * mult * r.mult * (template.boss ? 1.05 : 1)));
  }
  const extra = subs.map(stat => ({ stat, value: Math.max(1, round(stat, curve(stat, level) * .42 * r.mult)) }));
  return { templateId, slot: template.slot, rarity, level, stats, subs: extra, splitAttack: true, ...(power && { power }), enhance: 0 };
}

// Keep the public loot API for simulation tools and older clients.
export const rollItem = (_rng, spec) => makeItem(spec);

/** Rings carry their signature from Common onward. Relic and binding effects stay hand-authored. */
export function modsOfItem({ templateId, rarity, power }) {
  const t = ITEM_TEMPLATES[templateId];
  if (t.power) return t.power;
  if (!power) return {};
  const shares = t.slot === 'ring' ? .6 + .1 * rarityRank(rarity) : rarityOf(rarity).power;
  return powerFrom(power, shares);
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
  // Legacy gear granted its full attack to spells, including any enhanced substat.
  if (!item.splitAttack && out.atk != null) out.matk ??= out.atk;
  return out;
}

export const itemName = (item) => ITEM_TEMPLATES[item.templateId].name;
export function canEquip(classWeapon, item) {
  const { weapon } = ITEM_TEMPLATES[item.templateId];
  return !weapon || weapon === classWeapon;
}

/**
 * Hero level it takes to put a piece on: twelve below its own, or a quarter of its own where that is more. Whatever a hero
 * finds on a floor and difficulty that is open to them, they can wear at once: `node scripts/career.mjs levels` in the server shows it.
 */
export const levelNeeded = (item) => Math.min(MAX_LEVEL, Math.max(1 + Math.floor(item.level / 4), item.level - 12));
/** The highest item level a hero of this level can put on. */
export const wearableLevel = (heroLevel) => (heroLevel >= MAX_LEVEL ? Infinity : Math.min(4 * heroLevel - 1, heroLevel + 12));
