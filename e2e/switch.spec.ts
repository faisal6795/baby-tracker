// The Asleep/Awake switch, the feed timer and the vaccine form: a mistake here saves wrong times and dates.
import { App, at, drag, expect, feed, finger, middle, MIN, MOTION, sleep, test } from './app.ts';

const NOW = at('16:10');
const asleep = (hours = 1) => ({ entries: [sleep(NOW - hours * 60 * MIN, null)] });
// What the switch shows, how many sleeps are running, and whether a form is open.
async function is(app: App, shown: string, running: number, form = false) {
  const on = app.page.locator('.pair [aria-checked=true]');
  await expect(on).toHaveText(shown);
  await expect(app.sheet).toBeVisible({ visible: form });
  await expect(app.page.locator('.pair')).not.toHaveAttribute('data-glass-moving'); // the drop has landed
  expect((await app.entries('sleep')).filter(e => e.end === null)).toHaveLength(running);
}

test('a tap changes it once', async ({ app }) => {
  await app.open(asleep()); await is(app, 'Asleep', 1);
  await app.wakeButton.tap(); await is(app, 'Awake', 0);
  await app.sleepButton.tap(); await app.sleepButton.tap(); await is(app, 'Asleep', 1);
  expect(await app.entries('sleep')).toHaveLength(2);
});
test.describe(() => {
  test.use(MOTION);
  test('a drag changes it once', { tag: '@touch' }, async ({ app, page }) => {
    await app.open(asleep());
    await drag(page, app.sleepButton, app.wakeButton); await is(app, 'Awake', 0);
    await drag(page, app.wakeButton, app.sleepButton); await is(app, 'Asleep', 1);
  });
});
test('a double tap on Wake up opens nothing; a later tap on Awake adds a forgotten sleep', async ({ app }) => {
  await app.open(asleep());
  await app.wakeButton.tap(); await app.wakeButton.tap(); await is(app, 'Awake', 0);
  const [last] = await app.entries('sleep');
  await app.put({ entries: [{ id: last.id, end: last.end - 6000 }] });
  await app.wakeButton.tap(); await is(app, 'Awake', 0, true);
});
test.describe(() => {
  test.use(MOTION);
  test('a tap that slips a little changes it once', { tag: '@touch' }, async ({ app, page }) => {
    await app.open({ entries: [sleep(at('15:00'), null)] }); const hand = await finger(page), to = await middle(app.wakeButton);
    await hand.down(to.x, to.y); await hand.by(6, 2); await hand.up();
    await expect.poll(async () => (await app.entries('sleep'))[0].end).not.toBeNull();
    await page.waitForTimeout(900);
    expect(await app.entries('sleep')).toHaveLength(1); await expect(app.sheet).toBeHidden();
  });
});

test('two people tap Wake up: the later tap opens nothing', async ({ app }) => {
  await app.open({ ...asleep(), paused: true });
  const [running] = await app.entries('sleep');
  await app.put({ entries: [{ id: running.id, end: NOW - 2000 }] });
  await expect(app.wakeButton).toHaveText('Awake');
  await app.wakeButton.tap(); await is(app, 'Awake', 0);
});
test('a finger that never reports lifting changes nothing, and new entries show again', async ({ app }) => {
  await app.open(asleep());
  await app.sleepButton.evaluate(n => {
    const r = n.getBoundingClientRect();
    for (const [type, dx] of [['pointerdown', 0], ['pointermove', 80], ['pointermove', 160]] as const) n.dispatchEvent(new PointerEvent(type, { bubbles: true, isPrimary: true, pointerId: 77, pointerType: 'touch', clientX: r.x + 40 + dx, clientY: r.y + 20 }));
  });
  await app.put({ entries: [{ id: 'd', type: 'diaper', kind: 'wet', start: NOW, note: '', by: 'Mama' }] });
  await app.page.locator('.sum').tap();
  await is(app, 'Asleep', 1);
  await expect(app.act('diaper')).toContainText('just now');
});
test.describe(() => {
  test.use(MOTION);
  test('the other phone starts the sleep during a drag to Sleep', { tag: '@touch' }, async ({ app, page }) => {
    await app.open({ entries: [sleep(at('13:00'), at('15:00'))] });
    await drag(page, app.wakeButton, app.sleepButton, () => app.put({ entries: [sleep(NOW - MIN, null)] }));
    await is(app, 'Asleep', 1);
  });
});
test('a sleep too long to be true asks for the real time first', async ({ app }) => {
  await app.open(asleep(26));
  await app.wakeButton.tap(); await is(app, 'Asleep', 1, true);
  await expect(app.field('Fell asleep')).toHaveValue('2026-12-24T14:10');
  await expect(app.field('Woke up')).toHaveValue('2026-12-25T16:10');
});
test.describe(() => {
  test.use(MOTION);
  test('a drag also asks about a sleep too long to be true', { tag: '@touch' }, async ({ app, page }) => {
    await app.open(asleep(26));
    await drag(page, app.sleepButton, app.wakeButton); await is(app, 'Asleep', 1, true);
  });
});
test('of two running sleeps, the too long one is asked about', async ({ app }) => {
  await app.open({ entries: [sleep(NOW - 60 * MIN, null), sleep(NOW - 26 * 60 * MIN, null)] });
  await app.wakeButton.tap(); await is(app, 'Asleep', 2, true);
  await expect(app.field('Fell asleep')).toHaveValue('2026-12-24T14:10');
});

