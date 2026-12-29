// Sign-in and sync against the local Firebase emulators: npm run e2e:sync (needs Java).
// Checks the security rules, then two "devices" sharing an account.
import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { chromium, devices } from 'playwright-core';
import { build, preview } from 'vite';

const rules = await initializeTestEnvironment({
  projectId: 'demo-ptapp',
  firestore: { rules: await readFile('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 },
});
const mine = doc(rules.authenticatedContext('ann').firestore(), 'users/ann');
await assertSucceeds(setDoc(mine, { history: {} }));
await assertSucceeds(getDoc(mine));
for (const other of [rules.authenticatedContext('bob'), rules.unauthenticatedContext()]) {
  await assertFails(getDoc(doc(other.firestore(), 'users/ann')));
  await assertFails(setDoc(doc(other.firestore(), 'users/ann'), { history: {} }));
}
await assertFails(setDoc(mine, { history: {}, extra: 1 }));
await assertSucceeds(setDoc(mine, { deletedAt: 5 }));
await assertFails(setDoc(mine, { deletedAt: 'x' }));
await assertFails(setDoc(mine, { history: {} })); // removes the marker
await assertFails(setDoc(mine, { history: { a: 1 } }, { merge: true })); // what an old app version sends
await assertSucceeds(setDoc(mine, { history: { a: 1 }, resumed: 5 }, { merge: true }));
await assertSucceeds(setDoc(mine, { deletedAt: 6 }));
await assertFails(setDoc(mine, { history: { a: 1 }, resumed: 5 }, { merge: true }));
await assertFails(setDoc(doc(rules.authenticatedContext('ann').firestore(), 'other/ann'), {}));
await rules.clearFirestore();
await rules.cleanup();
console.log('rules passed');
// A kept-running emulator still has last run's accounts.
await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-ptapp/accounts', { method: 'DELETE' });

Object.assign(process.env, {
  VITE_FIREBASE_API_KEY: 'demo-key',
  VITE_FIREBASE_AUTH_DOMAIN: 'demo-ptapp.firebaseapp.com',
  VITE_FIREBASE_PROJECT_ID: 'demo-ptapp',
  VITE_FIREBASE_APP_ID: 'demo-app',
  VITE_FIREBASE_EMULATOR: '1',
});
const outDir = 'dist-sync';
await build({ build: { outDir }, logLevel: 'warn' });
// The same security policy as the live site, plus the emulators' addresses.
const headers = Object.fromEntries(JSON.parse(await readFile('vercel.json', 'utf8')).headers[0].headers.map((h) => [h.key, h.value]));
headers['Content-Security-Policy'] = headers['Content-Security-Policy']
  .replace('connect-src', 'connect-src http://127.0.0.1:9099 http://127.0.0.1:8080')
  .replace('frame-src', 'frame-src http://127.0.0.1:9099');
const server = await preview({ build: { outDir }, preview: { port: 4320, strictPort: true, headers } });
await mkdir('e2e/shots', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const problems = [];

async function device(history = []) {
  const context = await browser.newContext({ ...devices['iPhone 13'], locale: 'en-US', serviceWorkers: 'block' });
  await context.addInitScript((h) => {
    if (!location.host) return; // about:blank has no storage
    if (!localStorage.getItem('daily-routine:v1'))
      localStorage.setItem('daily-routine:v1', JSON.stringify({ lang: 'en', safetyAccepted: true, level: 'starter', history: h, active: null }));
  }, history);
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => /Content.Security.Policy/.test(m.text()) && problems.push(m.text()));
  page.on('console', (m) => process.env.DEBUG && console.log('  page:', m.text()));
  await page.goto('http://localhost:4320/#/week');
  return { context, page };
}
const button = (page, name) => page.getByRole('button', { name, exact: true });
const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('daily-routine:v1')));
const synced = (page) =>
  page.getByText('Synced.', { exact: true }).waitFor().catch(async (e) => {
    console.log(await page.locator('body').innerText(), problems);
    throw e;
  });
const rows = (page) => page.locator('.history li');

/** Drives the emulator's stand-in for Google's sign-in window. */
async function signIn(page, reuse) {
  const [popup] = await Promise.all([page.waitForEvent('popup'), button(page, 'Sign in with Google').click()]);
  if (reuse) {
    const account = popup.locator('.js-reuse-account').first();
    for (let i = 0; i < 20 && !popup.isClosed(); i++) {
      await account.click({ timeout: 1000 }).catch(() => {});
      await page.waitForTimeout(250);
    }
  } else {
    // The window ignores clicks until its own script has loaded.
    const auto = popup.getByText('Auto-generate user information');
    for (let i = 0; i < 20 && !(await auto.isVisible()); i++) {
      await popup.getByText('Add new account').click();
      await popup.waitForTimeout(250);
    }
    await auto.click({ timeout: 3000 });
    await popup.getByText('Sign in with Google.com').click();
  }
}

const past = { date: '2027-01-04', type: 'circuit', level: 'starter', minutes: 21, effort: 'ok', at: 1000 };
const phone = await device([past]);
await phone.page.getByRole('button', { name: 'Sign in with Google' }).waitFor();
await phone.page.screenshot({ path: 'e2e/shots/sync-1-signed-out.png', fullPage: true });
// The other tabs offer sign-in at the top.
await phone.page.getByRole('link', { name: 'Today' }).click();
await phone.page.locator('.topbar').getByRole('button', { name: 'Sign in with Google' }).waitFor();
await phone.page.setViewportSize({ width: 320, height: 568 });
assert.equal(await phone.page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'sideways scroll');
await phone.page.screenshot({ path: 'e2e/shots/sync-0-top.png' });
await phone.page.setViewportSize(devices['iPhone 13'].viewport);
await phone.page.getByRole('link', { name: 'Week' }).click();
await signIn(phone.page);
await synced(phone.page);
await phone.page.screenshot({ path: 'e2e/shots/sync-2-signed-in.png', fullPage: true });

