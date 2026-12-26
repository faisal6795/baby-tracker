import { test as base, expect } from '@playwright/test';
import type { Browser, Locator, Page } from '@playwright/test';

export { expect };

export const MIN = 60_000;
// A time in India. Friday 25 December 2026 is "today" in these tests; Noor, a made-up baby, was born on the 2nd.
export const at = (time: string, day: number | string = 25) => Date.parse(`${typeof day === 'number' ? `2026-12-${String(day).padStart(2, '0')}` : day}T${time}+05:30`);

type Item = { id: string; [field: string]: any };
type Lists = { entries: Item[]; appointments: Item[]; visits: Item[]; settings: Record<string, any> };
type Log = { data: Lists; put(list: string, item: Item): Item; remove(list: string, id: string): void; setting(fields: object): void };

let count = 0;
const entry = (type: string, start: number, more: object) => ({ id: `${type}-${++count}`, type, start, note: '', by: 'Mama', ...more });
export const sleep = (start: number, end: number | null, more = {}) => entry('sleep', start, { end, ...more });
// Minutes on each side. Running: { end: null }, and { runFrom } while the clock counts.
export const feed = (start: number, left: number, right = 0, more = {}) => entry('feed', start, { mode: 'breast', end: start + (left + right) * MIN, left: left * 60, right: right * 60, first: 'L', side: right ? 'R' : 'L', runFrom: null, ...more });
export const bottle = (start: number, ml: number) => entry('feed', start, { mode: 'bottle', end: start, ml });
export const diaper = (start: number, kind = 'wet', more = {}) => entry('diaper', start, { kind, ...more });
export const other = entry;

export class App {
  readonly page: Page;
  readonly sheet: Locator;
  readonly toast: Locator;
  readonly sleepButton: Locator;
  readonly wakeButton: Locator;
  constructor(page: Page) {
    this.page = page;
    this.sheet = page.locator('#sheet');
    this.toast = page.locator('#toast');
    this.sleepButton = page.locator('.pair button').nth(0); // their words change with the state
    this.wakeButton = page.locator('.pair button').nth(1);
  }

  // Opens the app with only these entries. The demo log is nearly empty in the baby's first hours, so it is cleared there, before the clock jumps to `now`.
  async open({ now = at('16:10'), paused = false, ...things }: Partial<Lists> & { now?: number; paused?: boolean } = {}) {
    await this.page.clock.install({ time: at('08:00', 2) });
    await this.page.goto('/?demo');
    await this.ready();
    await (await this.log()).evaluate(log => {
      for (const list of ['entries', 'appointments', 'visits'] as const) for (const { id } of [...log.data[list]]) log.remove(list, id);
    });
    await this.page.clock.pauseAt(now);
    await this.put({ ...things, settings: { name: 'Noor', dob: '2026-12-02', vitd: '400 IU', ...things.settings } });
    if (!paused) await this.page.clock.resume();
    await expect(this.page.locator('.baby h1')).toHaveText('Noor');
  }
  async ready() {
    await expect(this.page.locator('.pair')).toBeVisible();
    await expect(this.page.locator('#load')).toBeHidden();
  }

  log() { return this.page.evaluateHandle<Log>("window.testLog ?? import('/store.js')"); }
  // Adds or changes entries from outside the screen, as the other phone does. For a known id, only the given fields change.
  async put(things: Partial<Lists>) {
    await (await this.log()).evaluate((log, { settings, ...lists }) => {
      if (settings) log.setting(settings);
      for (const [list, items] of Object.entries(lists)) for (const item of items) log.put(list, item);
    }, things);
  }
  async data() { return (await this.log()).evaluate(log => log.data); }
  async entries(type?: string) { return (await this.data()).entries.filter(e => !type || e.type === type); }
  async entry(id: string) { return (await this.entries()).find(e => e.id === id); }

