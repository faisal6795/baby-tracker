import type { Page } from '@playwright/test';
import { at, bottle, diaper, expect, feed, other, sleep, test } from './app.ts';

const log = { entries: [
  sleep(at('00:00', 18), at('04:00', 18)), feed(at('08:00', 18), 10),
  sleep(at('00:00', 22), at('06:00', 22)), sleep(at('13:00', 22), at('14:00', 22)), feed(at('08:00', 22), 10, 5), diaper(at('09:00', 22)), other('pump', at('11:00', 22), { ml: 60, minutes: null }), other('vitd', at('09:00', 22), { dose: '400 IU' }),
  sleep(at('01:00', 23), at('06:00', 23)), sleep(at('12:00', 23), at('13:00', 23)), feed(at('08:00', 23), 20), bottle(at('15:00', 23), 40), diaper(at('09:00', 23), 'dirty'), diaper(at('10:00', 23), undefined, { kind: undefined }),
  sleep(at('00:00', 24), at('07:00', 24)), sleep(at('10:00', 24), at('12:00', 24)), feed(at('08:00', 24), 10), feed(at('14:00', 24), 10), feed(at('20:00', 24), 10), other('pump', at('11:00', 24), { ml: 90, minutes: 15 }),
  sleep(at('02:00'), at('05:00')), feed(at('08:00'), 5),
] };
const card = (page: Page, title: string) => page.locator('.chart').filter({ has: page.getByRole('heading', { name: title, exact: true }) });
const period = (page: Page) => page.locator('.period span');
const step = (page: Page, name: 'Earlier' | 'Later') => page.getByRole('button', { name, exact: true });
const pick = (page: Page, name: string) => page.locator('.seg').getByRole('radio', { name, exact: true });

test('the week: averages without today, compared with the week before', async ({ app, page }) => {
  await app.open(log); await app.go('Charts');
  await expect(pick(page, 'Week')).toHaveAttribute('aria-checked', 'true');
  await expect(period(page)).toHaveText('20 Dec to 26 Dec');
  await expect(card(page, 'Sleep').locator('.fig')).toHaveText('7h 20m a day');
  await expect(card(page, 'Sleep').locator('.read')).toHaveText('3h 20m more than the week before. Longest stretch 7h on 24 Dec.');
  await expect(card(page, 'When Noor sleeps').locator('.read')).toHaveText('Most often asleep around 2am, most often awake around 7am.');
  await expect(card(page, 'Feeds').locator('.fig')).toHaveText('2 a day');
  await expect(card(page, 'Feeds').locator('.read')).toHaveText('1 more than the week before.');
  await expect(card(page, 'When feeds start').locator('.read')).toHaveText('Most often around 8am.');
  await expect(card(page, 'Left and right')).toContainText('Left 1h 5m, 93%Right 5 min, 7%');
  await expect(card(page, 'Milk').locator('.fig')).toHaveText('50 ml pumped a day');
  await expect(card(page, 'Milk').locator('.read')).toHaveText('50 ml more than the week before. 13 ml a day given by bottle.');
  await expect(card(page, 'Diapers').locator('.read')).toHaveText('1 more than the week before. 0.3 wet and 0.3 dirty a day.');
  await expect(card(page, 'Vitamin D')).toContainText('Given on 1 of 4 days with entries.');
  await expect(card(page, 'Vitamin D').locator('.yes')).toHaveCount(1);
  await expect(card(page, 'Weight')).toHaveCount(0);
});

test('cluster feeding: three breast feeds close together, also over midnight', async ({ app, page }) => {
  const cluster = card(page, 'Cluster feeding'), fig = cluster.locator('.fig'), read = cluster.locator('.read');
  await app.open({ entries: [feed(at('08:00', 22), 10), bottle(at('09:00', 22), 40), feed(at('10:00', 22), 10)] }); await app.go('Charts');
  await expect(fig).toHaveText('None in this period'); await expect(read).toHaveText('No feeds came close enough together.');
  await expect(cluster.locator('.cluster')).toHaveCount(0); await expect(cluster.locator('.fed')).toHaveCount(2); // no dot for a bottle
  await expect(cluster).toContainText('A cluster is 3 or more breast feeds in a row, each starting within 1h 30m of the one before.');

  await app.put({ entries: [feed(at('22:30', 23), 10), feed(at('23:30', 23), 10), feed(at('00:30', 24), 10)] });
  await expect(fig).toHaveText('1 of 3 days had a cluster'); await expect(read).toHaveText('On 23 Dec from 10:30 pm to 12:40 am, 3 feeds.', { ignoreCase: true });
  await expect(cluster.locator('.cluster')).toHaveCount(2); // the evening of one day and the morning of the next
  await expect(cluster.locator('.close')).toHaveCount(3);

  await app.put({ entries: [feed(at('22:00', 21), 10), feed(at('23:00', 21), 10), feed(at('23:50', 21), 10)] });
  await expect(read).toHaveText('Most often between 10pm and 1am, on 2 days. About 3 feeds in 2h 5m each time.');
  await cluster.locator('.hit').nth(1).tap();
  await expect(read).toHaveText('Mon, 21 Dec: 3 breast feeds, cluster of 3 from 10:00 pm to 12:00 am', { ignoreCase: true });
});

