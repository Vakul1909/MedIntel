import mongoose from 'mongoose';

// Fail fast instead of queueing queries for 10 s when MongoDB is down.
mongoose.set('bufferCommands', false);
mongoose.set('strictQuery', true);

let retryTimer = null;

export function isDbConnected() {
  return mongoose.connection.readyState === 1;
}

/**
 * Connect to MongoDB. If the first attempt fails, keep retrying in the background so the
 * API can start (and report 503 for database routes) instead of crashing.
 */
export async function connectDb(uri, { retryMs = 5000, log = console } = {}) {
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 4000 });
    log.info?.(`[db] Connected to MongoDB (${mongoose.connection.name})`);
    return true;
  } catch (err) {
    log.error?.(`[db] MongoDB connection failed: ${err.message}. Retrying in ${retryMs / 1000}s...`);
    clearTimeout(retryTimer);
    retryTimer = setTimeout(() => connectDb(uri, { retryMs, log }), retryMs);
    retryTimer.unref?.();
    return false;
  }
}

export async function disconnectDb() {
  clearTimeout(retryTimer);
  await mongoose.disconnect();
}

mongoose.connection.on('disconnected', () => console.warn('[db] MongoDB disconnected'));
mongoose.connection.on('reconnected', () => console.info('[db] MongoDB reconnected'));
