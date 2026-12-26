// Tabs, swipes, dragged pills and pull to refresh, with a real finger in Chrome.
import type { Page } from '@playwright/test';
import { at, diaper, drag, expect, finger, middle, sleep, test } from './app.ts';

const TOUCH = { tag: '@touch' };
const NOW = at('16:10');
const heading = (page: Page) => page.locator('#view h1');
const left = (page: Page) => page.locator('#view').evaluate(n => Math.round(n.getBoundingClientRect().left));
const y = (page: Page) => page.evaluate(() => Math.round(scrollY));
const settled = (page: Page) => page.clock.runFor(60); // taps in the first moment after a swipe are ignored
const long = { entries: [25, 24, 23].flatMap(d => Array.from({ length: 15 }, (_, i) => diaper(at('08:00', d) + i * 60_000))) };

test('a tap on a tab opens it; a tap on the open tab does nothing', async ({ app, page }) => {
  await app.open({ ...long, paused: true });
  for (const name of ['History', 'Charts', 'Health', 'Home']) {
    await app.tab(name).tap(); await page.clock.runFor(50);
    await expect(heading(page)).toHaveText(name === 'Home' ? 'Noor' : name);
    await expect(page.locator('[role=tab][aria-selected=true]')).toHaveText(name);
    await page.evaluate(() => scrollTo(0, 150)); await expect.poll(() => y(page)).toBe(150);
    await app.tab(name).tap(); await page.clock.runFor(50);
    expect(await y(page)).toBe(150);
  }
});

test('of two quick taps on tabs, the last one counts', async ({ app, page }) => {
  await app.open({ paused: true });
  await app.tab('History').tap(); await app.tab('Health').tap();
  await expect(app.tab('Health')).toHaveAttribute('aria-selected', 'true'); // at once
  await page.clock.runFor(50); await expect(heading(page)).toHaveText('Health');
});

test('the page follows the finger with the next one beside it, both ways', TOUCH, async ({ app, page }) => {
  await app.open(long); const hand = await finger(page);
  await hand.down(300, 300); await hand.by(-200);
  await expect.poll(() => left(page)).toBe(-200);
  await expect(page.locator('.peek h1')).toHaveText('History');
  expect(await page.locator('.peek').evaluate(n => Math.round(n.getBoundingClientRect().left))).toBe(190);
  await hand.up();
  await expect(heading(page)).toHaveText('History'); await expect(app.tab('History')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('.peek')).toHaveCount(0); await expect.poll(() => left(page)).toBe(0);

  await page.evaluate(() => scrollTo(0, 250)); await expect.poll(() => y(page)).toBe(250);
  await hand.down(300, 300); await hand.by(-200); await hand.up();
  await expect(heading(page)).toHaveText('Charts'); await expect.poll(() => y(page)).toBe(0);
  await hand.down(100, 500); await hand.by(200);
  await expect(page.locator('.peek h1')).toHaveText('History');
  expect(await page.locator('.peek').evaluate(n => n.scrollTop)).toBe(250); // where it was left
  await hand.up();
  await expect(heading(page)).toHaveText('History'); await expect.poll(() => y(page)).toBe(250);
});

test('at both ends the page resists', TOUCH, async ({ app, page }) => {
  await app.open(); const hand = await finger(page);
  for (const [name, dx] of [['Home', 200], ['Health', -200]] as const) {
    if (name === 'Health') await app.go(name);
    await hand.down(195, 300); await hand.by(dx);
    await expect.poll(() => left(page)).toBe(dx / 4); await expect(page.locator('.peek')).toHaveCount(0);
    await hand.up(); await settled(page);
    await expect.poll(() => left(page)).toBe(0); await expect(app.tab(name)).toHaveAttribute('aria-selected', 'true');
  }
});

for (const [what, dx, ms, then] of [['short and slow goes back', -100, 1000, 'Noor'], ['a third of the way goes on', -130, 1000, 'History'], ['short but fast goes on', -60, 100, 'History'], ['tiny goes back', -28, 0, 'Noor']] as const) test(`a swipe: ${what}`, TOUCH, async ({ app, page }) => {
  await app.open({ paused: true }); const hand = await finger(page);
  await hand.down(300, 300); await hand.by(dx); await expect.poll(() => left(page)).toBe(dx);
  await page.clock.runFor(ms); await hand.up();
  await expect(page.locator('.peek')).toHaveCount(0);
  await expect.poll(() => left(page)).toBe(0);
  await expect(heading(page)).toHaveText(then);
});