// A second device in the same browser profile would share cookies, so it gets its own context
// with the emulator's account list reused.
const laptop = await device([{ date: '2027-01-05', type: 'cardio', at: 2000 }]);
await signIn(laptop.page, true);
await synced(laptop.page);
await rows(laptop.page).nth(1).waitFor();
await rows(phone.page).nth(1).waitFor(); // live update, no reload
assert.equal(await rows(phone.page).count(), 2);

// Settings follow too.
await phone.page.getByRole('link', { name: 'Today' }).click();
await phone.page.locator('.topbar').getByRole('link', { name: 'Synced' }).waitFor();
const second = phone.page.locator('.levels label').nth(1);
// On days without a circuit the levels sit behind an extra tap.
const override = phone.page.locator('main > button.link, main > .start button.link');
await second.or(override).first().waitFor();
if (!(await second.count())) await override.first().click();
await second.click();
await laptop.page.waitForFunction(() => JSON.parse(localStorage.getItem('daily-routine:v1')).level === 'build');
console.log('two devices passed');

// Offline: the phone records a day, then the laptop records the same day later. The later one must survive.
const add = (page, entry) =>
  page.evaluate((e) => {
    const s = JSON.parse(localStorage.getItem('daily-routine:v1'));
    s.history = s.history.filter((h) => h.date !== e.date).concat(e);
    const value = JSON.stringify(s);
    localStorage.setItem('daily-routine:v1', value);
    // What another tab's save looks like to this one.
    dispatchEvent(new StorageEvent('storage', { key: 'daily-routine:v1', newValue: value }));
  }, entry);
await phone.page.getByRole('link', { name: 'Week' }).click();
await phone.context.setOffline(true);
await add(phone.page, { date: '2027-01-06', type: 'circuit', level: 'build', minutes: 11, at: 3000 });
await phone.page.getByText('Waiting for a connection. It will sync when you are online.').waitFor({ timeout: 30000 });
await add(laptop.page, { date: '2027-01-06', type: 'circuit', level: 'build', minutes: 33, at: 4000 });
await synced(laptop.page);
await phone.context.setOffline(false);
await phone.page.getByText('33 min').waitFor({ timeout: 30000 });
await synced(phone.page);
await laptop.page.reload();
await synced(laptop.page);
await laptop.page.getByText('33 min').waitFor();
console.log('offline passed');

// Signed out, a workout still belongs to the last account. Another account must not get it, and it must not be lost.
await button(laptop.page, 'Sign out (history stays on this device)').click();
await button(laptop.page, 'Sign in with Google').waitFor();
await add(laptop.page, { date: '2027-01-08', type: 'circuit', level: 'build', minutes: 44, at: 5000 });
assert.equal((await saved(laptop.page)).history.length, 4);
await signIn(laptop.page);
await synced(laptop.page);
assert.equal((await saved(laptop.page)).history.length, 0, 'history leaked to another account');
assert.equal(await rows(phone.page).count(), 3);
await button(laptop.page, 'Sign out (history stays on this device)').click();
await signIn(laptop.page, true);
await phone.page.getByText('44 min').waitFor(); // back in the first account, the workout is restored and sent
await synced(laptop.page);
assert.equal((await saved(laptop.page)).history.length, 4);
await laptop.page.setViewportSize({ width: 320, height: 568 });
assert.equal(await laptop.page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'sideways scroll');
console.log('accounts passed');

// Deleting: a device that was closed at the time must neither upload it all again nor lose its own history.
await synced(phone.page);
const stored = async () => {
  const url = 'http://127.0.0.1:8080/v1/projects/demo-ptapp/databases/(default)/documents/users';
  const { documents = [] } = await (await fetch(url, { headers: { Authorization: 'Bearer owner' } })).json();
  return documents.map((d) => Object.keys(d.fields ?? {}).sort().join('+'));
};
const gone = (page) => page.getByText('Cloud data deleted. History on this device is still here.').waitFor();
await laptop.page.setViewportSize(devices['iPhone 13'].viewport);
await laptop.page.goto('about:blank');
await button(phone.page, 'Delete my cloud data').click();
await phone.page.screenshot({ path: 'e2e/shots/sync-3-delete.png', fullPage: true });
await button(phone.page, 'Delete for good').click();
await gone(phone.page);
assert.equal(await rows(phone.page).count(), 4);
await laptop.page.goto('http://localhost:4320/#/week');
await gone(laptop.page);
assert.equal(await rows(laptop.page).count(), 4);
await phone.page.waitForTimeout(1500);
assert.ok((await stored()).includes('deletedAt'), `not deleted, or uploaded again: ${await stored()}`);
// Signing in again on purpose starts over from this device.
await signIn(laptop.page, true);
await synced(laptop.page);
assert.equal(await rows(laptop.page).count(), 4);
assert.ok((await stored()).some((f) => f.startsWith('deletedAt+history')), `not uploaded: ${await stored()}`);
console.log('deletion passed');

assert.deepEqual(problems, []);
await browser.close();
await new Promise((r) => server.httpServer.close(r));
console.log('e2e sync passed');
