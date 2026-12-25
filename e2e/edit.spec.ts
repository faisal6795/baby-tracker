// Changing entries, and never losing typed text.
import { at, diaper, expect, other, sleep, test } from './app.ts';

const WARNING = 'Not saved yet. Tap Save to keep this, or Close to discard it.';
const outside = { x: 195, y: 60 };

test('edit an entry, by either parent', async ({ app }) => {
  await app.open({ entries: [diaper(at('15:00'), 'wet', { id: 'd' }), other('bath', at('10:00'), { by: undefined })] });
  await app.item('Bath').tap(); await app.title('Edit bath');
  await expect(app.sheet).toContainText('From your previous app');
  await app.button('Close').tap();
  await app.item('Wet diaper').tap(); await app.title('Edit diaper');
  await expect(app.sheet.locator('h2')).toBeFocused(); // no field, or the keyboard would cover the sheet
  await expect(app.sheet).toContainText('Logged by Mama');
  await expect(app.field('Wet')).toBeChecked();
  await app.sheet.locator('label', { hasText: 'Both' }).tap();
  await app.sheet.locator('input[type=datetime-local]').fill('2026-12-25T14:45');
  await app.button('Save').tap();
  await expect(app.toast).toContainText('Diaper saved');
  await expect(app.item('Wet and dirty diaper')).toContainText('2:45 pm', { ignoreCase: true });
  expect(await app.entry('d')).toMatchObject({ kind: 'both', start: at('14:45'), by: 'Mama' });
});

test('a diaper without a kind can be saved as it is', async ({ app }) => {
  await app.open({ entries: [diaper(at('15:00'), undefined, { id: 'd', kind: undefined })] });
  await app.item('Diaper').tap(); await app.field('Note').fill('Small'); await app.button('Save').tap();
  await expect(app.sheet).toBeHidden();
  expect((await app.entry('d'))!.note).toBe('Small');
});

test('delete, and Undo brings it back', async ({ app }) => {
  await app.open({ entries: [diaper(at('15:00'), 'dirty', { id: 'd', note: 'Green' })] });
  const before = await app.entry('d');
  await app.item('Dirty diaper').tap(); await app.button('Delete entry').tap();
  await expect(app.sheet).toBeHidden();
  await expect(app.toast).toContainText('Entry deleted');
  await expect(app.item('Dirty diaper')).toHaveCount(0);
  expect(await app.entries()).toEqual([]);
  await app.toast.getByRole('button', { name: 'Undo' }).tap();
  await expect(app.toast).toContainText('Entry restored');
  await expect(app.item('Dirty diaper')).toContainText('“Green”');
  expect(await app.entry('d')).toEqual(before);
});

test('typed text survives a tap outside and Escape; Close discards it', async ({ app, page }) => {
  await app.open({ entries: [diaper(at('15:00'), 'wet', { id: 'd' })] });
  await app.item('Wet diaper').tap();
  await app.field('Note').fill('Rash');
  await page.touchscreen.tap(outside.x, outside.y);
  await app.error(WARNING);
  await expect(app.field('Note')).toHaveValue('Rash');
  await app.button('Close').tap();
  await expect(app.sheet).toBeHidden();
  expect((await app.entry('d'))!.note).toBe('');

  await app.item('Wet diaper').tap();
  await expect(app.field('Note')).toHaveValue('');
  await app.field('Note').fill('Rash');
  await page.keyboard.press('Escape');
  await app.error(WARNING);
  await expect(app.sheet).toBeVisible();
});

test('without typing, a tap outside and Escape close the sheet; a tap inside does not', async ({ app, page }) => {
  await app.open();
  await app.act('pump').tap();
  await app.sheet.locator('h2').tap(); await expect(app.sheet).toBeVisible();
  await page.touchscreen.tap(outside.x, outside.y); await expect(app.sheet).toBeHidden();
  await app.act('pump').tap(); await expect(app.sheet).toBeVisible();
  await page.keyboard.press('Escape'); await expect(app.sheet).toBeHidden();
});

