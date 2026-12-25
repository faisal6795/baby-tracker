import { at, bottle, diaper, expect, feed, other, sleep, test } from './app.ts';

const days = [25, 24, 22, 21, 20]; // nothing on the 23rd
const log = { entries: days.flatMap(d => [bottle(at('08:00', d), 60), diaper(at('09:00', d)), diaper(at('10:00', d), 'dirty'), sleep(at('12:00', d), at('13:00', d)), feed(at('14:00', d), 10)]) };

test('today and two more days, then one more day with each tap', async ({ app, page }) => {
  await app.open(log); await app.go('History');
  const heads = page.locator('.group h2'), more = page.getByRole('button', { name: 'Show more data' });
  await expect(heads).toHaveText(['Today 1h sleep, 2 feeds', 'Thu, 24 Dec 1h sleep, 2 feeds', 'Tue, 22 Dec 1h sleep, 2 feeds']);
  await expect(page.locator('#view')).toContainText('Next: Mon, 21 Dec');
  await more.tap(); await expect(heads).toHaveCount(4);
  await expect(page.locator('#view')).toContainText('Next: Sun, 20 Dec');
  await more.tap(); await expect(heads).toHaveCount(5);
  await expect(more).toHaveCount(0);
  await expect(page.locator('.group').last().locator('.item')).toHaveCount(5);
});

test('filters', async ({ app, page }) => {
  await app.open({ entries: [...log.entries, other('med', at('11:00', 22), { name: 'Nose drops', dose: '1 drop' })] }); await app.go('History');
  const filter = (name: string) => page.locator('.filters').getByRole('button', { name, exact: true });
  await expect(filter('All')).toHaveAttribute('aria-pressed', 'true');
  await filter('Feeds').tap();
  await expect(filter('Feeds')).toHaveAttribute('aria-pressed', 'true');
  await expect(filter('All')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#view .item')).toHaveCount(6);
  await expect(page.locator('#view .item.feed')).toHaveCount(6);
  await expect(page.locator('.group h2').first()).toHaveText('Today 1h sleep, 2 feeds'); // the day's totals stay
  await filter('Diapers').tap(); await expect(page.locator('#view .item.diaper')).toHaveCount(6);
  await filter('Pumping').tap();
  await expect(page.locator('#view .item')).toHaveCount(0);
  await expect(page.locator('.group')).toContainText('Pumping: nothing logged yet today.');

  await filter('More').tap(); await app.title('Show in History');
  await expect(app.sheet.locator('.menu button')).toHaveText(['Vitamin D', 'Medicine', 'Growth', 'Tummy time', 'Baths', 'Notes']);
  await app.button('Medicine').tap();
  await expect(app.sheet).toBeHidden();
  await expect(filter('Medicine')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.group h2')).toHaveText([/^Today/, /^Tue, 22 Dec/]); // only days with medicine
  await app.go('Home'); await app.go('History');
  await expect(filter('Medicine')).toHaveAttribute('aria-pressed', 'true'); // stays as it was left
  await filter('All').tap(); await expect(filter('More')).toHaveAttribute('aria-pressed', 'false');
});

test('an empty log', async ({ app, page }) => {
  await app.open(); await app.go('History');
  await expect(page.locator('.group')).toHaveText(['Today 0 min sleep, 0 feedsNothing logged yet today.']);
});

test('the scroll place is kept, and other tabs start at the top', async ({ app, page }) => {
  await app.open(log); await app.go('History');
  const y = () => page.evaluate(() => Math.round(scrollY));
  await page.evaluate(() => scrollTo(0, 320)); await expect.poll(y).toBe(320);
  await app.go('Health'); await expect.poll(y).toBe(0);
  await page.evaluate(() => scrollTo(0, 100)); await expect.poll(y).toBe(100);
  await app.go('Home'); await expect.poll(y).toBe(0);
  await app.go('History'); await expect.poll(y).toBe(320);
});

test('an entry opens from here, and a change shows at once', async ({ app, page }) => {
  await app.open(log); await app.go('History');
  await page.locator('.group').nth(1).locator('.item', { hasText: 'Bottle' }).tap();
  await app.title('Edit feed');
  await app.field('Amount in ml').last().fill('85'); await app.button('Save').tap();
  await expect(app.item('Bottle, 85 ml')).toHaveCount(1);
  await app.put({ entries: [diaper(at('16:00'), 'both')] });
  await expect(page.locator('.group').first().locator('.item').first()).toContainText('Wet and dirty diaper');
});
