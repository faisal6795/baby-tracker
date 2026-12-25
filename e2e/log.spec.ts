// One-tap entries and the forms behind More.
import type { App } from './app.ts';
import { at, diaper, expect, other, test } from './app.ts';

const NOW = at('16:10');
const more = async (app: App, name: string) => { await app.act('plain').tap(); await app.button(new RegExp(`^${name}`)).tap(); };

test('diapers: wet, dirty or both, with Undo', async ({ app }) => {
  await app.open({ paused: true });
  await expect(app.act('diaper')).toContainText('None yet');
  for (const [button, kind, name] of [['Wet', 'wet', 'Wet diaper'], ['Dirty', 'dirty', 'Dirty diaper'], ['Both', 'both', 'Wet and dirty diaper']]) {
    await app.act('diaper').tap(); await app.title('Diaper');
    await app.button(button).tap();
    await expect(app.sheet).toBeHidden();
    await expect(app.toast).toContainText(`${name} saved`);
    expect(await app.entries('diaper')).toEqual([expect.objectContaining({ kind, start: NOW, note: '', by: 'You' })]);
    await expect(app.act('diaper')).toContainText('just now');
    await app.toast.getByRole('button', { name: 'Undo' }).tap();
    await expect(app.toast).toContainText('Removed');
    await expect(app.item(name)).toHaveCount(0);
    expect(await app.entries()).toEqual([]);
  }
});

test('vitamin D asks for the dose the first time, then takes one tap', async ({ app }) => {
  await app.open({ settings: { vitd: '' } });
  await app.act('vitd').tap(); await app.title('Vitamin D dose');
  const dose = app.field('Dose your doctor prescribed');
  await app.button('Save dose').tap(); await app.refused('Dose your doctor prescribed');
  await dose.fill('  '); await app.button('Save dose').tap(); await app.error('Enter the dose.');
  await dose.fill(' 400 IU '); await app.button('Save dose').tap();
  await expect(app.toast).toContainText('Vitamin D saved, 400 IU');
  expect((await app.data()).settings.vitd).toBe('400 IU');
  expect(await app.entries()).toEqual([expect.objectContaining({ type: 'vitd', dose: '400 IU', by: 'You' })]);
});

test('vitamin D: one tap, and a second dose on the same day asks', async ({ app }) => {
  await app.open({ entries: [other('vitd', at('09:00', 24), { dose: '400 IU' })] });
  await expect(app.act('vitd')).toContainText('Not given yet today');
  await app.act('vitd').tap();
  await expect(app.toast).toContainText('Vitamin D saved, 400 IU');
  await expect(app.sheet).toBeHidden();
  await expect(app.act('vitd')).toContainText('Given 4:10 pm', { ignoreCase: true });
  await expect(app.act('vitd')).toHaveClass(/given/);
  const doses = async () => (await app.entries('vitd')).length;

  await app.act('vitd').tap(); await app.title('Already given today');
  await expect(app.sheet).toContainText('You logged 400 IU at 4:10 pm.', { ignoreCase: true });
  await app.button('Don’t log another').tap();
  await expect(app.sheet).toBeHidden(); expect(await doses()).toBe(2);
  await app.act('vitd').tap(); await app.button('Log another dose').tap();
  await expect(app.sheet).toBeHidden(); expect(await doses()).toBe(3);
});

test('pumping starts at the last amount', async ({ app }) => {
  await app.open({ paused: true });
  await app.act('pump').tap(); await app.title('Pumping');
  const ml = app.field('Amount in ml').last();
  await expect(ml).toHaveValue('60');
  await expect(app.sheet.locator('input[type=datetime-local]')).toHaveValue('2026-12-25T16:10');
  await app.button('5 ml more').tap(); await app.button('Save').tap();
  await expect(app.toast).toContainText('Pumping saved');
  await expect(app.act('pump')).toContainText('just now, 65 ml');
  expect((await app.entries('pump'))[0]).toMatchObject({ ml: 65, minutes: null, start: NOW, by: 'You' });
  await app.act('pump').tap(); await expect(ml).toHaveValue('65');
  await app.field('Minutes (optional)').fill('181'); await app.button('Save').tap(); await app.refused('Minutes (optional)');
  await app.field('Minutes (optional)').fill('15'); await app.button('Save').tap();
  await expect(app.item('Pumped 65 ml').filter({ hasText: '15 min' })).toHaveCount(1);
});

