import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '..', '.env'), quiet: true });

const int = (v, d) => (Number.isFinite(Number.parseInt(v, 10)) ? Number.parseInt(v, 10) : d);

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: int(process.env.PORT, 5050),
  mongoUri: process.env.MONGO_URI || '',
  clientOrigins: (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  mlServiceUrl: (process.env.ML_SERVICE_URL || 'http://127.0.0.1:8000').replace(/\/$/, ''),
  mlInternalKey: process.env.ML_INTERNAL_API_KEY || '',
  mlTimeoutMs: int(process.env.ML_TIMEOUT_MS, 8000),
  rateLimit: {
    windowMs: int(process.env.RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
    max: int(process.env.RATE_LIMIT_MAX, 300),
    predictMax: int(process.env.PREDICT_RATE_LIMIT_MAX, 60),
  },
};

export function assertEnv() {
  const problems = [];
  if (!env.mlInternalKey) {
    problems.push('ML_INTERNAL_API_KEY must be set (and match ml-service/.env).');
  }
  if (problems.length) {
    const msg = `Invalid configuration in server/.env:\n - ${problems.join('\n - ')}`;
    throw new Error(msg);
  }
}
