import type { App } from './app.ts';
import { at, expect, feed, MIN, other, sleep, test } from './app.ts';

const NOW = at('16:10');
const sides = (app: App) => app.sheet.locator('.sides button');
const LEFT = 0, RIGHT = 1;

test('the timer: start, switch, pause, go on, finish, Undo', async ({ app, page }) => {
  await app.open({ entries: [feed(at('14:00'), 10, 5, { first: 'R', side: 'L' })], paused: true });
  await expect(app.act('feed')).toContainText('2h 10m ago, 15 min');
  await expect(app.act('feed').locator('.next-side')).toHaveText('Next sideLeft');
  await app.act('feed').tap();
  await app.title('Feed');
  await expect(sides(app).nth(LEFT)).toHaveText('Left0:00Start here');
  await expect(sides(app).nth(RIGHT)).toHaveText('Right0:00Tap to start');
  await expect(app.sheet).toContainText('Tap a side to start. Tap the other side to switch.');
  await expect(app.button('Finish feed')).toHaveCount(0);

  await sides(app).nth(LEFT).tap();
  await expect(sides(app).nth(LEFT)).toHaveAttribute('aria-pressed', 'true');
  await expect(app.sheet).toContainText('The timer keeps going, and anyone who shares the log can finish it.');
  const { id } = (await app.entries('feed'))[0];
  expect(await app.entry(id)).toMatchObject({ mode: 'breast', start: NOW, end: null, left: 0, right: 0, first: 'L', side: 'L', runFrom: NOW, by: 'You' });
  await page.clock.runFor(65_000);
  await expect(sides(app).nth(LEFT)).toHaveText('Left1:05Tap to pause');

  await sides(app).nth(RIGHT).tap();
  await page.clock.runFor(30_000);
  await expect(sides(app).nth(LEFT)).toHaveText('Left1:05Tap to start');
  await expect(sides(app).nth(RIGHT)).toHaveText('Right0:30Tap to pause');

  await sides(app).nth(RIGHT).tap();
  await page.clock.runFor(10_000);
  await expect(sides(app).nth(RIGHT)).toHaveText('Right0:30Tap to start');
  expect(await app.entry(id)).toMatchObject({ left: 65, right: 30, runFrom: null, end: null });

  await app.button('Close').tap();
  await expect(app.act('feed')).toContainText('Feeding now');
  await expect(app.act('feed')).toContainText('Paused, 1:35');
  await expect(app.act('feed').locator('.next-side')).toHaveCount(0);
  await app.act('feed').tap();
  await sides(app).nth(LEFT).tap();
  await app.button('Close').tap();
  await page.clock.runFor(60_000);
  await expect(app.act('feed')).toContainText('Left side, 2:35');

  await app.act('feed').tap();
  await app.button('Finish feed').tap();
  await expect(app.sheet).toBeHidden();
  await expect(app.toast).toContainText('Fed 3 min');
  expect(await app.entry(id)).toMatchObject({ start: NOW, end: NOW + 165_000, left: 125, right: 30, first: 'L', side: 'L', runFrom: null });
  await expect(app.item('Breastfed 3 min')).toContainText('Left 2 min, right 1 min');
  await expect(app.act('feed').locator('.next-side')).toHaveText('Next sideRight');
  await app.toast.getByRole('button', { name: 'Undo' }).tap();
  await expect(app.act('feed')).toContainText('Paused, 2:35');
  await expect(app.toast).toBeHidden();
});

test('121 minutes on the timer is asked about', async ({ app }) => {
  await app.open({ entries: [feed(NOW - 121 * MIN, 0, 0, { id: 'f', end: null, runFrom: NOW - 121 * MIN })] });
  await app.act('feed').tap(); await app.button('Finish feed').tap();
  await expect(app.sheet).toContainText('The timer counted 2h 1m. How long was this feed really?');
  expect((await app.entry('f'))!.end).toBe(null);
});

test('feeds started on both phones finish together', async ({ app }) => {
  await app.open({ entries: [feed(at('16:00'), 5, 0, { end: null }), feed(at('15:55'), 8, 0, { end: null })] });
  await app.act('feed').tap(); await app.button('Finish feed').tap();
  await expect(app.toast).toContainText('Fed 5 min');
  expect((await app.entries('feed')).filter(e => e.end === null)).toHaveLength(0);
});

test('the open timer follows someone else: start, switch, finish', async ({ app }) => {
  await app.open(); await app.act('feed').tap();
  await expect(app.button('Finish feed')).toHaveCount(0);
  await app.put({ entries: [feed(NOW, 0, 0, { id: 'f', end: null, runFrom: NOW })] });
  await expect(sides(app).nth(LEFT)).toHaveAttribute('aria-pressed', 'true');
  await app.put({ entries: [{ id: 'f', side: 'R', left: 300, runFrom: NOW }] });
  await expect(sides(app).nth(RIGHT)).toHaveAttribute('aria-pressed', 'true');
  await expect(sides(app).nth(LEFT)).toContainText('5:00');
  await app.put({ entries: [{ id: 'f', runFrom: null, right: 60, end: NOW + 6 * MIN }] });
  await expect(app.button('Finish feed')).toHaveCount(0);
  await expect(sides(app).nth(LEFT)).toHaveText('Left0:00Tap to start');
  await expect(sides(app).nth(RIGHT)).toHaveText('Right0:00Start here');
});

