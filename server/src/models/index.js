import mongoose from 'mongoose';
import { IMBUEMENTS, CLASS_IDS, GENDERS, CURRENCY_IDS, DIFFICULTY_IDS, FLAWS, MARKET_KINDS, POTION_IDS, RARITY_IDS, SLOT_IDS, WALLET_KINDS } from '@ascension/shared';

const { Schema, model } = mongoose;
const { ObjectId, Mixed } = Schema.Types;
const count = { type: Number, default: 0, min: 0, validate: Number.isInteger };

/** An account that started with a wallet has no email and no password until its owner adds both. */
const accountSchema = new Schema({
  email: { type: String, required() { return !!this.passwordHash; } },
  passwordHash: { type: String, required() { return !!this.email; } },
  characterId: { type: ObjectId, default: null },
}, { timestamps: true });
// Partial, so that any number of accounts can be without an email. `$gt: ''` means any text; with `$type` in its place
// the database would not use the index to find an email. Named, because it replaces an older `email_1`.
accountSchema.index({ email: 1 }, { name: 'email_unique', unique: true, partialFilterExpression: { email: { $gt: '' } } });
export const Account = model('Account', accountSchema);

const walletLinkSchema = new Schema({
  accountId: { type: ObjectId, required: true },
  kind: { type: String, enum: WALLET_KINDS, required: true },
  /** Always in its one spelling, so that the unique index means one wallet. */
  address: { type: String, required: true },
  /** What the wallet calls itself. Only its owner sees it. */
  name: { type: String, default: null },
}, { timestamps: { createdAt: true, updatedAt: false } });
walletLinkSchema.index({ kind: 1, address: 1 }, { unique: true });
walletLinkSchema.index({ accountId: 1, kind: 1 }, { unique: true });
export const WalletLink = model('WalletLink', walletLinkSchema);

/** A question to a wallet that is still open, or (`join`) the proof of a wallet that no account uses yet. */
const walletChallengeSchema = new Schema({
  /** The nonce. */
  _id: String,
  purpose: { type: String, enum: ['link', 'login', 'join'], required: true },
  kind: { type: String, enum: WALLET_KINDS, required: true },
  /** Who may answer: an account id for `link`, otherwise the hash of a browser's cookie. */
  holder: { type: String, required: true, index: true },
  /** What a Solana wallet was asked to sign, or the exact text for an Ethereum-type one. */
  input: Mixed,
  message: String,
  /** Not known for a Solana question: the wallet chooses the account when it signs. */
  address: String,
  name: String,
  /** The database removes old rows only now and then, so queries check the time as well. */
  expiresAt: { type: Date, required: true, expires: 0 },
}, { versionKey: false });
export const WalletChallenge = model('WalletChallenge', walletChallengeSchema);

export const Character = model('Character', new Schema({
  accountId: { type: ObjectId, required: true, index: true },
  name: { type: String, required: true },
  nameKey: { type: String, required: true, unique: true },
  classId: { type: String, enum: CLASS_IDS, required: true },
  gender: { type: String, enum: GENDERS },
  level: { type: Number, default: 1 },
  exp: count,
  gold: count,
  materials: { ember: count, resin: count, core: count },
  potions: Object.fromEntries(POTION_IDS.map(id => [id, count])),
  arrows: { type: Mixed, default: {} },
  quiver: { type: String, default: null },
  itemKeys: { type: [Mixed], default: [] },
  /** Loose copies by monster ID. Discoveries survive socketing and trade. */
  cards: { type: Mixed, default: {} },
  cardAlbum: [String],
  /** Numeric keys hold clear ranks. An optional allFloorsUnlocked flag grants entry independently. */
  progress: { type: Mixed, default: {} },
  runs: count,
  wins: count,
  /** { [skillId]: level }, and the chosen ones in the order of their keys. Missing on heroes made before skills had levels: see buildOf(). */
  skills: { type: Mixed, default: undefined },
  // Missing job fields indicate a legacy hero. See buildOf() before applying any rewards.
  job: String,
  jobLevel: Number,
  jobExp: Number,
  attrs: Mixed,
  legacyPoints: Number,
  freeStats: Boolean,
  freeSkills: Boolean,
  keySets: { type: [Mixed], default: undefined },
  castRanks: Mixed,
  slots: { type: [String], default: undefined },
  /** Lifetime reaction record. The average is reactionSum / samples. */
  skill: {
    fights: count,
    reactionSum: { type: Number, default: 0, min: 0 },
    samples: count,
    bestReactionMs: { type: Number, default: null },
    perfectDodges: count,
    parries: count,
  },
  /** The fight this hero is in. Claimed with a conditional update, so a hero can only ever be in one. */
  fightId: { type: ObjectId, default: null },
}, { timestamps: true, minimize: false }));

