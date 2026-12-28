/**
 * Test harness: uses a REAL MongoDB database (medintel_test) and starts the REAL Flask
 * ML service as a child process on a separate port. Nothing is mocked.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ML_DIR = path.resolve(__dirname, '..', '..', 'ml-service');
const ML_PORT = process.env.TEST_ML_PORT || '8765';
const KEY = 'integration-test-internal-key';

Object.assign(process.env, {
  NODE_ENV: 'test',
  MONGO_URI: process.env.TEST_MONGO_URI || '',
  ML_SERVICE_URL: `http://127.0.0.1:${ML_PORT}`,
  ML_INTERNAL_API_KEY: KEY,
  RATE_LIMIT_MAX: '5000',
  PREDICT_RATE_LIMIT_MAX: '1000',
});

let flask = null;

export async function startFlask() {
  const venv = process.platform === 'win32' ? path.join(ML_DIR, '.venv', 'Scripts', 'python.exe') : path.join(ML_DIR, '.venv', 'bin', 'python');
  const python = process.env.PYTHON || (fs.existsSync(venv) ? venv : process.platform === 'win32' ? 'python' : 'python3');
  flask = spawn(python, ['app.py'], {
    cwd: ML_DIR,
    env: { ...process.env, ML_PORT, ML_INTERNAL_API_KEY: KEY, LOG_LEVEL: 'WARNING' },
    stdio: 'ignore',
  });
  for (let i = 0; i < 60; i += 1) {
    try {
      const r = await fetch(`http://127.0.0.1:${ML_PORT}/health`);
      if (r.ok) return;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('Flask ML service did not start for tests');
}

export async function stopFlask() {
  if (!flask) return;
  const p = flask;
  flask = null;
  await new Promise((resolve) => {
    p.once('exit', resolve);
    p.kill();
  });
}

export async function loadApp() {
  const { createApp } = await import('../app.js');
  const db = await import('../config/db.js');
  const mongoose = (await import('mongoose')).default;
  return { app: createApp(), db, mongoose };
}

export const diabetesInput = {
  Pregnancies: 2, Glucose: 138, BloodPressure: 62, SkinThickness: 35,
  Insulin: null, BMI: 33.6, DiabetesPedigreeFunction: 0.127, Age: 47,
};

export async function cancerInput(which = 1) {
  const fs = await import('node:fs/promises');
  const meta = JSON.parse(await fs.readFile(path.join(ML_DIR, 'models', 'cancer_metadata.json'), 'utf8'));
  return { ...meta.examples[which].values };
}
