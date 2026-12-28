import { createApp } from './app.js';
import { connectDb, disconnectDb } from './config/db.js';
import { assertEnv, env } from './config/env.js';

try {
  assertEnv();
} catch (err) {
  console.error(`\n${err.message}\nCopy server/.env.example to server/.env and fill it in.\n`);
  process.exit(1);
}

// DEBUG: shows which database address is really being used (password hidden)
console.info('[config] Mongo target:', env.mongoUri.replace(/\/\/.*@/, '//***@'));

const app = createApp();
await connectDb(env.mongoUri);

const server = app.listen(env.port, (err) => {
  if (err) {
    console.error(`[api] Cannot start on port ${env.port}: ${err.message}`);
    process.exit(1);
  }
  console.info(`[api] MedIntel API listening on http://localhost:${env.port}`);
  console.info(`[api] ML service: ${env.mlServiceUrl}`);
});

async function shutdown(signal) {
  console.info(`[api] ${signal} received, shutting down...`);
  server.close();
  await disconnectDb().catch(() => {});
  process.exit(0);
}
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));