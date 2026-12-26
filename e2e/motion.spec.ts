// The other tests ask for less motion. These run with it, and check that less motion means none.
import type { Page } from '@playwright/test';
import { at, diaper, expect, finger, sleep, test } from './app.ts';

const moving = (page: Page) => page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').length);

test.describe('with motion', () => {
  test.use({ contextOptions: { reducedMotion: 'no-preference' } });

  test('the loading screen lifts, tabs and sheets open and close', async ({ app, page }) => {
    await app.open({ entries: [sleep(at('15:10'), null)] });
    await app.wakeButton.tap(); await expect(app.wakeButton).toHaveAttribute('aria-checked', 'true');
    await app.act('diaper').tap(); await app.title('Diaper');
    await app.button('Wet').tap(); await expect(app.sheet).toBeHidden();
    await expect(app.item('Wet diaper')).toHaveClass(/new/);
    await app.put({ entries: [diaper(at('16:00'), 'dirty')] });
    await expect(app.item('Dirty diaper')).toHaveClass(/new/); await expect(app.item('Wet diaper')).not.toHaveClass(/new/); // only what just arrived slides in
    for (const name of ['History', 'Charts', 'Health', 'Home']) await app.go(name);
    await expect(page.locator('#view')).toHaveCSS('transform', 'none');
  });

  test('a sheet slides down when it is closed, also by a tap outside', async ({ app, page }) => {
    await app.open();
    for (const leave of [() => app.button('Close').click(), () => page.mouse.click(195, 60), () => page.keyboard.press('Escape')]) {
      await app.act('diaper').tap(); await app.title('Diaper');
      await app.sheet.evaluate(n => Promise.all(n.getAnimations().map(a => a.finished)));
      const top = await app.sheet.evaluate(n => n.getBoundingClientRect().top);
      // Looked at on every drawing until it is gone: it must be seen on its way down.
      const places = app.sheet.evaluate(n => new Promise<number[]>(done => {
        const seen: number[] = [];
        const look = () => {
          if (getComputedStyle(n).display === 'none') return done(seen);
          seen.push(n.getBoundingClientRect().top); requestAnimationFrame(look);
        };
        look();
      }));
      await leave();
      expect((await places).filter(y => y > top + 20).length).toBeGreaterThan(2);
    }
  });

  test('a pressed choice keeps its pill behind the other words', async ({ app, page }) => {
    await app.open(); await page.getByRole('button', { name: 'Settings' }).tap(); await app.title('Settings');
    await app.sheet.evaluate(n => Promise.all(n.getAnimations().map(a => a.finished)));
    const last = app.choice('System'), { x, y } = await last.evaluate(n => { const r = n.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x - 90, y, { steps: 5 }); await page.waitForTimeout(150);
    await expect(last).toHaveCSS('transform', 'none', { timeout: 500 }); // a transform would lift its pill above them
    await page.mouse.up();
  });

  test('a swipe slides on to the next tab, or back', { tag: '@touch' }, async ({ app, page }) => {
    await app.open(); const hand = await finger(page), left = () => page.locator('#view').evaluate(n => Math.round(n.getBoundingClientRect().left));
    await hand.down(300, 300); await hand.by(-28); await hand.up();
    await expect(page.locator('.peek')).toHaveCount(0); await expect.poll(left).toBe(0); await expect(page.locator('#view h1')).toHaveText('Noor');
    await hand.down(300, 300); await hand.by(-200); await hand.up();
    await expect(page.locator('#view h1')).toHaveText('History');
    await expect(page.locator('.peek')).toHaveCount(0); await expect.poll(left).toBe(0);
  });
});

test('with less motion nothing moves', async ({ app, page }) => {
  await app.open({ entries: [sleep(at('15:10'), null)] });
  await app.wakeButton.tap(); expect(await moving(page)).toBe(0);
  await app.go('Charts'); expect(await moving(page)).toBe(0);
  await app.go('Home'); await app.act('diaper').tap(); await expect(app.sheet).toBeVisible(); expect(await moving(page)).toBe(0);
  await app.button('Close').tap(); await expect(app.sheet).toBeHidden(); expect(await moving(page)).toBe(0);
});
