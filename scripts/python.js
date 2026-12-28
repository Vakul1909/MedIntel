/**
 * Locates the Python interpreter for the ML service: the project virtual environment
 * (ml-service/.venv) if it exists, otherwise python3 / python on PATH.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const ML_DIR = path.join(ROOT, 'ml-service');
const isWin = process.platform === 'win32';

export function venvPython() {
  const p = isWin ? path.join(ML_DIR, '.venv', 'Scripts', 'python.exe') : path.join(ML_DIR, '.venv', 'bin', 'python');
  return fs.existsSync(p) ? p : null;
}

export function systemPython() {
  for (const cmd of isWin ? ['python', 'py', 'python3'] : ['python3', 'python']) {
    const r = spawnSync(cmd, ['-c', 'import sys; print(sys.version_info[:2] >= (3, 10))'], { encoding: 'utf8' });
    if (r.status === 0 && r.stdout.trim() === 'True') return cmd;
  }
  return null;
}

export function findPython() {
  return venvPython() || systemPython();
}