  // The phone is locked, then unlocked with the app still open.
  async comeBack() {
    await this.page.evaluate(() => {
      for (const hidden of [true, false]) {
        Object.defineProperty(document, 'hidden', { configurable: true, value: hidden });
        Object.defineProperty(document, 'visibilityState', { configurable: true, value: hidden ? 'hidden' : 'visible' });
        document.dispatchEvent(new Event('visibilitychange', { bubbles: true }));
      }
    });
  }

  act(kind: string) { return this.page.locator(`.act.${kind}`); }
  item(text: string | RegExp) { return this.page.locator('#view .item', { hasText: text }); }
  tab(name: string) { return this.page.getByRole('tab', { name }); }
  async go(name: string) {
    await this.tab(name).tap();
    await expect(this.page.locator('#view h1')).toHaveText(name === 'Home' ? 'Noor' : name);
  }
  button(name: string | RegExp) { return this.sheet.getByRole('button', { name, exact: true }); }
  choice(name: string) { return this.sheet.getByRole('radio', { name, exact: true }); }
  field(label: string) { return this.sheet.getByLabel(label); }
  async title(text: string) { await expect(this.sheet.locator('h2')).toHaveText(text); }
  async error(text: string) { await expect(this.sheet.locator('.error')).toHaveText(text); }
  // The phone's own check on a field stops the form before the app sees it.
  async refused(label: string) {
    await expect(this.sheet.locator('input:invalid')).toHaveCount(1);
    expect(await this.field(label).evaluate(f => f.matches(':invalid'))).toBe(true);
  }
}

export const test = base.extend<{ app: App }, { freshBrowser: () => Promise<Browser> }>({
  // The installed Chrome quits by itself 30 seconds after it was started. A test may take 15, so it never gets a browser older than 12.
  freshBrowser: [async ({ playwright, browserName }, use) => {
    let browser: Browser | undefined, started = 0;
    await use(async () => {
      if (!browser || Date.now() - started > 12_000) {
        await browser?.close();
        browser = await playwright[browserName].launch(); started = Date.now();
      }
      return browser;
    });
    await browser?.close();
  }, { scope: 'worker' }],
  context: async ({ freshBrowser }, use) => {
    const context = await (await freshBrowser()).newContext();
    await use(context);
    await context.close();
  },
  // Every test fails on an error in the console.
  app: [async ({ page }, use) => {
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(String(e)));
    page.on('console', m => { if (m.type() === 'error') errors.push(`${m.text()} ${m.location().url}`); });
    await use(new App(page));
    expect(errors, 'errors in the console').toEqual([]);
  }, { auto: true }],
});

// The glass drop of a switch can only be dragged when motion is on.
export const MOTION = { contextOptions: { reducedMotion: 'no-preference' as const } };

// One finger on the glass, Chrome only. The page times it with the test clock: with a paused clock, runFor() makes a movement slow.
export async function finger(page: Page) {
  const chrome = await page.context().newCDPSession(page);
  let time = Date.now() / 1000, spot = { x: 0, y: 0 };
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel') => chrome.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchStart' || type === 'touchMove' ? [spot] : [], timestamp: time });
  return {
    async down(x: number, y: number) { spot = { x, y }; await send('touchStart'); },
    async by(dx: number, dy = 0) {
      const from = spot;
      for (let i = 1; i <= 8; i++) { spot = { x: from.x + dx * i / 8, y: from.y + dy * i / 8 }; time += .01; await send('touchMove'); }
    },
    async second(x: number, y: number) { await chrome.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...spot, id: 0 }, { x, y, id: 1 }], timestamp: time }); },
    async up() { time += 1; await send('touchEnd'); }, // rests first, or the page would go on scrolling
    cancel: () => send('touchCancel'),
  };
}
export async function middle(at: Locator) { const b = (await at.boundingBox())!; return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; }
// Drags the pill of a switch from one choice to another. `before` runs just before the finger lifts.
export async function drag(page: Page, from: Locator, to: Locator, before?: () => Promise<unknown>) {
  const a = await middle(from), b = await middle(to), hand = await finger(page);
  await hand.down(a.x, a.y); await hand.by(b.x - a.x); await before?.(); await hand.up();
}
