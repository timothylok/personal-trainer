// Drives the built app in a phone-sized Chrome: npm run build && npm run e2e
// Two independent parts ("daily" and "full"); `npm run e2e` runs them in parallel.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium, devices } from 'playwright-core';
import { preview } from 'vite';

const external = process.env.BASE_URL;
const part = process.argv[2];
assert.ok(['daily', 'full', 'en'].includes(part), 'usage: run.mjs daily|full|en');
const port = { daily: 4317, full: 4318, en: 4319 }[part];
const server = external ? null : await preview({ preview: { port, strictPort: true } });
const base = external ?? `http://localhost:${port}`;
await mkdir('e2e/shots', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const context = await browser.newContext({ ...devices['iPhone 13'], locale: 'zh-TW' });
const page = await context.newPage();
page.setDefaultTimeout(4000);
const problems = [];
page.on('pageerror', (e) => problems.push(e.stack ?? e.message));
// Two messages are expected: another site's script cannot load offline, and Chrome may still be
// reading a clip from memory when leaving its move releases it. Our own files must still load.
const expected = (text, url) =>
  (text.includes('ERR_INTERNET_DISCONNECTED') && !url.startsWith(base)) ||
  (text.includes('ERR_FILE_NOT_FOUND') && url.startsWith('blob:'));
page.on('console', (m) => m.type() === 'error' && !expected(m.text(), m.location().url) && problems.push(m.text()));
const shot = (name) => page.screenshot({ path: `e2e/shots/${name}.png` });
const button = (name) => page.getByRole('button', { name, exact: true });
const noSideScroll = async () =>
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'sideways scroll');

async function english() {
  const noChinese = async (screen) => {
    const text = await page.evaluate(() => {
      const body = document.body.cloneNode(true);
      body.querySelector('.topbar')?.remove();
      const labels = [...body.querySelectorAll('[aria-label]')].map((e) => e.getAttribute('aria-label'));
      return [document.title, body.textContent, ...labels].join(' ');
    });
    assert.equal(text.match(/[\u3400-\u9fff]+/)?.[0], undefined, `Chinese left on ${screen}`);
    await noSideScroll();
  };
  await button('English').click();
  await noChinese('safety');
  await button('I understand').click();
  await noChinese('today');
  await shot('en-1-today');
  await page.getByRole('link', { name: 'Moves' }).click();
  for (const h of await page.locator('.library h2 button').all()) {
    await h.click();
    await noChinese('moves');
  }
  await page.getByRole('link', { name: 'Today' }).click();
  await page.getByRole('checkbox', { name: /goblet/ }).check();
  await page.getByRole('checkbox', { name: /foam rolling/ }).check();
  await button('Start workout').click();
  await noChinese('feel');
  await button('Tired').click();
  await noChinese('tired');
  await button('Keep my level').click();
  for (let i = 0; !(await page.getByRole('heading', { name: 'Workout done' }).count()); i++) {
    assert.ok(i < 30, 'never reached the end');
    await noChinese(`step ${i}`);
    if (i === 0) {
      await page.getByText('Warm-up: release').waitFor();
      await shot('en-2a-release');
    }
    if (i === 11) await shot('en-2-move');
    await button('Done, next').click();
  }
  await noChinese('finish');
  await button('Just right').click();
  await page.getByRole('link', { name: 'Week' }).click();
  await noChinese('week');
  await page.setViewportSize({ width: 320, height: 568 });
  await noSideScroll();
  await shot('en-3-week-small');

  // The choice survives a reload, and switching back works mid-session.
  await page.reload();
  await page.getByRole('heading', { name: 'This week' }).waitFor();
  await page.getByRole('link', { name: 'Today' }).click();
  await button('Do it again').click();
  await button('Normal').click();
  await button('中文').click();
  await button('完成，下一個').waitFor();
  assert.equal(await page.evaluate(() => document.documentElement.lang), 'zh-Hant');
}

