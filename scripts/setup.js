/**
 * One-time project setup (Windows, macOS, Linux):
 *   1. creates .env files with freshly generated secrets (existing files are kept)
 *   2. installs Node dependencies for server/ and client/
 *   3. creates ml-service/.venv and installs Python requirements
 *   4. prepares the datasets and trains both models (writes models/ and evaluation/)
 *
 * Run from the project root:  npm run setup
 */
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { ML_DIR, ROOT, systemPython, venvPython } from './python.js';

const isWin = process.platform === 'win32';
const npm = isWin ? 'npm.cmd' : 'npm';

function run(cmd, args, cwd, label) {
  console.log(`\n▶ ${label}`);
  const r = spawnSync(cmd, args, { cwd, stdio: 'inherit', shell: isWin });
  if (r.status !== 0) {
    console.error(`\n✖ Failed: ${label}`);
    process.exit(r.status || 1);
  }
}

function writeEnv(dir, replacements) {
  const target = path.join(dir, '.env');
  if (fs.existsSync(target)) {
    console.log(`  keeping existing ${path.relative(ROOT, target)}`);
    return;
  }
  let text = fs.readFileSync(path.join(dir, '.env'), 'utf8');
  for (const [from, to] of replacements) text = text.replace(from, to);
  fs.writeFileSync(target, text);
  console.log(`  created ${path.relative(ROOT, target)}`);
}

console.log('MedIntel setup\n==============');

// 1. environment files ------------------------------------------------------
console.log('\n▶ Environment files');
const internalKey = crypto.randomBytes(24).toString('hex');
const existingServerEnv = path.join(ROOT, 'server', '.env');
const existingMlEnv = path.join(ML_DIR, '.env');
if (fs.existsSync(existingServerEnv) !== fs.existsSync(existingMlEnv)) {
  console.warn('  ! Only one of server/.env and ml-service/.env exists. Make sure ML_INTERNAL_API_KEY matches in both.');
}
writeEnv(ML_DIR, [['change-me-to-a-long-random-string', internalKey]]);
writeEnv(path.join(ROOT, 'server'), [['change-me-to-a-long-random-string', internalKey]]);
writeEnv(path.join(ROOT, 'client'), []);

// 2. Node dependencies -------------------------------------------------------
run(npm, ['install'], path.join(ROOT, 'server'), 'Installing server dependencies');
run(npm, ['install'], path.join(ROOT, 'client'), 'Installing client dependencies');

// 3. Python virtual environment ---------------------------------------------
let py = venvPython();
if (!py) {
  const sys = systemPython();
  if (!sys) {
    console.error('\n✖ Python 3.10 or newer is required. Install it from https://www.python.org/downloads/ and re-run.');
    process.exit(1);
  }
  run(sys, ['-m', 'venv', '.venv'], ML_DIR, 'Creating Python virtual environment (ml-service/.venv)');
  py = venvPython();
}
run(py, ['-m', 'pip', 'install', '--upgrade', 'pip'], ML_DIR, 'Upgrading pip');
run(py, ['-m', 'pip', 'install', '-r', 'requirements.txt'], ML_DIR, 'Installing Python requirements');

// 4. Train the models ---------------------------------------------------------
run(py, ['training/train_all.py'], ML_DIR, 'Preparing datasets and training both models');

console.log(`
✔ Setup complete.

Next:
  1. Make sure MongoDB is running (or set MONGO_URI in server/.env to your Atlas URL).
  2. Start everything:   npm run dev
  3. Open http://localhost:5173
`);