test('earlier and later, up to the first entry and today', async ({ app, page }) => {
  await app.open(log); await app.go('Charts');
  await expect(step(page, 'Later')).toBeDisabled();
  await step(page, 'Earlier').tap(); await expect(period(page)).toHaveText('13 Dec to 19 Dec');
  await expect(step(page, 'Earlier')).toBeDisabled();
  await expect(card(page, 'Sleep').locator('.fig')).toHaveText('4h a day');
  await step(page, 'Later').tap(); await expect(period(page)).toHaveText('20 Dec to 26 Dec');
  await step(page, 'Earlier').tap();
  await pick(page, 'Month').tap(); await expect(period(page)).toHaveText('December 2026'); // back to now
  await expect(step(page, 'Earlier')).toBeDisabled();
  await expect(step(page, 'Later')).toBeDisabled();
  await expect(card(page, 'Sleep').locator('.hit')).toHaveCount(25); // no days that are still to come
  await app.put({ settings: { dob: '2026-11-20' }, entries: [sleep(at('00:00', '2026-11-28'), at('05:00', '2026-11-28'))] });
  await step(page, 'Earlier').tap(); await expect(period(page)).toHaveText('November 2026');
  await expect(card(page, 'Sleep').locator('.fig')).toHaveText('5h a day');
});

test('one day, compared with the day before', async ({ app, page }) => {
  await app.open(log); await app.go('Charts'); await pick(page, 'Day').tap();
  const row = (name: string) => page.locator('.totals tr').filter({ has: page.getByRole('rowheader', { name, exact: true }) }).locator('td');
  await expect(period(page)).toHaveText('Today');
  await expect(step(page, 'Later')).toBeDisabled();
  await expect(page.locator('.chart .clock .mid')).toHaveText('3hasleep1feed');
  await expect(page.locator('.ring')).toHaveAttribute('aria-label', '3h asleep and 1 feed, shown on a 24-hour clock');
  await expect(card(page, 'Totals')).toContainText('The small text compares with yesterday by now.');
  await expect(row('Sleep')).toHaveText('3h6h less');
  await expect(row('Feeds')).toHaveText('11 less'); // yesterday's evening feed doesn't count yet
  await expect(row('Right')).toHaveText('0 minSame');
  await step(page, 'Earlier').tap();
  await expect(period(page)).toHaveText('Thu, 24 Dec');
  await expect(card(page, 'Totals')).toContainText('The small text compares with the day before.');
  await expect(row('Sleep')).toHaveText('9h3h more');
  await expect(row('Feeds')).toHaveText('31 more');
  await expect(row('Vitamin D')).toHaveText('No');
  await step(page, 'Earlier').tap(); await step(page, 'Earlier').tap(); await step(page, 'Earlier').tap();
  await expect(period(page)).toHaveText('Mon, 21 Dec');
  await expect(page.locator('#view')).toContainText('Nothing was logged in this period.');
});

test('tapping a day shows its numbers', async ({ app, page }) => {
  await app.open(log); await app.go('Charts');
  const sleeps = card(page, 'Sleep'), day = sleeps.locator('.hit');
  await expect(day).toHaveCount(7);
  await day.nth(4).tap();
  await expect(sleeps.locator('.read')).toHaveText('Thu, 24 Dec: 9h, night 7h, naps 2h');
  await day.nth(2).tap();
  await expect(sleeps.locator('.read')).toHaveText('Tue, 22 Dec: 7h, night 6h, naps 1h');
  await expect(sleeps.locator('.hit.on')).toHaveCount(1);
  await expect(day.nth(2)).toHaveClass(/on/);
  await day.nth(6).tap();
  await expect(sleeps.locator('.read')).toHaveText('Sat, 26 Dec: not here yet');
  await expect(card(page, 'Feeds').locator('.read')).toHaveText('1 more than the week before.'); // only this chart changes
  await card(page, 'Milk').locator('.hit').nth(3).tap();
  await expect(card(page, 'Milk').locator('.read')).toHaveText('Wed, 23 Dec: 0 ml pumped, 40 ml by bottle');
  await card(page, 'Diapers').locator('.hit').nth(3).tap();
  await expect(card(page, 'Diapers').locator('.read')).toHaveText('Wed, 23 Dec: 0 wet, 1 dirty, 1 not noted');
  await card(page, 'When Noor sleeps').locator('.hit').nth(4).tap();
  await expect(card(page, 'When Noor sleeps').locator('.read')).toHaveText('Thu, 24 Dec: 9h of sleep');
});