try {
  // A Monday, so today is a circuit day.
  await page.clock.install({ time: new Date('2027-01-04T07:00:00') });
  await page.goto(base);
  if (part === 'en') {
    await english();
  } else {
  if (part === 'daily') await shot('1-safety');
  await button('我了解了').click();
  await noSideScroll();

  if (part === 'daily') {
  await shot('2-today');

  await button('開始訓練').click();
  await shot('3a-feel');
  await button('普通').click();
  await button('開始計時').click();
  await page.clock.runFor(91_000);
  await page.getByText('時間到。').waitFor();
  await page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0));
  await noSideScroll();
  await shot('3b-activate');
  for (let i = 0; i < 3; i++) await button('完成，下一個').click();
  await page.getByText('熱身：升溫').waitFor();
  await shot('3b-raise');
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
  await shot('3d-paused');
  await button('繼續訓練').click();
  await page.getByRole('heading', { name: '彈力帶壺鈴彎舉' }).waitFor();

  // 9 moves, then the walk and stretches.
  for (let i = 0; i < 9; i++) await button('完成，下一個').click();
  await page.getByRole('heading', { name: '慢走緩和' }).waitFor();
  await button('完成，下一個').click();
  await page.locator('.stretch-photo').waitFor();
  await page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0));
  await noSideScroll();
  await shot('3c-stretch');
  await button('跳過收操').click();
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
  // Foam rolling is remembered and can be skipped in one tap.
  await page.getByRole('checkbox', { name: /滾筒/ }).check();
  await button('開始訓練').click();
  await button('普通').click();
  await page.getByText('熱身：放鬆').waitFor();
  await button('跳過滾筒').click();
  await page.getByText('熱身：啟動').waitFor();
  await button('暫停離開').click();
  await button('從頭開始').click();
  await button('確定清除進度，重新開始').click();
  await button('普通').click();
  await page.getByText('熱身：放鬆').waitFor();
  await page.evaluate(() => localStorage.clear());
  await page.goto('about:blank');
  await page.goto(base);
  await button('我了解了').click();

  // Full level: the rest screen appears between rounds and counts down by itself.
  await page.getByRole('radio', { name: '完整' }).check();
  // Tired on the full level: one step down for today, saved choice untouched.
  await button('開始訓練').click();
  await button('很累').click();
  await button('今天改做標準').click();
  await button('暫停離開').click();
  await page.getByText(/^標準：/).waitFor();
  await button('從頭開始').click();
  await button('確定清除進度，重新開始').click();
  await button('精神很好').click();
  for (let i = 0; i < 25; i++) await button('完成，下一個').click();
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
  await other.getByRole('button', { name: '普通' }).click();
  for (let i = 0; i < 17; i++) await other.getByRole('button', { name: '完成，下一個' }).click();
  await other.getByRole('button', { name: '跳過收操' }).click();
  await other.getByRole('button', { name: '很輕鬆' }).click();
  await other.getByText('今天的循環訓練完成了。').waitFor();
  await tuesday.close();

  // Tired on the starter level: an easy mobility day that survives a reload and shows in the week.
  const tired = await browser.newContext({ ...devices['iPhone 13'], locale: 'zh-TW' });
  const rest = await tired.newPage();
  rest.setDefaultTimeout(4000);
  await rest.clock.install({ time: new Date('2027-01-04T07:00:00') });
  await rest.goto(base);
  for (const name of ['我了解了', '開始訓練', '很累', '改做活動度與恢復', '標記完成']) await rest.getByRole('button', { name, exact: true }).click();
  await rest.reload();
  await rest.getByRole('heading', { name: '活動度與恢復' }).waitFor();
  await rest.getByRole('link', { name: '本週' }).click();
  await rest.locator('.week li.today', { hasText: '活動度與恢復' }).waitFor();
  await tired.close();

  if (!external) {
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload();
    await context.setOffline(true);
    await page.reload();
    await page.getByRole('heading', { level: 1 }).waitFor();
  }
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
