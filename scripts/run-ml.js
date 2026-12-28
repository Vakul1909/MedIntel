/** Starts the Flask ML service with the right Python interpreter (used by `npm run dev`). */
import { spawn } from 'node:child_process';
import { findPython, ML_DIR } from './python.js';

const py = findPython();
if (!py) {
  console.error('Python 3.10+ was not found. Install Python and run `npm run setup` first.');
  process.exit(1);
}
const args = process.argv.slice(2);
const child = spawn(py, args.length ? args : ['app.py'], { cwd: ML_DIR, stdio: 'inherit' });
child.on('exit', (code) => process.exit(code ?? 0));
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => child.kill(sig));
