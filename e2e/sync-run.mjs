// Starts the Firebase emulators, runs sync.mjs, and leaves nothing running.
import { spawnSync } from 'node:child_process';

const { status } = spawnSync(
  'npx -y firebase-tools@14 emulators:exec --project demo-ptapp --only auth,firestore "node e2e/sync.mjs"',
  { stdio: 'inherit', shell: true },
);
// On Windows the Firestore emulator's Java process outlives the command.
await fetch('http://127.0.0.1:8080/shutdown', { method: 'POST' }).catch(() => {});
process.exitCode = status ?? 1;
