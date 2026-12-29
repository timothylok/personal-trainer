// Copies only the photos the app uses from free-exercise-db into public/moves.
// They are not committed (their reuse rights are unclear), so dev and build run this first.
import { access, mkdir, readFile, writeFile } from 'node:fs/promises';

const BASE = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises';
const source = (
  await Promise.all(['exercises', 'stretches', 'warmup'].map((f) => readFile(new URL(`../src/data/${f}.ts`, import.meta.url), 'utf8')))
).join('\n');
const ids = new Set([...source.matchAll(/frames: \[([^\]]+)\]/g)].flatMap((m) => [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1])));
const out = new URL('../public/moves/', import.meta.url);
await mkdir(out, { recursive: true });

await Promise.all(
  [...ids].map(async (name) => {
    const file = new URL(`${name}.jpg`, out);
    if (await access(file).then(() => true, () => false)) return;
    const [, id, frame] = name.match(/^(.+)-(\d)$/);
    const res = await fetch(`${BASE}/${id}/${frame}.jpg`, { signal: AbortSignal.timeout(30000) });
    if (!res.ok) throw new Error(`${res.status} ${name}`);
    await writeFile(file, Buffer.from(await res.arrayBuffer()));
  }),
);
console.log(`${ids.size} images`);
