// What Home says, and how it keeps up with the time.
import { at, diaper, expect, feed, MIN, sleep, test } from './app.ts';

test('the last 24 hours and today', async ({ app, page }) => {
  await app.open({ entries: [sleep(at('20:00', 24), at('22:00', 24)), sleep(at('03:00'), at('06:00')), sleep(at('10:00', 24), at('12:00', 24)), feed(at('17:00', 24), 10), feed(at('08:00'), 12, 0, { by: 'You' }), diaper(at('09:00'))] });
  await expect(page.locator('.sum')).toHaveText('5h of sleep 2 feedsin the last 24 hours');
  await expect(page.locator('.petals')).toHaveAttribute('aria-label', /^5h asleep and 2 feeds in the last 24 hours/);
  await expect(page.locator('.petals .slept')).toHaveCount(5);
  await expect(page.locator('.petals circle')).toHaveCount(2);
  await expect(page.locator('.group h2')).toHaveText('Today 3h sleep, 1 feed, 1 diaper');
  await expect(page.locator('.item')).toHaveText([/9:00 am\s*Wet diaper\s*Mama/i, /8:00 am\s*Breastfed 12 min\s*Left 12 min\s*You/i, /3:00 am\s*Slept 3h\s*Until 6:00 am\s*Mama/i]);
  await expect(page.locator('.upnext')).toContainText('Vaccines at 6 weeksin 19 days');
});

test('the age in weeks and days', async ({ app, page }) => {
  await app.open();
  for (const [dob, age] of [['2026-12-25', '0 days old'], ['2026-12-24', '1 day old'], ['2026-12-18', '1 week old'], ['2026-12-17', '1 week 1 day old'], ['2026-12-02', '3 weeks 2 days old']]) {
    await app.put({ settings: { dob } }); await expect(page.locator('.baby p')).toHaveText(age);
  }
});

test('an empty log, and a day without a sleep', async ({ app, page }) => {
  await app.open();
  await expect(page.locator('.clock .mid')).toHaveText('No sleeplogged yet');
  await expect(app.act('feed')).toContainText('None yet');
  await expect(page.locator('.group')).toContainText('Nothing logged yet today. Tap a button above to start.');
  await app.put({ entries: [sleep(at('01:00'), at('04:09'))] }); // over 12 hours awake: something was not logged
  await expect(page.locator('.clock .mid')).toHaveText('No sleeplogged since25 Dec4:09 am', { ignoreCase: true });
  await app.put({ entries: [sleep(at('04:30'), at('05:00'))] });
  await expect(page.locator('.clock .mid')).toHaveText('Awake11h 10msince 5:00 am', { ignoreCase: true });
});

test('running clocks move on by themselves', async ({ app, page }) => {
  await app.open({ paused: true, entries: [sleep(at('15:10'), null), feed(at('16:09'), 0, 0, { end: null, runFrom: at('16:09') }), diaper(at('16:00'))] });
  await expect(app.act('feed')).toContainText('Left side, 1:00');
  await page.clock.runFor(3000);
  await expect(app.act('feed')).toContainText('Left side, 1:03');
  await expect(app.act('diaper')).toContainText('10 min ago');
  await page.clock.runFor(MIN);
  await expect(page.locator('.clock .mid')).toContainText('1h 1m');
  await expect(app.act('diaper')).toContainText('11 min ago');
});

test('coming back to the app brings it up to date at once', async ({ app, page }) => {
  await app.open({ paused: true, entries: [diaper(at('16:00'))] });
  await page.clock.setSystemTime(at('18:00'));
  await app.comeBack();
  await expect(app.act('diaper')).toContainText('2h ago');
});

for (const tab of ['Home', 'History']) test(`midnight starts a new day on ${tab}`, async ({ app, page }) => {
  await app.open({ now: at('23:55'), paused: true, entries: [diaper(at('15:00'))] });
  if (tab !== 'Home') { await app.tab(tab).tap(); await page.clock.runFor(100); await expect(page.locator('#view h1')).toHaveText(tab); }
  const today = page.locator('.group').first();
  await expect(today.locator('.item')).toHaveCount(1);
  await page.clock.runFor(6 * MIN);
  await expect(today).toContainText('Nothing logged yet today.');
  await expect(today.locator('.item')).toHaveCount(0);
  if (tab === 'Home') await expect(page.locator('.baby')).toContainText('3 weeks 3 days old');
  else await expect(page.locator('.group h2').nth(1)).toContainText('Fri, 25 Dec');
});

test('the strip behind the phone’s clock has the colour of what is under it', async ({ app, page }) => {
  await app.open({ entries: Array.from({ length: 12 }, (_, i) => diaper(at('12:00') + i * MIN)) });
  const colour = (s: string) => page.locator(s).evaluate(n => getComputedStyle(n).backgroundColor);
  const sky = await colour('.sky');
  await expect.poll(() => colour('#top')).toBe(sky);
  await app.sleepButton.tap(); await expect.poll(() => colour('#top')).not.toBe(sky); // the night sky
  expect(await colour('#top')).toBe(await colour('.sky'));
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await expect.poll(() => colour('#top')).toBe(await colour('body'));
});

test('a message goes away after 7 seconds', async ({ app, page }) => {
  await app.open({ paused: true }); await app.sleepButton.tap();
  await page.clock.runFor(6500); await expect(app.toast).toBeVisible();
  await page.clock.runFor(600); await expect(app.toast).toBeHidden();
});

test('every tab and sheet opens with a full log', async ({ app, page }) => {
  await page.clock.install({ time: at('16:10') }); await page.goto('/?demo'); await app.ready();
  const close = async () => { await app.button('Close').tap(); await expect(app.sheet).toBeHidden(); };
  const name = (await app.data()).settings.name;
  await expect(page.locator('.baby h1')).toHaveText(name);
  for (const kind of ['feed', 'diaper', 'pump', 'plain']) { await app.act(kind).tap(); await expect(app.sheet).toBeVisible(); await close(); }
  await page.locator('.item').last().tap(); await close();
  await app.go('History'); await page.locator('.item').first().tap(); await close();
  await app.go('Charts');
  for (const range of ['Day', 'Month', 'Week']) {
    await page.locator('.seg').getByRole('button', { name: range }).tap(); await expect(page.locator('.chart').first()).toBeVisible();
    for (const kind of range === 'Day' ? [] : ['Lines', 'Bars']) await page.locator('.seg').getByRole('button', { name: kind }).tap();
  }
  await app.go('Health'); await page.locator('.appt').first().tap(); await close();
});
