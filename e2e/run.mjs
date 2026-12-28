// Drives the built app in a phone-sized Chrome: npm run build && npm run e2e
// Two independent parts ("daily" and "full"); `npm run e2e` runs them in parallel.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium, devices } from 'playwright-core';
import { preview } from 'vite';

const external = process.env.BASE_URL;
const part = process.argv[2];
assert.ok(['daily', 'full'].includes(part), 'usage: run.mjs daily|full');
const port = part === 'daily' ? 4317 : 4318;
const server = external ? null : await preview({ preview: { port, strictPort: true } });
const base = external ?? `http://localhost:${port}`;
await mkdir('e2e/shots', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const context = await browser.newContext({ ...devices['iPhone 13'], locale: 'zh-TW' });
const page = await context.newPage();
page.setDefaultTimeout(4000);
const problems = [];
page.on('pageerror', (e) => problems.push(e.message));
page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
const shot = (name) => page.screenshot({ path: `e2e/shots/${name}.png` });
const button = (name) => page.getByRole('button', { name, exact: true });
const noSideScroll = async () =>
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'sideways scroll');

try {
  // A Monday, so today is a circuit day.
  await page.clock.install({ time: new Date('2027-01-04T07:00:00') });
  await page.goto(base);
  if (part === 'daily') await shot('1-safety');
  await button('我了解了').click();
  await noSideScroll();

  if (part === 'daily') {
  await shot('2-today');

  await button('開始訓練').click();
  await button('開始計時').click();
  await page.clock.runFor(91_000);
  await page.getByText('時間到。').waitFor();
  for (let i = 0; i < 5; i++) await button('完成，下一個').click();
  await page.getByRole('heading', { name: '彈力帶壺鈴彎舉' }).waitFor();
  await page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0));
  await noSideScroll();
  await shot('3-move');

  // Reload resumes on the same move.
  await page.reload();
  await page.getByRole('heading', { name: '彈力帶壺鈴彎舉' }).waitFor();
  await button('暫停離開').click();
  // A paused workout cannot be lost with one tap.
  assert.equal(await page.getByRole('radio').count(), 0);
  await button('從頭開始').click();
  await button('確定清除進度，重新開始').waitFor();
  await shot('3b-paused');
  await button('繼續訓練').click();
  await page.getByRole('heading', { name: '彈力帶壺鈴彎舉' }).waitFor();

  // 9 moves + 4 cool-down drills.
  for (let i = 0; i < 13; i++) await button('完成，下一個').click();
  await page.getByRole('heading', { name: '做完了' }).waitFor();
  await button('剛剛好').click();
  await page.getByText('今天的循環訓練完成了。').waitFor();

  await page.getByRole('link', { name: '本週' }).click();
  await page.getByText(/循環訓練（入門）/).waitFor();
  await shot('4-week');

  await page.getByRole('link', { name: '動作' }).click();
  await page.getByRole('button', { name: /13\. 伏地挺身接登山者/ }).click();
  await noSideScroll();
  await shot('5-library');

  } else {
  // Full level: the rest screen appears between rounds and counts down by itself.
  await page.getByRole('radio', { name: '完整' }).check();
  await button('開始訓練').click();
  for (let i = 0; i < 22; i++) await button('完成，下一個').click();
  await page.getByRole('heading', { name: '休息一下' }).waitFor();
  await page.clock.runFor(30_000);
  assert.equal(await page.getByRole('timer').textContent(), '1:30');
  await shot('6-rest');
  // Leaving and reloading must not restart the rest.
  await page.reload();
  await page.getByRole('timer').waitFor();
  assert.match(await page.getByRole('timer').textContent(), /^1:(30|2\d)$/);

  // Small phone, dark theme.
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ colorScheme: 'dark' });
  await button('開始下一輪').click();
  await noSideScroll();
  await shot('7-small-dark');

  // Tuesday is a cardio day: a circuit done instead must still show as done.
  const tuesday = await browser.newContext({ ...devices['iPhone 13'], locale: 'zh-TW' });
  const other = await tuesday.newPage();
  other.setDefaultTimeout(4000);
  await other.clock.install({ time: new Date('2027-01-05T07:00:00') });
  await other.goto(base);
  await other.getByRole('button', { name: '我了解了' }).click();
  await other.screenshot({ path: 'e2e/shots/8-cardio.png' });
  await other.getByRole('button', { name: '今天改做循環訓練' }).click();
  await other.getByRole('button', { name: '開始訓練' }).click();
  for (let i = 0; i < 18; i++) await other.getByRole('button', { name: '完成，下一個' }).click();
  await other.getByRole('button', { name: '很輕鬆' }).click();
  await other.getByText('今天的循環訓練完成了。').waitFor();
  await tuesday.close();

  if (!external) {
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload();
    await context.setOffline(true);
    await page.reload();
    await page.getByRole('heading', { level: 1 }).waitFor();
  }
  }
  assert.deepEqual(problems, []);
  console.log(`e2e ${part} passed`);
} catch (error) {
  await shot(`failure-${part}`);
  console.error(problems, error.message.split('\n')[0]);
  process.exitCode = 1;
} finally {
  await browser.close();
  await server?.close();
}
