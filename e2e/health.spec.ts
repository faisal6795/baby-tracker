import type { App } from './app.ts';
import { at, expect, other, test } from './app.ts';

const rows = (app: App) => app.page.locator('.visits li');
const row = (app: App, name: string) => rows(app).filter({ has: app.page.locator('b', { hasText: new RegExp(`^${name}$`) }) });
const hero = (app: App) => app.page.locator('.hero');
const visit = (id: string, given: number) => ({ id, given, note: '' });

test('mark the next vaccines as given', async ({ app }) => {
  await app.open(); await app.go('Health');
  await expect(hero(app)).toContainText('Next vaccines');
  await expect(hero(app).locator('h2')).toHaveText('In 19 days');
  await expect(hero(app)).toContainText('6 weeks, Wednesday');
  await expect(hero(app).locator('.doses li')).toHaveText(['DTP 1', 'Polio injection 1', 'Hib 1', 'Hepatitis B 2', 'Rotavirus 1', 'Pneumococcal 1']);
  await expect(row(app, 'Birth')).toContainText('Check the doctor’s card');
  await expect(row(app, '6 weeks')).toHaveClass(/now/);
  await expect(row(app, '6 weeks')).toContainText('13 Jan 2027');
  await expect(app.page.locator('#view')).toContainText('0 of 16 done');

  await hero(app).getByRole('button', { name: 'Mark as given' }).tap();
  await app.title('Vaccines at 6 weeks');
  await expect(app.field('Due on')).toHaveValue('2027-01-13');
  await expect(app.field('Given on')).toHaveValue('');
  await app.button('Given today').tap();
  await expect(app.field('Given on')).toHaveValue('2026-12-25');
  await app.field('Note').fill('Left leg'); await app.button('Save').tap();
  await expect(app.toast).toContainText('Vaccines at 6 weeks marked as given');
  await expect(row(app, '6 weeks')).toHaveClass(/done/);
  await expect(row(app, '6 weeks')).toContainText('Given 25 Dec');
  await expect(hero(app)).toContainText('10 weeks');
  await expect(app.page.locator('#view')).toContainText('1 of 16 done');
  expect((await app.data()).visits).toEqual([expect.objectContaining({ id: 'w6', given: at('12:00'), note: 'Left leg' })]);
  await expect(hero(app)).not.toContainText('Moved');
});

test('a visit marked by mistake can be cleared again', async ({ app, browserName }) => {
  await app.open({ visits: [visit('w6', at('12:00'))] }); await app.go('Health');
  await row(app, '6 weeks').getByRole('button').tap();
  await app.field('Given on').fill(''); await app.button('Save').tap();
  if (browserName === 'webkit') { // a known fault: WebKit calls an emptied date field invalid, so the form is not sent
    await app.refused('Given on'); await expect(app.sheet).toBeVisible();
    expect((await app.data()).visits[0].given).toBe(at('12:00'));
    return;
  }
  await expect(app.toast).toContainText('Vaccine date saved');
  await expect(row(app, '6 weeks')).toHaveClass(/now/);
});

test('dates given that can’t be right', async ({ app }) => {
  await app.open(); await app.go('Health');
  await row(app, 'Birth').getByRole('button').tap();
  await app.field('Given on').fill('2026-12-26'); await app.button('Save').tap(); await app.refused('Given on');
  await app.field('Given on').fill('2026-11-30'); await app.button('Save').tap();
  await app.error('That is before the date of birth. Check the year.');
  await app.field('Due on').fill(''); await app.field('Given on').fill('2026-12-02'); await app.button('Save').tap(); await app.refused('Due on');
  expect((await app.data()).visits).toEqual([]);
});

test('“Given today” counts as typing', async ({ app, page }) => {
  await app.open(); await app.go('Health');
  await hero(app).getByRole('button', { name: 'Mark as given' }).tap(); await app.button('Given today').tap();
  await page.touchscreen.tap(195, 40);
  await app.error('Not saved yet. Tap Save to keep this, or Close to discard it.');
});

test('a late visit moves the next one', async ({ app }) => {
  await app.open({ now: at('10:00', '2027-02-05'), visits: [visit('w6', at('12:00', '2027-01-31'))] }); await app.go('Health');
  await expect(hero(app)).toContainText('Moved to keep 4 weeks after the last visit.');
  await expect(hero(app)).toContainText('10 weeks, Sunday');
  await expect(row(app, '10 weeks')).toContainText('28 Feb 2027');
  await row(app, '10 weeks').getByRole('button').tap();
  await app.field('Due on').fill('2027-03-02'); await app.button('Save').tap();
  await expect(app.toast).toContainText('Vaccine date saved');
  await expect(row(app, '10 weeks')).toContainText('2 Mar 2027');
  await expect(hero(app)).not.toContainText('Moved');
});

test('overdue vaccines', async ({ app, page }) => {
  await app.open({ now: at('10:00', '2027-01-20') });
  await expect(page.locator('.upnext')).toContainText('Vaccines at 6 weeks7 days ago');
  await app.go('Health');
  await expect(hero(app)).toContainText('Overdue vaccines');
  await expect(hero(app).locator('h2')).toHaveText('7 days ago');
  await expect(row(app, '6 weeks')).toHaveClass(/late/);
  await expect(row(app, '6 weeks')).toContainText('Was due 13 Jan');
});