test('no swipe: up and down, from the very edge, on a switch, or after a cancelled touch', TOUCH, async ({ app, page }) => {
  await app.open(long); const hand = await finger(page);
  await hand.down(300, 600); await hand.by(-90, -200); await hand.up(); // scrolls instead
  await expect.poll(() => y(page)).toBeGreaterThan(50); await expect(heading(page)).toHaveText('Noor');
  await page.evaluate(() => scrollTo(0, 0)); await expect.poll(() => y(page)).toBe(0);
  await app.go('History');
  await hand.down(8, 300); await hand.by(250); await expect.poll(() => left(page)).toBe(0); await hand.up();
  await hand.down(300, 300); await hand.by(-250); await hand.cancel();
  await expect(page.locator('.peek')).toHaveCount(0); await expect(heading(page)).toHaveText('History');
  await settled(page); await app.go('Charts');
  const day = await middle(page.locator('.seg').getByRole('button', { name: 'Month' }));
  await hand.down(day.x, day.y); await hand.by(-200); await expect.poll(() => left(page)).toBe(0); await hand.up();
  await expect(heading(page)).toHaveText('Charts');
});

test('an entry from the other phone during a swipe shows after it', TOUCH, async ({ app, page }) => {
  await app.open(); const hand = await finger(page);
  await hand.down(300, 300); await hand.by(-28);
  await app.put({ entries: [diaper(NOW)] });
  await expect(page.locator('.peek')).toHaveCount(1); await expect.poll(() => left(page)).toBe(-28);
  await hand.up();
  await expect(app.act('diaper')).toContainText('just now');
});

test('a click right after a swipe is ignored, the next one is not', TOUCH, async ({ app, page }) => {
  await app.open({ paused: true }); const hand = await finger(page);
  const click = () => app.act('pump').evaluate(n => (n as HTMLElement).click());
  await hand.down(300, 300); await hand.by(-28); await hand.up();
  await click(); await expect(app.sheet).toBeHidden();
  await click(); await expect(app.sheet).toBeVisible(); await app.button('Close').tap();
  await hand.down(300, 300); await hand.by(-28); await hand.up();
  await page.clock.runFor(60); // no click came
  await click(); await expect(app.sheet).toBeVisible();
});

test('a swipe whose finger never lifts is forgotten at the next touch', async ({ app, page }) => {
  await app.open();
  await page.locator('.sum').evaluate(n => {
    for (const [type, x] of [['pointerdown', 300], ['pointermove', 250], ['pointermove', 150]] as const) n.dispatchEvent(new PointerEvent(type, { bubbles: true, isPrimary: true, pointerId: 77, pointerType: 'touch', clientX: x, clientY: 300 }));
  });
  await expect(page.locator('.peek')).toHaveCount(1); await expect.poll(() => left(page)).toBe(-150);
  await app.act('diaper').dispatchEvent('pointerdown', { isPrimary: true, pointerId: 78, pointerType: 'touch', clientX: 100, clientY: 500 });
  await expect(page.locator('.peek')).toHaveCount(0); await expect.poll(() => left(page)).toBe(0);
  await app.act('diaper').dispatchEvent('pointerup', { isPrimary: true, pointerId: 78, pointerType: 'touch', clientX: 100, clientY: 500 });
  await app.act('diaper').tap(); await app.title('Diaper');
});

test('the pill of the tab bar can be dragged', TOUCH, async ({ app, page }) => {
  await app.open(); const hand = await finger(page), dx = (value: string) => expect(app.tab('Home')).toHaveCSS('--dx', value);
  const from = await middle(app.tab('Home')), to = await middle(app.tab('Charts'));
  await hand.down(from.x, from.y); await hand.by(30);
  await expect(page.locator('#tabs .held')).toHaveCount(1); await dx('30px');
  await hand.by(-120); await dx('0px'); // no further than the first tab
  await hand.by(130); await hand.up(); // 40 px: Home is still the nearest
  await expect(page.locator('#tabs .held')).toHaveCount(0); await dx('');
  await expect(heading(page)).toHaveText('Noor');
  await hand.down(from.x, from.y); await hand.by(to.x - from.x); await expect(heading(page)).toHaveText('Noor'); await hand.up();
  await expect(heading(page)).toHaveText('Charts'); await expect(app.tab('Charts')).toHaveAttribute('aria-selected', 'true');
  await dx('');
});