test('bars or lines, remembered after a reload', async ({ app, page }) => {
  await app.open(log); await app.go('Charts');
  await expect(pick(page, 'Bars')).toHaveAttribute('aria-checked', 'true');
  await expect(card(page, 'Sleep').locator('polyline')).toHaveCount(0);
  await pick(page, 'Lines').tap();
  await expect(card(page, 'Sleep').locator('polyline')).toHaveCount(2);
  await card(page, 'Sleep').locator('.hit').nth(4).tap();
  await expect(card(page, 'Sleep').locator('.read')).toHaveText('Thu, 24 Dec: 9h, night 7h, naps 2h');
  expect(await page.evaluate(() => localStorage.getItem('chart'))).toBe('line');
  await page.reload(); await app.ready();
  await app.tab('Charts').tap();
  await expect(pick(page, 'Lines')).toHaveAttribute('aria-checked', 'true');
  await expect(card(page, 'Sleep').locator('polyline')).toHaveCount(2);
  await pick(page, 'Bars').tap(); await expect(card(page, 'Sleep').locator('polyline')).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('chart'))).toBe('bar');
});

test('all numbers in a table', async ({ app, page }) => {
  await app.open(log); await app.go('Charts');
  const table = page.locator('details table');
  await expect(table).toBeHidden();
  await page.getByText('Show all numbers').tap();
  await expect(table).toBeVisible();
  await expect(table.locator('th[scope=col]')).toHaveText(['Day', 'Sleep', 'Night', 'Naps', 'Longest sleep', 'Feeds', 'Left', 'Right', 'By bottle', 'Pumped', 'Diapers', 'Wet only', 'Dirty, or both', 'Wet or dirty not noted', 'Vitamin D', 'Tummy time']);
  await expect(table.locator('th[scope=row]')).toHaveText(['20 Dec', '21 Dec', '22 Dec', '23 Dec', '24 Dec', '25 Dec']);
  await expect(table.locator('tr').nth(3).locator('td')).toHaveText(['7h', '6h', '1h', '6h', '1', '10 min', '5 min', '0 ml', '60 ml', '1', '1', '0', '0', 'Given', '0 min']);
  await expect(table.locator('tr').nth(5).locator('td')).toHaveText(['9h', '7h', '2h', '7h', '3', '30 min', '0 min', '0 ml', '90 ml', '0', '0', '0', '0', 'No', '0 min']);
});

test('on a Sunday morning only today is there', async ({ app, page }) => {
  await app.open({ now: at('10:00', 27), entries: [...log.entries, sleep(at('01:00', 27), at('04:00', 27))] }); await app.go('Charts');
  await expect(period(page)).toHaveText('27 Dec to 2 Jan');
  await expect(card(page, 'Sleep').locator('.fig')).toHaveText('3h so far today');
  await expect(card(page, 'Sleep').locator('.read')).toHaveText('Longest stretch 3h on 27 Dec.'); // half a day is not compared
  await expect(card(page, 'When Noor sleeps').locator('.read')).toHaveText('Each square is one hour of the day.');
});

test('weights since birth, and an empty log', async ({ app, page }) => {
  await app.open(); await app.go('Charts');
  await expect(page.locator('#view')).toContainText('Nothing was logged in this period.');
  await expect(step(page, 'Earlier')).toBeDisabled();
  await app.put({ entries: [other('growth', at('12:00', 3), { kg: 3.2 }), other('growth', at('12:00', 21), { kg: 3.85, cm: 52 })] });
  const weight = card(page, 'Weight');
  await expect(weight.locator('.hit')).toHaveCount(2);
  await weight.locator('.hit').first().tap();
  await expect(weight.locator('.read')).toHaveText('Thu, 3 Dec: 3.2 kg');
});