test('all visits or fewer; opening the tab again shows fewer', async ({ app, page }) => {
  await app.open(); await app.go('Health');
  await expect(rows(app)).toHaveCount(4);
  await page.getByRole('button', { name: 'Show all 16 visits' }).tap(); await expect(rows(app)).toHaveCount(16);
  await page.getByRole('button', { name: 'Show fewer visits' }).tap(); await expect(rows(app)).toHaveCount(4);
  await page.getByRole('button', { name: 'Show all 16 visits' }).tap(); await expect(rows(app)).toHaveCount(16);
  await app.go('Home'); await app.go('Health'); await expect(rows(app)).toHaveCount(4);
});

test('all vaccines given', async ({ app, page }) => {
  const ids = ['w6', 'w10', 'w14', 'm6', 'm7', 'm9', 'm12', 'm15', 'm16', 'm18', 'm19', 'm31', 'm43', 'y4', 'm55'];
  await app.open({ visits: ids.map(id => visit(id, at('12:00'))) });
  await expect(page.locator('.upnext')).toHaveCount(0);
  await app.go('Health');
  await expect(hero(app)).toHaveText('All vaccines givenEvery visit up to age 6 is marked as given.');
  await expect(page.locator('#view')).toContainText('15 of 16 done');
  await expect(rows(app)).toHaveCount(16);
});

test('appointments: add, edit, delete, Undo', async ({ app, page }) => {
  await app.open(); await app.go('Health');
  const all = page.locator('.appt');
  await expect(page.locator('#view')).toContainText('No appointments yet. Tap Add to schedule one.');
  await page.getByRole('button', { name: 'Add' }).first().tap();
  await app.title('New appointment');
  await expect(app.field('Date and time')).toHaveValue('2026-12-26T10:00');
  await app.button('Save appointment').tap(); await app.refused('What is it for?');
  await app.field('What is it for?').fill('  '); await app.button('Save appointment').tap(); await app.error('Enter what the appointment is for.');
  await app.field('What is it for?').fill('Check-up'); await app.field('Doctor or place').fill('Clinic'); await app.field('Note').fill('Ask about sleep');
  await app.button('Save appointment').tap();
  await expect(app.toast).toContainText('Appointment saved');
  await expect(all).toHaveCount(1);
  await expect(all).toContainText(/Check-up\s*10:00 am, Clinic\s*Ask about sleep\s*tomorrow/i);
  const [saved] = (await app.data()).appointments;
  expect(saved).toMatchObject({ title: 'Check-up', place: 'Clinic', note: 'Ask about sleep', start: at('10:00', 26) });

  await app.go('Home');
  await expect(page.locator('.upnext')).toContainText('Check-up10:00 am, tomorrow', { ignoreCase: true });
  await page.locator('.upnext').tap(); await expect(page.locator('#view h1')).toHaveText('Health');
  await expect(app.tab('Health')).toHaveAttribute('aria-selected', 'true');

  await all.tap(); await app.title('Edit appointment');
  await app.put({ appointments: [{ id: saved.id, place: 'Hospital' }] }); // the other parent, meanwhile
  await app.field('Date and time').fill('2026-12-27T09:30'); await app.button('Save appointment').tap();
  await expect(all).toContainText(/9:30 am, Hospital.*in 2 days/is);

  await all.tap(); await app.button('Delete appointment').tap();
  await expect(app.toast).toContainText('Appointment deleted'); await expect(all).toHaveCount(0);
  await app.toast.getByRole('button', { name: 'Undo' }).tap();
  await expect(app.toast).toContainText('Appointment restored');
  await expect(all).toContainText(/9:30 am, Hospital/i);
});

test('appointments still to come are first, past ones after them', async ({ app, page }) => {
  const appointment = (title: string, start: number) => ({ id: title, title, start, place: '', note: '' });
  await app.open({ appointments: [appointment('Old', at('10:00', 10)), appointment('Later', at('10:00', 30)), appointment('Recent', at('10:00', 20)), appointment('Soon', at('18:00'))] });
  await expect(page.locator('.upnext')).toContainText('Soon');
  await app.go('Health');
  await expect(page.locator('.appt b:not(.leaf b)')).toHaveText(['Soon', 'Later', 'Recent', 'Old']);
  await expect(page.locator('.appt .status')).toHaveText(['today', 'in 5 days', 'Past', 'Past']);
});

test('growth compared with the time before', async ({ app, page }) => {
  await app.open({ entries: [other('growth', at('12:00', 3), { kg: 3.2, cm: 50 }), other('growth', at('12:00', 6), { kg: 3.05 }), other('growth', at('12:00', 20), { kg: 3.85, cm: 51.5 })] });
  await app.go('Health');
  await expect(page.locator('.growth > div')).toHaveText(['Weight3.85 kg+800 gsince 6 Dec', 'Length51.5 cm+1.5 cmsince 3 Dec', 'HeadNot measured']);
  await page.getByRole('button', { name: 'Add' }).nth(1).tap(); await app.title('Growth');
  await app.field('Weight in kg').fill('3.8'); await app.button('Save').tap();
  await expect(page.locator('.growth > div').first()).toHaveText('Weight3.8 kg−50 gsince 20 Dec');
});
