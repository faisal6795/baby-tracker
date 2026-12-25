import { at, expect, sleep, test } from './app.ts';

test('Sleep starts now, and Undo takes it away', async ({ app, page }) => {
  await app.open({ entries: [sleep(at('13:00'), at('15:10'))], paused: true });
  await expect(page.locator('.clock .mid')).toHaveText('Awake1hsince 3:10 pm', { ignoreCase: true });
  await app.sleepButton.tap();
  await expect(app.toast).toContainText('Sleep started');
  await expect(page.locator('.clock .mid')).toHaveText('Asleep0 minsince 4:10 pm', { ignoreCase: true });
  await expect(app.wakeButton).toHaveText('Wake up');
  await expect(page.locator('.sky')).toHaveClass(/asleep/);
  await expect(app.item('Asleep now')).toContainText('You');
  expect((await app.entries('sleep'))[0]).toMatchObject({ start: at('16:10'), end: null, note: '', by: 'You' });
  await app.toast.getByRole('button', { name: 'Undo' }).tap();
  await expect(app.toast).toContainText('Removed');
  await expect(app.sleepButton).toHaveText('Sleep');
  await expect(page.locator('.sky')).not.toHaveClass(/asleep/);
  expect(await app.entries('sleep')).toHaveLength(1);
});

test('Wake up ends it now, and Undo lets it run on', async ({ app }) => {
  await app.open({ entries: [sleep(at('15:10'), null, { id: 's' })], paused: true });
  await app.wakeButton.tap();
  await expect(app.toast).toContainText('Slept 1h');
  await expect(app.item('Slept 1h')).toContainText('Until 4:10 pm', { ignoreCase: true });
  expect((await app.entry('s'))!.end).toBe(at('16:10'));
  await app.toast.getByRole('button', { name: 'Undo' }).tap();
  await expect(app.toast).toBeHidden();
  await expect(app.sleepButton).toHaveText('Asleep');
  expect((await app.entry('s'))!.end).toBe(null);
});

test('Undo does not open a second sleep when the other parent has started one', async ({ app }) => {
  await app.open({ entries: [sleep(at('15:10'), null, { id: 's' })] });
  await app.wakeButton.tap();
  await expect(app.toast).toContainText('Slept');
  await app.put({ entries: [sleep(at('16:10'), null)] });
  await app.toast.getByRole('button', { name: 'Undo' }).tap();
  await expect(app.toast).toBeHidden();
  expect((await app.entry('s'))!.end).not.toBe(null);
});

test('Add note in the message opens that sleep', async ({ app }) => {
  await app.open({ entries: [sleep(at('15:10'), null, { id: 's' })] });
  await app.wakeButton.tap();
  await app.toast.getByRole('button', { name: 'Add note' }).tap();
  await app.title('Edit sleep');
  await app.field('Note').fill('In the pram');
  await app.button('Save').tap();
  await expect(app.toast).toContainText('Sleep saved');
  await expect(app.item('Slept 1h')).toContainText('“In the pram”');
  expect((await app.entry('s'))!.note).toBe('In the pram');
});

test('two running sleeps both end with one tap', async ({ app }) => {
  await app.open({ entries: [sleep(at('15:30'), null), sleep(at('15:00'), null)] });
  await app.wakeButton.tap();
  await expect(app.toast).toContainText('Slept 1h 10m'); // the oldest one
  expect((await app.entries('sleep')).filter(e => e.end === null)).toHaveLength(0);
});

test('a sleep just under 16 hours ends without a question', async ({ app }) => {
  await app.open({ entries: [sleep(at('00:11'), null)] });
  await app.wakeButton.tap();
  await expect(app.toast).toContainText('Slept 15h 59m');
  await expect(app.sheet).toBeHidden();
});

test('a sleep over 16 hours is saved with the time the parent gives', async ({ app }) => {
  await app.open({ entries: [sleep(at('00:08'), null, { id: 's' })] });
  await app.wakeButton.tap();
  await app.title('Edit sleep');
  await expect(app.sheet).toContainText('This sleep has been running for 16h 2m. When did it really end?');
  await app.button('Save').tap();
  await app.error('That is 16h 2m of sleep. Check the dates.');
  expect((await app.entry('s'))!.end).toBe(null);
  await app.field('Woke up').fill('2026-12-25T06:30');
  await app.button('Save').tap();
  await expect(app.toast).toContainText('Sleep saved');
  await expect(app.sleepButton).toHaveText('Sleep');
  expect((await app.entry('s'))!.end).toBe(at('06:30'));
});

test('a forgotten sleep is added from the Awake side', async ({ app }) => {
  await app.open();
  await app.wakeButton.tap();
  await app.title('Sleep');
  await expect(app.sheet).toContainText('No sleep is running. When did this one start?');
  await expect(app.field('Fell asleep')).toHaveValue('');
  await expect(app.field('Woke up')).toHaveValue('2026-12-25T16:10');
  await app.button('Save').tap();
  await app.refused('Fell asleep');
  for (const [start, end, error] of [
    ['2026-12-25T15:00', '2026-12-25T14:00', 'Waking up has to be after falling asleep.'],
    ['2026-12-24T20:00', '2026-12-25T13:00', 'That is 17h of sleep. Check the dates.'],
    ['2026-11-29T20:00', '2026-11-30T02:00', 'That is before the date of birth. Check the year.'],
  ]) {
    await app.field('Fell asleep').fill(start); await app.field('Woke up').fill(end);
    await app.button('Save').tap();
    await app.error(error);
  }
  await app.field('Woke up').fill('2026-12-25T18:00');
  await app.button('Save').tap();
  await app.refused('Woke up'); // not in the future
  expect(await app.entries()).toEqual([]);
  await app.field('Fell asleep').fill('2026-12-25T13:00'); await app.field('Woke up').fill('2026-12-25T14:30');
  await app.button('Save').tap();
  await expect(app.toast).toContainText('Sleep saved');
  await expect(app.item('Slept 1h 30m')).toContainText('1:00 pm', { ignoreCase: true });
  expect((await app.entries())[0]).toMatchObject({ type: 'sleep', start: at('13:00'), end: at('14:30'), by: 'You' });
});

test('a running sleep can be edited, but has no wake-up time yet', async ({ app }) => {
  await app.open({ entries: [sleep(at('15:10'), null, { id: 's' })] });
  await app.item('Asleep now').tap();
  await expect(app.field('Woke up')).toHaveCount(0);
  await app.field('Fell asleep').fill('2026-12-25T15:40');
  await app.button('Save').tap();
  await expect(app.sheet).toBeHidden();
  expect(await app.entry('s')).toMatchObject({ start: at('15:40'), end: null });
});