const running = (minutes: number) => ({ entries: [feed(NOW - minutes * MIN, 0, 0, { id: 'f', end: null, runFrom: NOW - minutes * MIN })] });
const finish = async (app: App) => { await app.act('feed').tap(); await app.button('Finish feed').tap(); };
const length = (f: any) => ({ minutes: Math.round(f.left / 60), length: f.end && Math.round((f.end - f.start) / MIN) });

test('a feed timer of 120 minutes is saved', async ({ app }) => {
  await app.open(running(120)); await finish(app);
  await expect(app.sheet).toBeHidden();
  expect(length(await app.entry('f'))).toEqual({ minutes: 120, length: 120 });
});
test('a feed timer left running asks for the real minutes', async ({ app }) => {
  await app.open(running(480)); await finish(app);
  await app.title('Edit feed');
  expect(length(await app.entry('f'))).toEqual({ minutes: 0, length: null });
  await app.button('Save').tap(); await app.refused('Left minutes'); // 480 minutes can't be saved
  expect((await app.entry('f'))!.end).toBe(null);
  await app.field('Left minutes').fill('15'); await app.button('Save').tap();
  await expect(app.sheet).toBeHidden();
  expect(length(await app.entry('f'))).toEqual({ minutes: 15, length: 15 });
});
test('Undo after Finish opens the feed again with its minutes', async ({ app }) => {
  await app.open({ entries: [feed(NOW - 20 * MIN, 20, 0, { id: 'f', end: null })] });
  const before = await app.entry('f');
  await finish(app);
  await expect.poll(async () => (await app.entry('f'))!.end).not.toBe(null);
  await app.toast.getByRole('button', { name: 'Undo' }).tap();
  await expect.poll(() => app.entry('f')).toEqual(before);
});
const ENDS = 'ends with its own minutes when the next one starts', GOES_ON = 'goes on after a short break';
for (const [ago, was] of [[190, ENDS], [81, ENDS], [79, GOES_ON], [75, GOES_ON]] as const) test(`a feed of 20 minutes, started ${ago} minutes ago and paused, ${was}`, async ({ app }) => {
  await app.open({ entries: [feed(NOW - ago * MIN, 20, 0, { id: 'f', end: null })] });
  await app.act('feed').tap(); await app.sheet.locator('.sides button').nth(1).tap();
  await expect(app.sheet.locator('.sides button').nth(1)).toHaveAttribute('aria-pressed', 'true');
  const feeds = await app.entries('feed'), old = (await app.entry('f'))!;
  expect(feeds.filter(e => e.end === null)).toHaveLength(1);
  expect([feeds.length, old.left, old.right, old.end]).toEqual(was === ENDS ? [2, 1200, 0, old.start + 20 * MIN] : [1, 1200, 0, null]);
});
test('a note on a visit does not fix its date; a late visit before it still moves it', async ({ app }) => {
  await app.open(); await app.go('Health');
  const due = app.field('Due on'), saved = async (id: string) => (await app.data()).visits.find(v => v.id === id);
  const open = (name: string) => app.page.locator('.visits button', { hasText: name }).tap();
  const save = async () => { await app.button('Save').tap(); await expect(app.sheet).toBeHidden(); };
  await open('10 weeks'); await expect(due).toHaveValue('2027-02-10');
  await app.field('Note').fill('ask'); await save();
  expect(await saved('w10')).toEqual({ id: 'w10', note: 'ask', given: null });
  await app.put({ visits: [{ id: 'w6', given: at('12:00', '2027-01-31'), note: '' }] });
  await open('10 weeks'); await expect(due).toHaveValue('2027-02-28'); // 28 days after the late visit
  await due.fill('2027-03-20'); await save();
  await open('10 weeks'); await expect(due).toHaveValue('2027-03-20'); // a date chosen by hand stays
  await app.field('Note').fill('moved'); await save();
  await open('14 weeks');
  await app.put({ visits: [{ id: 'w14', given: 5, note: '' }] }); // someone else marks it as given while this form is open
  await app.field('Note').fill('mine'); await save();
  expect(await saved('w14')).toMatchObject({ note: 'mine', given: 5 });
});