test('a past feed', async ({ app }) => {
  await app.open({ entries: [feed(at('12:00'), 10)], paused: true });
  await app.act('feed').tap(); await app.choice('Past feed').tap();
  await expect(app.choice('Past feed')).toHaveAttribute('aria-checked', 'true');
  await expect(app.field('Started').last()).toHaveValue('2026-12-25T15:50');
  await expect(app.field('Right').last()).toBeChecked(); // the side after Left
  const left = app.field('Left minutes'), right = app.field('Right minutes');
  await app.button('Save').tap();
  await app.error('Enter the minutes for at least one side.');
  await left.fill('60'); await app.button('Save').tap();
  await app.error('That feed would still be going. Choose an earlier start.');
  await left.fill('121'); await app.button('Save').tap(); await app.refused('Left minutes');
  expect(await app.entries('feed')).toHaveLength(1);
  await left.fill('8'); await right.fill('4'); await app.button('Save').tap();
  await expect(app.toast).toContainText('Feed saved');
  expect((await app.entries('feed'))[0]).toMatchObject({ mode: 'breast', start: at('15:50'), end: at('16:02'), left: 480, right: 240, first: 'R', side: 'L', runFrom: null, by: 'You' });
});

test('a past feed on one side started on that side', async ({ app }) => {
  await app.open({ entries: [feed(at('12:00'), 10)] });
  await app.act('feed').tap(); await app.choice('Past feed').tap();
  await app.field('Left minutes').fill('9'); await app.button('Save').tap();
  await expect(app.sheet).toBeHidden();
  expect((await app.entries('feed'))[0]).toMatchObject({ left: 540, right: 0, first: 'L', side: 'L' });
});

test('a bottle, with plus and minus', async ({ app }) => {
  await app.open(); await app.act('feed').tap(); await app.choice('Bottle').tap();
  const ml = app.field('Amount in ml').last();
  await expect(ml).toHaveValue('60');
  await app.button('5 ml more').tap(); await app.button('5 ml more').tap(); await app.button('5 ml less').tap();
  await expect(ml).toHaveValue('65');
  for (const [typed, button, then] of [['498', '5 ml more', '500'], ['7', '5 ml less', '5'], ['', '5 ml more', '5']]) {
    await ml.fill(typed); await app.button(button).tap(); await expect(ml).toHaveValue(then);
  }
  for (const wrong of ['501', '0', '']) { await ml.fill(wrong); await app.button('Save').tap(); await app.refused('Amount in ml'); }
  await ml.fill('75'); await app.button('Save').tap();
  await expect(app.toast).toContainText('Feed saved');
  await expect(app.item('Bottle, 75 ml')).toContainText('Pumped milk');
  await expect(app.act('feed')).toContainText('just now, 75 ml');
  expect((await app.entries('feed'))[0]).toMatchObject({ mode: 'bottle', ml: 75, by: 'You' });
  await app.act('feed').tap(); await app.choice('Bottle').tap();
  await expect(ml).toHaveValue('75'); // the last amount
});

test('a feed without details gets them later, and keeps what was typed', async ({ app }) => {
  await app.open({ entries: [other('feed', at('15:00'), { id: 'f', end: at('15:00') })] });
  await expect(app.act('feed')).toContainText('1h 10m ago');
  for (const kind of ['Breast', 'Bottle']) {
    await app.item('Feed').tap();
    await expect(app.sheet).toContainText('Add details (optional)');
    await app.sheet.locator('input[type=datetime-local]').fill('2026-12-25T14:40'); await app.field('Note').fill('At the clinic');
    await app.button(kind).tap();
    await expect(app.sheet.locator('input[type=datetime-local]')).toHaveValue('2026-12-25T14:40');
    await expect(app.field('Note')).toHaveValue('At the clinic');
    if (kind === 'Breast') { await expect(app.field('Left minutes')).toHaveValue('0'); await app.button('Close').tap(); await expect(app.sheet).toBeHidden(); }
  }
  await app.button('Save').tap();
  await expect(app.item('Bottle, 60 ml')).toContainText('“At the clinic”');
  expect(await app.entry('f')).toMatchObject({ mode: 'bottle', ml: 60, start: at('14:40'), note: 'At the clinic', by: 'Mama' });
});

test('a running feed has no minutes to edit; a finished one gets a new end with new minutes', async ({ app }) => {
  await app.open({ entries: [feed(at('16:05'), 0, 0, { end: null, runFrom: at('16:05') }), feed(at('12:00'), 10, 5, { id: 'f' })] });
  await app.item('4:05').tap();
  await expect(app.sheet).toContainText('The timer is running. You can change the minutes after you finish the feed.');
  await expect(app.field('Left minutes')).toHaveCount(0);
  await app.button('Close').tap();
  await app.item('12:00').tap();
  await expect(app.field('Left minutes')).toHaveValue('10');
  await app.field('Left minutes').fill('20'); await app.button('Save').tap();
  await expect(app.sheet).toBeHidden();
  expect(await app.entry('f')).toMatchObject({ left: 1200, right: 300, end: at('12:25') });
});

test('switching between timer, past feed and bottle keeps the sheet open', async ({ app }) => {
  await app.open({ entries: [sleep(at('13:00'), at('14:00'))] });
  await app.act('feed').tap();
  await expect(sides(app).nth(LEFT)).toContainText('Tap to start'); // no feed yet, so no side is suggested
  await app.choice('Bottle').tap(); await expect(app.field('Amount in ml').last()).toBeVisible();
  await app.choice('Past feed').tap(); await expect(app.field('Left minutes')).toBeVisible();
  await app.choice('Timer').tap(); await expect(sides(app)).toHaveCount(2);
  await expect(app.choice('Timer')).toHaveAttribute('aria-checked', 'true');
});
