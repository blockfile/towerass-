/**
 * Every floor has loot of its own now. Before, a whole region shared one set, so bags hold the same piece several times under
 * different floors. This turns each of those into the piece of the floor it was found on, or of the nearest floor of the
 * region that has its kind. Name and picture change; every number stays.
 *
 *   node scripts/spread-loot.mjs --db mongodb://127.0.0.1:<port>/?directConnection=true            says what it would do
 *   node scripts/spread-loot.mjs --db mongodb://127.0.0.1:<port>/?directConnection=true --write    does it
 *
 * The database has to be named, because several copies of the game can run on one computer. The game's own one is there
 * while the server runs, on MONGO_DEV_PORT. Without --write nothing at all is written, not even an index.
 *
 * Starting gear, relics and what came from the old shop stay as they are, and so does what is on the market right now, because
 * its listing names it. What was found where the loot is not finished waits. It can run any number of times: a piece that is
 * where it belongs is left alone, so a later run only picks up what was listed or waiting.
 */
import { parseArgs } from 'node:util';
import mongoose from 'mongoose';
import { ITEM_TEMPLATES, itemName, nearestPlace } from '@ascension/shared';
import { Item } from '../src/models/index.js';

/** The template an item should have: its own when it stays as it is, or null while the place it belongs to has no name yet. */
export function pieceFor({ templateId, source }) {
  const t = ITEM_TEMPLATES[templateId];
  if (t.boss || t.keeper || source?.kind !== 'drop' || !source.floorId) return templateId;
  const [id, name] = nearestPlace(source.floorId, t.weapon ?? t.slot);
  return name ? id : null;
}

/** Counts what changes: { moves: { 'from > to': number }, moved, stays, waiting, listed }. Changes nothing unless `write`. */
export async function spreadLoot({ write = false } = {}) {
  const out = { moves: {}, moved: 0, stays: 0, waiting: 0, listed: 0 };
  let batch = [];
  const save = async () => {
    if (batch.length) await Item.bulkWrite(batch, { ordered: false, timestamps: false });
    batch = [];
  };
  for await (const item of Item.find().select('templateId source tradeStatus').lean().cursor()) {
    const to = pieceFor(item);
    if (to === null) out.waiting += 1;
    else if (to === item.templateId) out.stays += 1;
    else if (item.tradeStatus === 'listed') out.listed += 1;
    else {
      const move = `${item.templateId} > ${to}`;
      out.moves[move] = (out.moves[move] ?? 0) + 1;
      out.moved += 1;
      // Only if it is still as it was a moment ago: the game may be running.
      if (write) batch.push({ updateOne: { filter: { _id: item._id, templateId: item.templateId, tradeStatus: { $ne: 'listed' } }, update: { $set: { templateId: to } } } });
      if (batch.length >= 500) await save();
    }
  }
  await save();
  return out;
}

if (process.argv[1]?.endsWith('spread-loot.mjs')) {
  const { values: { db, name, write } } = parseArgs({ options: { db: { type: 'string' }, name: { type: 'string', default: 'ascension' }, write: { type: 'boolean', default: false } } });
  if (!db) {
    console.error('Say which database with --db, for example --db "mongodb://127.0.0.1:<port>/?directConnection=true".');
    process.exit(1);
  }
  try {
    // Otherwise connecting alone would create missing collections and indexes.
    await mongoose.connect(db, { dbName: name, serverSelectionTimeoutMS: 5000, autoCreate: false, autoIndex: false });
  } catch (err) {
    console.error(`The database does not answer: ${err.message}`);
    process.exit(1);
  }
  console.log(`Database ${name} at ${mongoose.connection.host}:${mongoose.connection.port}`);
  const { moves, moved, stays, waiting, listed } = await spreadLoot({ write });
  for (const [move, n] of Object.entries(moves).sort()) {
    const [from, to] = move.split(' > ').map((templateId) => itemName({ templateId }));
    console.log(`${String(n).padStart(6)}  ${from} -> ${to}`);
  }
  console.log(`${write ? 'Changed' : 'Would change'} ${moved}. ${stays} stay as they are, ${listed} are on the market, ${waiting} wait for loot that is not finished.`);
  if (!write && moved) console.log('Nothing has been changed yet. Run it again with --write to do it.');
  await mongoose.disconnect();
}
