// Runs both end-to-end parts at once.
import { spawn } from 'node:child_process';

const results = await Promise.all(
  ['daily', 'full', 'en'].map(
    (part) =>
      new Promise((resolve) => spawn(process.execPath, ['e2e/run.mjs', part], { stdio: 'inherit' }).on('exit', resolve)),
  ),
);
process.exitCode = results.some((code) => code !== 0) ? 1 : 0;
