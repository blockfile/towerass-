import mongoose from 'mongoose';
import { CLASS_IDS, DIFFICULTY_IDS, RARITY_IDS, SLOT_IDS, WALLET_KINDS } from '@ascension/shared';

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
  level: { type: Number, default: 1 },
  exp: count,
  gold: count,
  materials: { ember: count, resin: count, core: count },
  potions: { health: count, mana: count },
  /** { [floorId]: number of difficulties cleared } */
  progress: { type: Mixed, default: {} },
  runs: count,
  wins: count,
  /** { [skillId]: level }, and the chosen ones in the order of their keys. Missing on heroes made before skills had levels: see buildOf(). */
  skills: { type: Mixed, default: undefined },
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
  subs: { type: [{ _id: false, stat: String, value: Number }], default: [] },
  enhance: { type: Number, default: 0, min: 0, max: 15 },
  failStreak: count,
  equipped: { type: Boolean, default: false },
  tradeStatus: { type: String, enum: ['tradable', 'bound', 'listed'], default: 'tradable' },
  source: { _id: false, kind: { type: String, enum: ['starter', 'drop', 'shop'] }, floorId: Number, difficultyId: String, fightId: ObjectId },
}, { timestamps: { createdAt: true, updatedAt: true } });
// The database itself guarantees one equipped item per slot.
itemSchema.index({ characterId: 1, slot: 1 }, { unique: true, partialFilterExpression: { equipped: true } });
export const Item = model('Item', itemSchema);

const fightSchema = new Schema({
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
    potions: { health: count, mana: count },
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
  exp: count,
  gold: count,
  materials: Mixed,
  itemIds: [ObjectId],
  performance: Mixed,
  firstClear: Boolean,
}, { timestamps: { createdAt: true, updatedAt: false } });
// Partial, so rows written before fights existed do not collide.
grantSchema.index({ fightId: 1, characterId: 1 }, { unique: true, partialFilterExpression: { fightId: { $exists: true } } });
export const RewardGrant = model('RewardGrant', grantSchema);
