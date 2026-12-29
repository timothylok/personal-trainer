// Copies only the photos the app uses from free-exercise-db into public/moves.
// They are not committed (their reuse rights are unclear), so dev and build run this first.
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

// A fixed commit and a checksum for each photo, so a change upstream cannot change what gets published.
const COMMIT = 'a304abf2afcf2d2e89db658431f2a1ae52b5ebf1';
const BASE = `https://raw.githubusercontent.com/yuhonas/free-exercise-db/${COMMIT}/exercises`;
const SUMS = new URL('images.sha256.json', import.meta.url);
// `--update` records checksums for new or changed photos. Look at them before committing.
const update = process.argv.includes('--update');
const sums = JSON.parse(await readFile(SUMS, 'utf8').catch(() => '{}'));
const hash = (data) => createHash('sha256').update(data).digest('hex');
const source = (
  await Promise.all(['exercises', 'stretches', 'warmup'].map((f) => readFile(new URL(`../src/data/${f}.ts`, import.meta.url), 'utf8')))
).join('\n');
const ids = new Set([...source.matchAll(/frames: \[([^\]]+)\]/g)].flatMap((m) => [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1])));
async function download(url, tries = 3) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(30000) });
    if (!res.ok) throw new Error(`${res.status} ${url}`);
    return Buffer.from(await res.arrayBuffer());
  } catch (e) {
    if (tries <= 1) throw e;
    await new Promise((r) => setTimeout(r, 1000));
    return download(url, tries - 1);
  }
}

const out = new URL('../public/moves/', import.meta.url);
await mkdir(out, { recursive: true });

await Promise.all(
  [...ids].map(async (name) => {
    const file = new URL(`${name}.jpg`, out);
    const have = await readFile(file).catch(() => null);
    if (have && !update && hash(have) === sums[name]) return;
    const [, id, frame] = name.match(/^(.+)-(\d)$/);
    const data = await download(`${BASE}/${id}/${frame}.jpg`);
    if (update) sums[name] = hash(data);
    else if (hash(data) !== sums[name]) throw new Error(`checksum mismatch for ${name}; see --update in this script`);
    await writeFile(file, data);
  }),
);
if (update) await writeFile(SUMS, `${JSON.stringify(Object.fromEntries([...ids].sort().map((n) => [n, sums[n]])), null, 2)}\n`);
console.log(`${ids.size} images`);
