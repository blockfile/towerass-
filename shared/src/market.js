/** The rules of the Market: players sell what they found to each other. The game itself lists nothing. */
import { CARD_DEFS } from './cards.js';
import { highestCleared } from './floors.js';
import { MAX_LEVEL } from './classes.js';
import { ENHANCE_STEP, MATERIALS, POTIONS, STATS, itemName, levelNeeded, rarityOf, wearableLevel } from './items.js';
import { usualEnhance, usualRarity } from './stats.js';

/** `fee` is the seller's share that leaves the game, `days` how long a listing stays, `floor` the one a hero must have cleared to trade. */
export const MARKET = { fee: 0.025, listings: 20, days: 7, maxPrice: 100_000_000, floor: 1 };
export const MARKET_KINDS = ['gear', 'material', 'potion', 'card'];
/** `best` puts first what would make the asking hero strongest. */
export const MARKET_SORTS = ['new', 'cheap', 'dear', 'level', 'rarity', 'best'];
/** What a listing can ask for. Prices are whole numbers of the smallest unit; `leastFee` is in the same unit. */
export const CURRENCIES = { gold: { id: 'gold', name: 'Gold', fee: MARKET.fee, leastFee: 1 } };
export const CURRENCY_IDS = Object.keys(CURRENCIES);

/** What the Market keeps of a price: rounded up, at least 1, and never the whole price unless that is 1. */
export function feeOf(price, currency = 'gold') {
  const { fee, leastFee } = CURRENCIES[currency];
  // In thousandths, because 0.025 is not exact and would now and then round one too high.
  return Math.min(price, Math.max(leastFee, Math.ceil((price * Math.round(fee * 1000)) / 1000)));
}

/** Why this gear cannot be listed, or null when it can: equipped | bound | listed | socketed. */
export function sellBlock({ equipped, tradeStatus, cards }) {
  if (tradeStatus === 'bound' || tradeStatus === 'listed') return tradeStatus;
  if (cards?.length) return 'socketed';
  return equipped ? 'equipped' : null;
}

/** A new hero can look around. Trading starts with the first floor, or new accounts would be worth their starting Gold. */
export const canTrade = ({ progress }) => highestCleared(progress ?? {}) >= MARKET.floor;

const bare = (level) => STATS.atk.base + STATS.atk.perLevel * level;
/** How strong a piece is for its slot: level, rarity and enhancement in one number. */
export const strengthOf = ({ level, rarity, enhance = 0 }) => bare(level) * rarityOf(rarity).mult * (1 + ENHANCE_STEP * enhance);
/** How strong the gear of an ordinary climber is at an item level. */
const usualStrength = (level) => bare(level) * usualRarity(level) * usualEnhance(level);
/** The strongest a hero of this level can wear of what others sell. */
export const wearableStrength = (heroLevel) => (heroLevel >= MAX_LEVEL ? Infinity : usualStrength(wearableLevel(heroLevel)));

/**
 * Hero level it takes to wear a piece bought from somebody. Rarity and enhancement count, or a new hero could buy their way
 * up: it goes by the item level at which an ordinary climber's gear is as strong. Found gear goes by levelNeeded alone.
 */
export function levelToBuy(item) {
  let like = item.level;
  while (levelNeeded({ level: like }) < MAX_LEVEL && usualStrength(like) < strengthOf(item)) like++;
  return levelNeeded({ level: like });
}
/** `needs` was written on the piece when it was bought, so enhancing it later changes nothing. */
export const levelToWear = (item) => item.needs ?? levelNeeded(item);

/** Draughts work the same for everybody, but the Still asks more of whoever climbed higher. So they are not sold upwards. */
export const tooWeak = (thing, hero) => thing?.floor !== undefined && highestCleared(hero.progress ?? {}) > thing.floor;

const THINGS = { ...MATERIALS, ...POTIONS };
export const kindOfThing = (id) => Object.hasOwn(CARD_DEFS, id) ? 'card' : Object.hasOwn(MATERIALS, id) ? 'material' : 'potion';
export const thingName = (id) => THINGS[id]?.name ?? `${CARD_DEFS[id].name} card`;

/** What a listing or a sale is about, in words: "Heartwood saber +3", "Ember shard × 40". */
export function goodsName({ item, thing }) {
  if (item) return `${itemName(item)}${item.enhance ? ` +${item.enhance}` : ''}`;
  const name = thingName(thing.id);
  return thing.count === 1 ? name : `${name} × ${thing.count.toLocaleString('en-US')}`;
}
