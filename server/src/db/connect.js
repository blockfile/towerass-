import fs from 'node:fs';
import { createRequire } from 'node:module';
import { setTimeout as sleep } from 'node:timers/promises';
import mongoose from 'mongoose';
import { log } from '../lib/logger.js';
import { Account } from '../models/index.js';

const require = createRequire(import.meta.url);

/**
 * mongodb-memory-server, loaded only when needed (development and tests).
 * The stock class re-configures an already initialized replica set, which drops the connection when the data folder
 * is reused. This one just waits for the node to become primary.
 */
function persistentReplSetClass() {
  const { MongoMemoryReplSet, MongoMemoryReplSetStates } = require('mongodb-memory-server-core/lib/MongoMemoryReplSet.js');
  return class PersistentReplSet extends MongoMemoryReplSet {
    async _initReplSet() {
      const client = await mongoose.mongo.MongoClient.connect(this.servers[0].getUri(), { directConnection: true });
      let initialized = false;
      try {
        await client.db('admin').command({ replSetGetStatus: 1 });
        initialized = true;
      } catch (err) {
        if (err?.code !== 94) throw err;
      } finally {
        await client.close();
      }
      if (!initialized) return super._initReplSet();
      await this._waitForPrimary(undefined, 'persisted replica set');
      this.stateChange(MongoMemoryReplSetStates.running);
      return undefined;
    }
  };
}

/** Single-node embedded replica set (transactions need a replica set). */
export async function startEmbedded({ dbPath, port } = {}) {
  const ReplSet = persistentReplSetClass();
  const instance = { storageEngine: 'wiredTiger', ...(port && { port }), ...(dbPath && { dbPath }) };
  if (dbPath) fs.mkdirSync(dbPath, { recursive: true });
  for (let attempt = 1; ; attempt++) {
    try {
      return await ReplSet.create({ replSet: { count: 1, name: 'ascension', storageEngine: 'wiredTiger' }, instanceOpts: [instance] });
    } catch (err) {
      // After a hard restart the previous mongod can hold the port or data folder for a moment.
      if (attempt === 8) throw err;
      log.warn(`embedded MongoDB: attempt ${attempt} failed (${err.message})`);
      await sleep(600 * attempt);
    }
  }
}

export async function connectDb(config) {
  if (config.mongodbUri) {
    await mongoose.connect(config.mongodbUri, { dbName: config.mongoDbName });
    log.info('connected to MongoDB');
    return { stop: () => mongoose.disconnect() };
  }
  if (config.production) throw new Error('MONGODB_URI is required in production.');
  log.info('MONGODB_URI is not set: starting the embedded database (the first start downloads it)');
  const rs = await startEmbedded({ dbPath: config.mongoDevDataDir, port: config.mongoDevPort });
  await mongoose.connect(rs.getUri(), { dbName: config.mongoDbName });
  return {
    stop: async () => {
      await mongoose.disconnect();
      await rs.stop({ doCleanup: false });
    },
  };
}

/**
 * Email used to be required, with an index that lets only one account be without one. The new index is there before
 * the old one goes, so two accounts can never get the same email, not even while this runs.
 */
async function replaceEmailIndex() {
  await Account.createCollection();
  await Account.createIndexes();
  try {
    await Account.collection.dropIndex('email_1');
  } catch (err) {
    if (err?.codeName !== 'IndexNotFound') throw err;
  }
}

/**
 * Unique indexes must exist before traffic, and collections before transactions.
 * `sync` also removes indexes the code no longer declares, so an older development database keeps working.
 */
export async function ensureCollections({ sync = false } = {}) {
  await replaceEmailIndex();
  for (const model of Object.values(mongoose.models)) {
    await model.createCollection();
    if (sync) await model.syncIndexes();
    else await model.init();
  }
}
