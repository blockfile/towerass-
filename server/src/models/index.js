import mongoose from 'mongoose';
import { CLASS_IDS, DIFFICULTY_IDS, RARITY_IDS, SLOT_IDS } from '@ascension/shared';

const { Schema, model } = mongoose;
const { ObjectId, Mixed } = Schema.Types;
const count = { type: Number, default: 0, min: 0, validate: Number.isInteger };

export const Account = model('Account', new Schema({
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  characterId: { type: ObjectId, default: null },
}, { timestamps: true }));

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