test('the pills of the other switches can be dragged', TOUCH, async ({ app, page }) => {
  await app.open(long); await app.go('Charts');
  const pick = (name: string) => page.locator('.seg').getByRole('button', { name, exact: true });
  await drag(page, pick('Week'), pick('Day')); await expect(pick('Day')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.period span')).toHaveText('Today');
  await app.go('Home');
  await page.getByRole('button', { name: 'Settings' }).tap();
  await drag(page, app.button('System'), app.button('Dark'));
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await app.button('Close').tap(); await app.act('feed').tap();
  await drag(page, app.button('Timer'), app.button('Bottle'));
  await expect(app.button('Bottle')).toHaveAttribute('aria-pressed', 'true');
});

test('the icons of the sleep switch change colour once the pill is past the middle', TOUCH, async ({ app, page }) => {
  await app.open(); const hand = await finger(page), pair = page.locator('.pair');
  const from = await middle(app.wakeButton);
  await hand.down(from.x, from.y); await hand.by(-60); await expect(pair).not.toHaveClass(/over/);
  await hand.by(-60); await expect(pair).toHaveClass(/over/);
  await hand.by(100); await expect(pair).not.toHaveClass(/over/); await hand.up();
  expect(await app.entries('sleep')).toEqual([]);
});

test('pull down to refresh', TOUCH, async ({ app, page }) => {
  await app.open({ entries: [...long.entries] }); const hand = await finger(page), pull = page.locator('#pull');
  await page.evaluate(() => localStorage.setItem('cheer', '{"refresh":2}'));
  await hand.down(200, 250); await hand.by(0, 120); // not far enough
  await expect(pull).toBeVisible(); await expect(pull).toHaveClass(/held/); await expect(pull).toHaveCSS('--by', '60px');
  await hand.up(); await expect(pull).toBeHidden(); await expect(app.toast).toBeHidden();
  await page.evaluate(() => scrollTo(0, 200)); await expect.poll(() => y(page)).toBe(200);
  await hand.down(200, 250); await hand.by(0, 100); await expect(pull).toBeHidden(); await hand.up(); // only from the top
  await page.evaluate(() => scrollTo(0, 0)); await expect.poll(() => y(page)).toBe(0);
  await hand.down(200, 250); await hand.by(0, 150); await expect(pull).toHaveClass(/busy/); await hand.up(); // starts by itself when the circle is full
  await expect(app.toast).toContainText('Up to date');
  await expect(pull).toBeHidden();
  await expect(page.locator('#cheer')).toBeVisible(); // the 3rd refresh
});

test('a pull ends with a second finger, and when what is under the finger changes or goes', TOUCH, async ({ app, page }) => {
  await page.setViewportSize({ width: 390, height: 1400 }); // the list has to be in reach without scrolling
  await app.open({ entries: [diaper(NOW - 60_000, 'wet', { id: 'd' })] }); const hand = await finger(page), pull = page.locator('#pull');
  const petals = await middle(page.locator('.petals'));
  await hand.down(petals.x, petals.y); await hand.by(0, 80); await expect(pull).toHaveClass(/held/);
  await hand.second(100, 600); await expect(pull).toBeHidden(); await hand.up();
  await hand.down(petals.x, petals.y); await hand.by(0, 80); await expect(pull).toHaveClass(/held/);
  await app.put({ entries: [diaper(NOW - 60_000, 'wet', { id: 'd' }), sleep(NOW - 30_000, null)] }); await expect(page.locator('.sky')).toHaveClass(/asleep/);
  await hand.up(); await expect(pull).toBeHidden();
  const row = await middle(app.item('Wet diaper'));
  await hand.down(row.x, row.y); await hand.by(0, 80); await expect(pull).toHaveClass(/held/);
  await (await app.log()).evaluate(log => log.remove('entries', 'd')); await expect(app.item('Wet diaper')).toHaveCount(0);
  await hand.up(); await expect(pull).toBeHidden();
});

test('a swipe held on the petals goes on when the other phone starts a sleep', TOUCH, async ({ app, page }) => {
  await app.open({ entries: [] }); const hand = await finger(page), petals = await middle(page.locator('.petals'));
  expect(await page.evaluate(({ x, y }) => !!document.elementFromPoint(x, y + 90)?.closest('.petals'), petals)).toBe(false);
  await hand.down(petals.x + 60, petals.y); await hand.by(-60);
  await app.put({ entries: [sleep(NOW - 30_000, null)] }); await expect(page.locator('#view .sky')).toHaveClass(/asleep/);
  await hand.by(-120); await hand.up(); await expect(heading(page)).toHaveText('History'); await expect.poll(() => left(page)).toBe(0);
});

test('a tab tapped while the page still slides wins', TOUCH, async ({ app, page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' }); await app.open(); const hand = await finger(page);
  await page.evaluate(() => addEventListener('pointerup', () => setTimeout(() => (document.querySelectorAll('[role=tab]')[2] as HTMLElement).click(), 90), { once: true }));
  await hand.down(300, 300); await hand.by(-200); await hand.up();
  await expect(heading(page)).toHaveText('Charts'); await page.waitForTimeout(400); await expect(heading(page)).toHaveText('Charts'); await expect(page.locator('.peek')).toHaveCount(0);
});

test('a sideways pull is a swipe, not a refresh', TOUCH, async ({ app, page }) => {
  await app.open(); const hand = await finger(page);
  await hand.down(300, 250); await hand.by(-150, 90); await expect(page.locator('#pull')).toBeHidden(); await hand.by(0, 100);
  await expect(page.locator('#pull')).toBeHidden(); await hand.up();
  await expect(heading(page)).toHaveText('History');
});

test('behind a sheet the page stays still, a long sheet scrolls, and text can be touched', TOUCH, async ({ app, page }) => {
  await page.setViewportSize({ width: 390, height: 500 });
  await app.open({ ...long, settings: { vitd: '' } }); const hand = await finger(page);
  await page.evaluate(() => { (window as any).moves = []; addEventListener('touchmove', e => (window as any).moves.push(e.defaultPrevented), { passive: true }); });
  const stopped = async (x: number, y: number, dy = -60) => {
    await page.evaluate(() => { (window as any).moves.length = 0; });
    await hand.down(x, y); await hand.by(0, dy); await hand.up();
    return page.evaluate(() => (window as any).moves[0]);
  };
  expect(await stopped(200, 400)).toBe(false); // no sheet: the page scrolls
  await expect.poll(() => y(page)).toBeGreaterThan(0);
  await page.evaluate(() => scrollTo(0, 0));

  await app.act('diaper').tap(); await app.title('Diaper');
  expect(await stopped(200, 100)).toBe(true); // beside it
  const inside = await middle(app.sheet);
  expect(await stopped(inside.x, inside.y)).toBe(true); // a short sheet has nothing to scroll
  await app.button('Close').tap();

  await app.act('pump').tap(); await app.title('Pumping');
  const before = await y(page);
  expect(await stopped(200, 300)).toBe(false);
  await expect.poll(() => app.sheet.locator('> div').evaluate(n => n.scrollTop)).toBeGreaterThan(0);
  expect(await stopped(200, 4)).toBe(true); // the strip above it
  expect(await y(page)).toBe(before);
  await app.button('Close').tap();

  await app.act('vitd').tap(); const field = app.sheet.locator('input'), text = await middle(field);
  expect(await stopped(text.x, text.y)).toBe(true);
  await field.focus(); expect(await stopped(text.x, text.y)).toBe(false); // moves the cursor
  await app.button('Close').tap();

  await page.evaluate(() => localStorage.setItem('cheer', '{"open":2}'));
  await app.comeBack(); await expect(page.locator('#cheer')).toBeVisible(); // the kind words
  expect(await stopped(200, 20)).toBe(true);
});
