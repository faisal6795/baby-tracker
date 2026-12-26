import type { App } from './app.ts';
import { expect, test } from './app.ts';

const open = async (app: App) => { await app.page.getByRole('button', { name: 'Settings' }).tap(); await app.title('Settings'); };
const theme = (app: App) => app.page.locator('html');

test('light, dark or as the phone, kept after a reload', async ({ app, page }) => {
  await app.open();
  await expect(theme(app)).toHaveAttribute('data-theme', 'light');
  await open(app);
  await expect(app.choice('System')).toHaveAttribute('aria-checked', 'true');
  await app.choice('Dark').tap();
  await expect(app.choice('Dark')).toHaveAttribute('aria-checked', 'true');
  await expect(app.choice('System')).toHaveAttribute('aria-checked', 'false');
  await expect(theme(app)).toHaveAttribute('data-theme', 'dark');
  expect(await page.evaluate(() => localStorage.getItem('theme'))).toBe('dark');
  await page.reload(); await expect(theme(app)).toHaveAttribute('data-theme', 'dark'); await app.ready();

  await open(app); await app.choice('System').tap();
  await expect(theme(app)).toHaveAttribute('data-theme', 'light');
  await page.emulateMedia({ colorScheme: 'dark' }); await expect(theme(app)).toHaveAttribute('data-theme', 'dark'); // the phone turns dark
  await app.choice('Light').tap(); await expect(theme(app)).toHaveAttribute('data-theme', 'light');
  await page.reload(); await expect(theme(app)).toHaveAttribute('data-theme', 'light');
});

test('baby details', async ({ app, page }) => {
  await app.open(); await expect(page.locator('.baby')).toContainText('3 weeks 2 days old');
  await open(app); await app.button(/^Baby details/).tap(); await app.title('Baby details');
  const name = app.field('Baby’s name'), dob = app.field('Date of birth');
  await expect(name).toHaveValue('Noor'); await expect(dob).toHaveValue('2026-12-02');
  await name.fill('  '); await app.button('Save').tap(); await app.error('Enter the name.');
  await name.fill('Nora'); await dob.fill('2026-12-26'); await app.button('Save').tap(); await app.refused('Date of birth');
  await dob.fill('2026-12-10'); await app.button('Save').tap();
  await expect(app.toast).toContainText('Details saved');
  await expect(page.locator('.baby')).toHaveText('Nora2 weeks 1 day old');
  await open(app); await expect(app.button(/^Baby details/)).toContainText('Nora');
});

test('vitamin D dose', async ({ app }) => {
  await app.open({ settings: { vitd: '' } }); await open(app);
  await expect(app.button(/^Vitamin D dose/)).toContainText('Not set');
  await app.button(/^Vitamin D dose/).tap(); await app.title('Vitamin D dose');
  await app.field('Dose your doctor prescribed').fill('800 IU'); await app.button('Save dose').tap();
  await expect(app.toast).toContainText('Vitamin D dose saved');
  expect(await app.entries()).toEqual([]); // set, not given
  await open(app); await expect(app.button(/^Vitamin D dose/)).toContainText('800 IU');
});

test('reminders are off with made-up entries, and there is no login to leave', async ({ app }) => {
  await app.open(); await open(app);
  await expect(app.sheet).toContainText('Made-up entries. New ones are lost when the page reloads.');
  await expect(app.button(/^Log out/)).toHaveCount(0);
  await expect(app.button(/^Reminders on this device/)).toContainText('Off');
  await app.button(/^Reminders on this device/).tap(); await app.title('Reminders');
  await expect(app.sheet).toContainText('Vaccines: 3 days before and on the day, at 8 am.');
  await expect(app.sheet).toContainText('Appointments: 1 day and 2 hours before.');
  await expect(app.sheet).toContainText('Not available with made-up entries.');
  await expect(app.button(/Turn/)).toHaveCount(0);
  await app.button('Close').tap(); await expect(app.sheet).toBeHidden();
});