test('plus and minus count as typing', async ({ app, page }) => {
  await app.open(); await app.act('pump').tap();
  await app.button('5 ml more').tap();
  await page.touchscreen.tap(outside.x, outside.y);
  await app.error(WARNING);
});

test('a change from the other phone leaves an open form alone, and saving sends only what was changed here', async ({ app }) => {
  await app.open({ entries: [sleep(at('15:10'), null, { id: 's' })] });
  await app.item('Asleep now').tap();
  await app.field('Note').fill('In the pram');
  await app.put({ entries: [{ id: 's', end: at('16:00') }, diaper(at('16:05'))] }); // Mama taps Wake up and logs a diaper
  await expect(app.act('diaper')).toContainText('5 min ago');
  await expect(app.field('Note')).toHaveValue('In the pram');
  await app.title('Edit sleep');
  await app.button('Save').tap();
  await expect(app.item('Slept 50 min')).toContainText('“In the pram”');
  expect(await app.entry('s')).toMatchObject({ end: at('16:00'), note: 'In the pram' });
});

test('an untouched field does not undo the other parent’s edit', async ({ app }) => {
  await app.open({ entries: [diaper(at('15:00'), 'wet', { id: 'd' })] });
  await app.item('Wet diaper').tap();
  await app.put({ entries: [{ id: 'd', note: 'Rash', kind: 'both' }] });
  await app.sheet.locator('input[type=datetime-local]').fill('2026-12-25T14:00'); await app.button('Save').tap();
  await expect(app.sheet).toBeHidden();
  expect(await app.entry('d')).toMatchObject({ start: at('14:00'), note: 'Rash', kind: 'both' });
});

test('two quick taps on Save add one entry', async ({ app, page }) => {
  await app.open(); await app.act('pump').tap();
  const save = (await app.button('Save').boundingBox())!, spot = [save.x + save.width / 2, save.y + save.height / 2] as const;
  await page.touchscreen.tap(...spot); await page.touchscreen.tap(...spot);
  // The second tap can come after the sheet has closed and open the tab below it, so only the entries are looked at.
  await expect.poll(async () => (await app.entries('pump')).length).toBe(1);
  await page.waitForTimeout(300);
  expect(await app.entries('pump')).toHaveLength(1);
});

test('words are shown as typed, never as code', async ({ app, page }) => {
  await app.open({ settings: { name: 'Noor' }, entries: [diaper(at('15:00'), 'wet', { note: '<b>1 & 2</b> "x"' })] });
  await expect(app.item('Wet diaper')).toContainText('“<b>1 & 2</b> "x"”');
  await app.item('Wet diaper').tap();
  await expect(app.field('Note')).toHaveValue('<b>1 & 2</b> "x"');
  await app.button('Close').tap();
  await app.put({ settings: { name: '<i>Noor</i>' } });
  await expect(page.locator('.baby h1')).toHaveText('<i>Noor</i>');
});

for (const close of ['Close', 'Escape']) test(`focus goes back to the button that opened the sheet (${close})`, async ({ app, page }) => {
  await app.open();
  await app.act('pump').focus(); await page.keyboard.press('Enter');
  await expect(app.sheet).toBeVisible();
  await expect(app.act('pump')).not.toBeFocused();
  if (close === 'Close') await app.button('Close').tap(); else await page.keyboard.press('Escape');
  await expect(app.sheet).toBeHidden();
  await expect(app.act('pump')).toBeFocused();
});

test('focus goes back to the entry that was changed', async ({ app, page }) => {
  await app.open({ entries: [diaper(at('15:00'))] });
  await app.item('Wet diaper').focus(); await page.keyboard.press('Enter');
  await app.field('Note').fill('Rash'); await app.button('Save').tap();
  await expect(app.item('“Rash”')).toBeFocused();
});
