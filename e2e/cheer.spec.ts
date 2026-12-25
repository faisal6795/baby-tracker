// Kind words: on every 3rd opening and every 3rd refresh, never in the way.
import type { App } from './app.ts';
import { at, expect, feed, MIN, test } from './app.ts';

const words = (app: App) => app.page.locator('#cheer');
const counts = (app: App) => app.page.evaluate(() => JSON.parse(localStorage.getItem('cheer') ?? '{}'));
const FIRST = 0, luck = (app: App, n: number) => app.page.evaluate(n => { Math.random = () => n; }, n); // picks the first of the words that fit
// Comes back to the app and gives the words their time to appear.
const again = async (app: App) => { await app.comeBack(); await app.page.clock.runFor(700); };

test('on every 3rd opening, never the same words twice in a row', async ({ app }) => {
  await app.open({ paused: true }); await luck(app, FIRST);
  expect(await counts(app)).toEqual({ open: 1 });
  await again(app); expect(await counts(app)).toEqual({ open: 2 }); await expect(words(app)).toBeHidden();
  await again(app);
  await expect(words(app)).toBeVisible();
  await expect(words(app)).toContainText('You are doing so well');
  await expect(words(app)).toContainText('You are exactly who Noor needs.');
  expect(await counts(app)).toEqual({ open: 0, id: 'heart' });
  await words(app).getByRole('button', { name: 'Thank you' }).tap();
  await expect(words(app)).toBeHidden();

  await again(app); await again(app); await expect(words(app)).toBeHidden();
  await again(app);
  await expect(words(app)).toContainText('You are Noor’s sunshine');
  await app.page.touchscreen.tap(195, 40); // beside it
  await expect(words(app)).toBeHidden();
});

test('at night there are other words', async ({ app }) => {
  await app.open({ now: at('23:30'), paused: true }); await luck(app, FIRST);
  await app.page.evaluate(() => localStorage.setItem('cheer', '{"open":2,"id":"heart"}'));
  await again(app);
  await expect(words(app)).toContainText('Awake again? That is love');
});

for (const [feeds, shown] of [[6, '6 feeds in 24 hours'], [5, 'The best place in the world']] as const) test(`after ${feeds} feeds in 24 hours`, async ({ app }) => {
  await app.open({ paused: true, entries: Array.from({ length: feeds }, (_, i) => feed(at('08:00') + i * 60 * MIN, 10)) }); await luck(app, 0.3);
  await app.page.evaluate(() => localStorage.setItem('cheer', '{"open":2,"id":"heart"}'));
  await again(app);
  await expect(words(app)).toContainText(shown);
});

test('they wait while someone is tapping or a sheet is open', async ({ app }) => {
  await app.open({ paused: true });
  await again(app);
  await app.comeBack(); await app.page.locator('.sum').tap(); await app.page.clock.runFor(700);
  expect(await counts(app)).toEqual({ open: 3 });
  await expect(words(app)).toBeHidden();
  await app.act('pump').focus(); await app.page.keyboard.press('Enter'); await expect(app.sheet).toBeVisible();
  await again(app);
  expect(await counts(app)).toEqual({ open: 4 });
  await expect(words(app)).toBeHidden();
  await app.page.keyboard.press('Escape'); await expect(app.sheet).toBeHidden();
  await again(app); // the next opening makes up for it
  await expect(words(app)).toBeVisible();
});

test('a reload counts as a refresh', async ({ app, page }) => {
  // Without the test clock, which hides from the page that it was reloaded.
  await page.goto('/?demo'); await app.ready();
  await page.evaluate(() => localStorage.setItem('cheer', '{"open":1,"refresh":2}'));
  await page.reload();
  await expect(words(app)).toBeVisible();
  expect(await counts(app)).toMatchObject({ open: 1, refresh: 0 });
});
