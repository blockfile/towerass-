import mongoose from 'mongoose';

/**
 * Run fn(session) in a transaction. MongoDB retries the whole callback on write conflicts, so fn must not have
 * effects outside the database.
 */
export async function withTransaction(fn) {
  const session = await mongoose.startSession();
  try {
    return await session.withTransaction(() => fn(session), { readConcern: { level: 'snapshot' }, writeConcern: { w: 'majority' }, readPreference: 'primary' });
  } finally {
    await session.endSession();
  }
}