const itemSchema = new Schema({
  characterId: { type: ObjectId, required: true, index: true },
  templateId: { type: String, required: true },
  slot: { type: String, enum: SLOT_IDS, required: true },
  rarity: { type: String, enum: RARITY_IDS, required: true },
  level: { type: Number, required: true },
  stats: { type: Mixed, required: true },
  splitAttack: Boolean,
  subs: { type: [{ _id: false, stat: String, value: Number }], default: [] },
  /** Fixed ring signature or high-rarity equipment power. */
  power: { type: String, default: undefined },
  enhance: { type: Number, default: 0, min: 0, max: 15 },
  /** What failed tries at the forge left on it. Unset while it is whole. */
  flaw: { type: String, enum: FLAWS, default: undefined },
  imprint: { type: String, enum: IMBUEMENTS },
  extraSockets: { type: Number, min: 0, max: 2, default: 0 },
  /** Occupied sockets, in insertion order. */
  cards: [String],
  equipped: { type: Boolean, default: false },
  tradeStatus: { type: String, enum: ['tradable', 'bound', 'listed'], default: 'tradable' },
  /** `shop` is on items from before players had a market of their own. */
  source: { _id: false, kind: { type: String, enum: ['starter', 'drop', 'shop'] }, floorId: Number, difficultyId: String, fightId: ObjectId },
  /** When it was bought from another hero. */
  ownedAt: { type: Date, default: undefined },
  /** Hero level it takes since then: see levelToBuy in the shared rules. */
  needs: { type: Number, default: undefined },
}, { timestamps: { createdAt: true, updatedAt: true } });
// The database itself guarantees one equipped item per slot.
itemSchema.index({ characterId: 1, slot: 1 }, { unique: true, partialFilterExpression: { equipped: true } });
export const Item = model('Item', itemSchema);

const fightSchema = new Schema({
  day: Number,
  from: { type: String, enum: ['entrance', 'stair'] },
  floorId: { type: Number, required: true },
  difficultyId: { type: String, enum: DIFFICULTY_IDS, required: true },
  /**
   * active: running in memory. settling: over, `outcome` saved, rewards being written.
   * won, lost: paid. aborted: ended by an error. abandoned: the server stopped. The last two cost and pay nothing.
   */
  status: { type: String, enum: ['active', 'settling', 'won', 'lost', 'aborted', 'abandoned'], default: 'active', index: true },
  /** Never send seeds to a client. */
  seed: { type: Number, required: true },
  members: [{
    _id: false,
    characterId: { type: ObjectId, required: true },
    name: String,
    classId: String,
    level: Number,
    /** Taken from the hero at the start; what is left goes back when the hero is settled. */
    potions: Object.fromEntries(POTION_IDS.map(id => [id, count])),
    arrows: Mixed,
    /** Loot seed, fixed at the start so that a retried settlement rolls the same items. */
    seed: { type: Number, required: true },
    /** This hero's own result. Set once, together with the rewards. */
    result: { type: Mixed, default: null },
  }],
  /** fight.result from the engine, kept until every hero is settled. */
  outcome: { type: Mixed, default: null },
  endedAt: { type: Date, default: null },
}, { timestamps: true, minimize: false });
export const Fight = model('Fight', fightSchema);

/** One row per paid hero. The unique pair is what makes a reward impossible to grant twice. */
const grantSchema = new Schema({
  fightId: { type: ObjectId, required: true },
  characterId: { type: ObjectId, required: true, index: true },
  floorId: Number,
  difficultyId: String,
  outcome: { type: String, enum: ['won', 'lost'] },
  jobExp: count,
  exp: count,
  gold: count,
  materials: Mixed,
  itemIds: [ObjectId],
  cards: [String],
  performance: Mixed,
  firstClear: Boolean,
}, { timestamps: { createdAt: true, updatedAt: false } });
// Partial, so rows written before fights existed do not collide.
grantSchema.index({ fightId: 1, characterId: 1 }, { unique: true, partialFilterExpression: { fightId: { $exists: true } } });
export const RewardGrant = model('RewardGrant', grantSchema);