test('More shows when each thing was last logged', async ({ app }) => {
  await app.open({ entries: [other('bath', at('14:10'), {})] });
  await app.act('plain').tap(); await app.title('Log something else');
  await expect(app.sheet.locator('.menu button')).toHaveText(['MedicineNone yet', 'Tummy timeNone yet', 'Bath2h ago', 'GrowthNone yet', 'NoteNone yet']);
});

test('medicine shows the last one given and suggests known names', async ({ app, page }) => {
  await app.open({ entries: [other('med', at('14:10'), { name: 'Nose drops', dose: '1 drop' }), other('med', at('09:00', 24), { name: 'Nose drops', dose: '2 drops' }), other('med', at('08:00', 23), { name: 'Gripe water', dose: '5 ml' })] });
  await more(app, 'Medicine'); await app.title('Medicine');
  await expect(app.sheet).toContainText(/Last given: Nose drops, 1 drop, Fri, 25 Dec at 2:10 pm\s+by Mama\./i);
  const list = (await app.field('Medicine').getAttribute('list'))!;
  await expect(page.locator(`#${list} option`)).toHaveCount(2);
  expect(await page.locator(`#${list} option`).evaluateAll(all => all.map(o => (o as HTMLOptionElement).value))).toEqual(['Nose drops', 'Gripe water']);
  await app.field('Medicine').fill('  '); await app.field('Dose').fill('  '); await app.button('Save').tap();
  await app.error('Enter the name of the medicine.');
  await app.field('Medicine').fill('Gripe water'); await app.button('Save').tap();
  await app.error('Enter the dose.');
  await app.field('Dose').fill('5 ml'); await app.button('Save').tap();
  await expect(app.toast).toContainText('Medicine saved');
  await expect(app.item('Gripe water')).toContainText('5 ml');
});

test('growth needs one measurement', async ({ app }) => {
  await app.open();
  await more(app, 'Growth');
  await app.button('Save').tap(); await app.error('Enter at least one measurement.');
  await app.field('Weight in kg').fill('41'); await app.button('Save').tap(); await app.refused('Weight in kg');
  await app.field('Weight in kg').fill('3.85'); await app.field('Head in cm').fill('35.4'); await app.button('Save').tap();
  await expect(app.toast).toContainText('Growth saved');
  await expect(app.item('Growth')).toContainText('3.85 kg, head 35.4 cm');
  expect((await app.entries())[0]).toMatchObject({ kg: 3.85, cm: null, head: 35.4 });
});

test('tummy time, bath and note', async ({ app }) => {
  await app.open();
  await more(app, 'Tummy time');
  await expect(app.field('Minutes')).toHaveValue('5');
  for (const wrong of ['0', '121']) { await app.field('Minutes').fill(wrong); await app.button('Save').tap(); await app.refused('Minutes'); }
  await app.field('Minutes').fill('7'); await app.button('Save').tap();
  await expect(app.item('Tummy time 7 min')).toBeVisible();

  await more(app, 'Bath');
  await app.sheet.locator('input[type=datetime-local]').fill('2026-12-25T10:30'); await app.button('Save').tap();
  await expect(app.toast).toContainText('Bath saved');
  await expect(app.item('Bath')).toContainText('10:30 am', { ignoreCase: true });

  await more(app, 'Note');
  await app.field('Note').fill('   '); await app.button('Save').tap(); await app.error('Write the note first.');
  await app.field('Note').fill('First smile'); await app.button('Save').tap();
  await expect(app.toast).toContainText('Note saved');
  await expect(app.item('First smile').locator('.words')).toHaveText('First smile');
  expect((await app.entries()).map(e => e.type).sort()).toEqual(['bath', 'note', 'tummy']);
});

test('a time in the future or before the birth is refused', async ({ app }) => {
  await app.open({ entries: [diaper(at('15:00'), 'wet', { id: 'd' })] });
  await app.item('Wet diaper').tap();
  const time = app.sheet.locator('input[type=datetime-local]');
  await time.fill('2026-12-25T16:30'); await app.button('Save').tap(); await app.refused('Time');
  await time.fill('2026-11-30T16:30'); await app.button('Save').tap(); await app.error('That is before the date of birth. Check the year.');
  await time.fill(''); await app.button('Save').tap(); await app.refused('Time');
  expect((await app.entry('d'))!.start).toBe(at('15:00'));
});