/** What is for sale: one piece of gear, or a stack of materials, draughts or loose cards. */
const goods = {
  kind: { type: String, enum: MARKET_KINDS, required: true },
  /** The template of the gear, or the id of the material, draught or card. No two of them are the same. */
  ware: { type: String, required: true },
  itemId: { type: ObjectId },
  /** A copy of the gear as it was listed. It cannot change while it is. */
  item: { type: Mixed },
  /** `floor`: draughts are only for heroes who have cleared no higher one. */
  thing: { type: { _id: false, id: String, count, floor: Number }, default: undefined },
  currency: { type: String, enum: CURRENCY_IDS, required: true },
  price: { type: Number, required: true, min: 1, validate: Number.isInteger },
};

const listingSchema = new Schema({
  ...goods,
  sellerId: { type: ObjectId, required: true },
  seller: { name: String, classId: String },
  rarity: String,
  level: { type: Number, default: 0 },
  /** Numbers to order by: how strong it is for its slot; the price of one, in thousandths; level, then rarity; rarity, then level. */
  strength: { type: Number, default: 0 },
  each: { type: Number, required: true },
  byLevel: { type: Number, default: 0 },
  byRarity: { type: Number, default: 0 },
  /** open: for sale. held: kept for one buyer who is paying outside the game; nothing sets it yet. The others are final. */
  status: { type: String, enum: ['open', 'held', 'sold', 'cancelled', 'expired'], default: 'open' },
  hold: { type: { _id: false, buyerId: ObjectId, until: Date }, default: undefined },
  at: { type: Date, required: true },
  until: { type: Date, required: true },
  /** The sale is kept for ever; what became of the listing itself is of no interest after a while. */
  closedAt: { type: Date, expires: 90 * 86400 },
}, { versionKey: false });
listingSchema.index({ sellerId: 1, status: 1, ware: 1, at: -1 });
const open = { partialFilterExpression: { status: 'open' } };
listingSchema.index({ until: 1 }, open);
// The database itself guarantees that a thing is for sale only once.
listingSchema.index({ itemId: 1 }, { unique: true, partialFilterExpression: { status: 'open', itemId: { $exists: true } } });
/** What a list can be ordered by, and which way. */
export const LISTING_ORDERS = { new: ['at', -1], cheap: ['price', 1], dear: ['price', -1], cheapEach: ['each', 1], dearEach: ['each', -1], level: ['byLevel', -1], rarity: ['byRarity', -1], best: ['strength', -1] };
// The searches in services/market.js name these: one to count and to find what is rare, one to walk along each order.
// All hold what people filter by, so that only what is shown has to be read.
const filters = { kind: 1, ware: 1, rarity: 1, level: 1, strength: 1, price: 1, until: 1 };
listingSchema.index({ ...filters }, { ...open, name: 'wares' });
listingSchema.index({ kind: 1, each: 1, _id: 1, ware: 1, price: 1, until: 1 }, { ...open, name: 'by_each' });
for (const field of ['at', 'price', 'byLevel', 'byRarity', 'strength']) listingSchema.index({ [field]: 1, _id: 1, ...filters, [field]: 1 }, { ...open, name: `by_${field}` });
export const Listing = model('Listing', listingSchema);

/** One row per sale, with everything about it. Written once; only `seen` ever changes. */
const saleFields = {
  ...goods,
  listingId: { type: ObjectId, required: true, unique: true },
  sellerId: { type: ObjectId, required: true },
  buyerId: { type: ObjectId, required: true },
  sellerAccountId: { type: ObjectId, required: true },
  buyerAccountId: { type: ObjectId, required: true },
  sellerName: { type: String },
  buyerName: { type: String },
  rarity: { type: String },
  fee: { type: Number, required: true },
  got: { type: Number, required: true },
  /** Whether the price says something about what the thing is worth: see `counts` in services/market.js. */
  counts: { type: Boolean, required: true },
  at: { type: Date, required: true },
};
const saleSchema = new Schema({
  ...Object.fromEntries(Object.entries(saleFields).map(([name, field]) => [name, { ...field, immutable: true }])),
  seen: { type: Boolean, default: false },
}, { versionKey: false });
for (const op of ['deleteOne', 'deleteMany', 'findOneAndDelete', 'findOneAndReplace', 'replaceOne']) {
  saleSchema.pre(op, () => {
    throw new Error('Sales are never deleted or replaced.');
  });
}
saleSchema.index({ sellerId: 1, at: -1, _id: -1 });
saleSchema.index({ sellerId: 1 }, { name: 'unseen', partialFilterExpression: { seen: false } });
saleSchema.index({ ware: 1, rarity: 1, currency: 1, at: -1 }, { partialFilterExpression: { counts: true } });
saleSchema.index({ buyerAccountId: 1, ware: 1, at: -1 }, { partialFilterExpression: { counts: true } });
export const Sale = model('Sale', saleSchema);
