// Compares two versions of the app screen by screen, in light and dark: structure, words, attributes and pixels.
//   npm run compare                        the files as they are now, against the last commit
//   npm run compare -- 1a2b3c4             against that commit, or against a folder that holds a finished build
//   npm run compare -- HEAD "^(b|c)"       only the screens whose name fits this regular expression
// Pictures of what differs: .builds/differences. For steady results the clock stands still and motion is off; e2e/motion.spec.ts tests the motion.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { build } from './builds.mjs';
import { serve } from './serve.mjs';

const [version = 'HEAD', filter = '.'] = process.argv.slice(2), pictures = join(import.meta.dirname, '../.builds/differences');
const NOW = Date.parse('2026-12-26T16:10:00+05:30'), THEMES = ['light', 'dark'];
// The same version, seen twice, differs in up to 20 pixels by a few shades. So a screen is different when more than 4 pixels are clearly
// different, or more than 40 are different at all: that finds a colour that changed a little. A shade: red, green and blue together, of 765.
const LIMITS = [{ shade: 24, pixels: 4 }, { shade: 3, pixels: 40 }];

const tab = n => p => p.locator('#tabs button', { hasText: n }).click();
const tap = (sel, text) => p => (text ? p.locator(sel, { hasText: text }) : p.locator(sel)).first().click();
const inSheet = text => tap('#sheet button', new RegExp(`^\\s*${text}`));
const js = fn => p => p.evaluate(fn);
const log = f => p => p.evaluate(`(async () => { const t = window.testLog ?? await import('/store.js'); const run = ${f}; run(t); })()`);
const gate = g => log(`t => { t.status.gate = '${g}'; document.dispatchEvent(new Event('visibilitychange')); }`);
const asleep = change => log(`t => { const s = t.data.entries.find(e => e.type === 'sleep' && e.end === null); t.put('entries', { ...s, ${change} }, s); }`);
const entry = text => tap('.item', text);
// name: [what to do, where to look (default the page), full length?]
const PAGE = ['#view', true], SHEET = ['#sheet > div', false];
const SCREENS = {
  'a2-login': [[gate('login')], '#view'], 'a2-setup': [[gate('setup')], '#view'], 'a2-name': [[gate('name')], '#view'], 'a2-offline': [[gate('offline')], '#view'], 'a2-denied': [[gate('denied')], '#view'],
  'a3-kind-words': [[p => p.locator('#cheer[open]').waitFor()], '#cheer > div', false, { cheer: true }],
  'b1-home-asleep': [[], ...PAGE], 'b2-home-awake': [[tap('.pair button', 'Wake up'), js(() => 0)], ...PAGE, { toast: false }],
  'b3-home-feeding': [[log(`t => { const s = Date.now() - 11 * 6e4; t.put('entries', { type: 'feed', mode: 'breast', start: s, end: null, left: 420, right: 0, first: 'L', side: 'R', runFrom: Date.now() - 228e3, note: '', by: 'You' }); }`)], ...PAGE],
  'b4-saved-message': [[tap('.pair button', 'Wake up')], '#toast'],
  'b6-home-no-connection': [[log(`t => { t.status.unsent = true; document.dispatchEvent(new Event('visibilitychange')); }`)], ...PAGE],
  'b7-home-long-awake': [[asleep('start: Date.now() - 20 * 36e5, end: Date.now() - 14 * 36e5')], ...PAGE], 'b8-home-asleep-11h': [[asleep('start: Date.now() - 11.5 * 36e5')], ...PAGE],
  'b9-home-vitamin-given': [[tap('.act.vitd')], ...PAGE, { toast: false }],
  'c1-history': [[tab('History')], ...PAGE], 'c2-history-feeds': [[tab('History'), tap('.filters button', 'Feeds')], ...PAGE], 'c3-history-more-filters': [[tab('History'), tap('.filters button', 'More')], ...SHEET],
  'c4-history-growth': [[tab('History'), tap('.filters button', 'More'), inSheet('Growth')], ...PAGE], 'c5-history-older': [[tab('History'), tap('.filters button', 'Diapers'), tap('button', 'Show more data')], ...PAGE], 'c6-history-notes-empty': [[tab('History'), tap('.filters button', 'More'), inSheet('Notes')], ...PAGE],
  'd1-charts-week-bars': [[tab('Charts')], ...PAGE], 'd2-charts-week-lines': [[tab('Charts'), tap('.kind button', 'Lines')], ...PAGE], 'd3-charts-day': [[tab('Charts'), tap('.seg button', 'Day')], ...PAGE], 'd3b-charts-yesterday': [[tab('Charts'), tap('.seg button', 'Day'), tap('[aria-label=Earlier]')], ...PAGE],
  'd4-charts-month': [[tab('Charts'), tap('.seg button', 'Month')], ...PAGE], 'd4b-charts-month-lines': [[tab('Charts'), tap('.seg button', 'Month'), tap('.kind button', 'Lines')], ...PAGE], 'd5-charts-all-numbers': [[tab('Charts'), tap('.seg button', 'Month'), tap('summary')], ...PAGE],
  'd6-charts-last-week': [[tab('Charts'), tap('[aria-label=Earlier]')], ...PAGE], 'd7-charts-november': [[tab('Charts'), tap('[aria-label=Earlier]'), tap('[aria-label=Earlier]'), tap('[aria-label=Earlier]')], ...PAGE], 'd8-charts-tapped-day': [[tab('Charts'), p => p.locator('.chart').first().locator('.hit').nth(2).click()], ...PAGE],
  'e1-health': [[tab('Health')], ...PAGE], 'e2-health-all-visits': [[tab('Health'), tap('button', /^Show all/)], ...PAGE],
  'e6-health-given': [[log(`t => { t.put('visits', { id: 'birth', given: Date.now() - 20 * 864e5, note: '' }); t.put('visits', { id: 'w6', given: Date.now() - 864e5, note: '' }); t.put('appointments', { id: 'old', title: 'First check', place: '', note: '', start: Date.now() - 5 * 864e5 }); }`), tab('Health')], ...PAGE],
  'e7-health-overdue': [[log(`t => t.put('visits', { id: 'w6', due: Date.now() - 3 * 864e5, note: '' })`), tab('Health')], ...PAGE],
  'e3-vaccine-visit': [[tab('Health'), tap('.visits button', '6 weeks')], ...SHEET], 'e3b-visit-with-hint': [[tab('Health'), tap('.visits button', '14 weeks')], ...SHEET], 'e4-new-appointment': [[tab('Health'), p => p.locator('.add').first().click()], ...SHEET], 'e5-edit-appointment': [[tab('Health'), tap('.appt')], ...SHEET],
  'f01-more': [[tap('.act', 'More')], ...SHEET], 'f02-feed-timer': [[tap('.act.feed')], ...SHEET], 'f03-feed-running': [[tap('.act.feed'), tap('.sides button', 'Left')], ...SHEET],
  'f04-past-feed': [[tap('.act.feed'), inSheet('Past feed')], ...SHEET], 'f05-bottle': [[tap('.act.feed'), inSheet('Bottle')], ...SHEET], 'f06-diaper': [[tap('.act.diaper')], ...SHEET],
  'f07-vitamin-d-again': [[tap('.act.vitd'), p => p.waitForTimeout(100), tap('.act.vitd')], ...SHEET], 'f08-vitamin-d-dose': [[tap('.me'), inSheet('Vitamin D dose')], ...SHEET],
  'f09-long-sleep': [[asleep('start: Date.now() - 19 * 36e5'), tap('.pair button', 'Wake up')], ...SHEET], 'f09b-forgotten-sleep': [[asleep('start: Date.now() - 2 * 36e5, end: Date.now() - 36e5'), tap('.pair button', 'Awake')], ...SHEET],
  'f09c-long-feed': [[log(`t => { const s = Date.now() - 300 * 6e4; t.put('entries', { type: 'feed', mode: 'breast', start: s, end: null, left: 0, right: 0, first: 'L', side: 'L', runFrom: s, note: '', by: 'You' }); }`), tap('.act.feed'), inSheet('Finish feed')], ...SHEET],
  ...Object.fromEntries([['f10-med', 'Medicine'], ['f11-tummy', 'Tummy time'], ['f12-bath', 'Bath'], ['f13-growth', 'Growth'], ['f14-note', 'Note']].map(([k, n]) => [k, [[tap('.act', 'More'), inSheet(n)], ...SHEET]])),
  'f15-pump': [[tap('.act.pump')], ...SHEET], 'f20-edit-feed': [[entry('Latched well')], ...SHEET], 'f21-edit-running-sleep': [[entry('Asleep now')], ...SHEET], 'f22-edit-sleep': [[entry('Slept')], ...SHEET], 'f23-edit-diaper': [[entry('diaper')], ...SHEET], 'f24-edit-pump': [[entry('Pumped')], ...SHEET],
  'f25-edit-old-feed': [[log(`t => { t.put('entries', { id: 'o1', type: 'feed', start: Date.now() - 6e4, end: Date.now() - 6e4 }); }`), entry(/Feed(?!.*min)/)], ...SHEET], 'f26-edit-old-diaper': [[log(`t => { t.put('entries', { id: 'o2', type: 'diaper', start: Date.now() - 6e4 }); }`), p => p.locator('.item').first().click()], ...SHEET], 'f27-edit-running-feed': [[log(`t => { t.put('entries', { id: 'o3', type: 'feed', mode: 'breast', start: Date.now() - 6e4, end: null, left: 60, right: 0, first: 'L', side: 'L', runFrom: null, note: '', by: 'You' }); }`), p => p.locator('.item').first().click()], ...SHEET],
  'f28-error': [[tap('.act', 'More'), inSheet('Growth'), tap('#sheet form .btn', 'Save')], ...SHEET],
  'g1-settings': [[tap('.me')], ...SHEET], 'g2-baby-details': [[tap('.me'), inSheet('Baby details')], ...SHEET], 'g3-reminders': [[tap('.me'), inSheet('Reminders')], ...SHEET],
};

// The page as lines of text. Left out: glass, animation states and what the browser fills in by itself.
const dump = sel => {
  const drop = /^data-|^(value|checked|autofocus|charset)$/, num = v => v.replace(/-?\d*\.\d+/g, n => String(+n)), out = [];
  const walk = (el, d) => {
    if (el.localName === 'canvas' || el.localName === 'script') return;
    const at = [...el.attributes].filter(a => !drop.test(a.name) && !(a.name === 'type' && a.value === 'button') && !(a.name === 'tabindex' && el.closest('svg')))
      .map(a => `${a.name}="${a.name === 'class' ? a.value.split(/\s+/).filter(c => c && !['new', 'draw', 'changed'].includes(c)).sort().join(' ') : a.name === 'style' ? num(a.value.replace(/--gone:[^;]*;?/g, '').replace(/\s*([:;])\s*/g, '$1').replace(/;$/, '')) : num(a.value.replace(/\s+/g, ' ').trim())}"`)
      .filter(a => !/^(class|style|id)=""$/.test(a)).sort();
    if ('value' in el && /^(INPUT|TEXTAREA|SELECT|OPTION)$/.test(el.tagName)) at.push(`value=${JSON.stringify(el.value)}`, ...(el.checked ? ['checked'] : []));
    if (document.activeElement === el) at.push('FOCUSED');
    out.push(`${'  '.repeat(d)}<${el.localName}${at.length ? ' ' + at.join(' ') : ''}>`);
    let text = ''; const say = () => { const t = text.replace(/\s+/g, ' ').trim(); if (t) out.push(`${'  '.repeat(d + 1)}${t}`); text = ''; };
    for (const n of el.childNodes) { if (n.nodeType === 3) text += n.data; else if (n.nodeType === 1 && n.localName !== 'canvas') { say(); walk(n, d + 1); } }
    say();
  };
  const el = document.querySelector(sel); if (!el) return ['(nothing here)']; walk(el, 0); return out;
};
// Lines only in one of the two (longest common part removed).
function diff(a, b) {
  const L = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1)), out = [];
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  for (let i = 0, j = 0; i < a.length || j < b.length;) { if (i < a.length && j < b.length && a[i] === b[j]) { i++; j++; } else if (j >= b.length || (i < a.length && L[i + 1][j] >= L[i][j + 1])) out.push(`   before ${a[i++].trim()}`); else out.push(`   now    ${b[j++].trim()}`); }
  return out;
}
const launch = () => chromium.launch({ channel: 'chrome', args: ['--disable-3d-apis', '--hide-scrollbars'] });

async function pixels(browser, before, after) {
  const paper = await browser.newPage();
  try {
    return await paper.evaluate(async ([pictures, LIMITS]) => {
      const [x, y] = await Promise.all(pictures.map(async p => {
        const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${p}`)).blob()), c = new OffscreenCanvas(image.width, image.height).getContext('2d');
        c.drawImage(image, 0, 0);
        return c.getImageData(0, 0, image.width, image.height);
      }));
      if (x.width !== y.width || x.height !== y.height) return { text: `${x.width}x${x.height} became ${y.width}x${y.height}` };
      const found = LIMITS.map(() => 0);
      let top = Infinity, bottom = 0;
      for (let i = 0; i < x.data.length; i += 4) {
        const by = [0, 1, 2].reduce((sum, k) => sum + Math.abs(x.data[i + k] - y.data[i + k]), 0), row = Math.floor(i / 4 / x.width);
        LIMITS.forEach(({ shade }, n) => { if (by > shade) found[n]++; });
        if (by > LIMITS.at(-1).shade) { top = Math.min(top, row); bottom = Math.max(bottom, row); }
      }
      return found.some((n, k) => n > LIMITS[k].pixels) ? { text: `${found.at(-1)} differ, ${found[0]} of them clearly, rows ${top} to ${bottom}` } : {};
    }, [[before, after].map(p => p.toString('base64')), LIMITS]);
  } finally { await paper.close(); }
}

// Until nothing on the page has changed for a moment. A fixed waiting time is too short on a busy computer.
const still = page => page.evaluate(() => new Promise(done => {
  let last;
  const quiet = () => { clearTimeout(last); last = setTimeout(() => { watch.disconnect(); done(); }, 120); }, watch = new MutationObserver(quiet);
  watch.observe(document, { subtree: true, childList: true, attributes: true, characterData: true });
  requestAnimationFrame(() => requestAnimationFrame(quiet)); // first let the page draw what the last tap asked for
}));
async function picture(page) {
  const take = () => page.screenshot({ animations: 'disabled', caret: 'hide' });
  let last = await take();
  for (let i = 0; i < 8; i++) { const next = await take(); if (next.equals(last)) break; last = next; }
  return last;
}

async function see(browser, port, [steps, part, full, options = {}], theme) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'en-IN', timezoneId: 'Asia/Kolkata', reducedMotion: 'reduce' });
  const page = await context.newPage(), errors = [];
  page.setDefaultTimeout(6000);
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)); });
  await page.addInitScript(theme => {
    localStorage.theme = theme; localStorage.cheer = '{}';
    let n = 0; Math.random = () => 0.1 + n++ * 1e-9; // never twice the same: React needs that
    let id = 0; crypto.randomUUID = () => `made-up-${++id}`;
  }, theme);
  await page.clock.setFixedTime(NOW);
  try {
    await page.goto(`http://localhost:${port}/?demo${options.cheer ? '&cheer' : ''}`);
    await page.locator('#view > *').first().waitFor();
    await page.waitForFunction(() => document.getElementById('load').hidden);
    await still(page);
    for (const step of steps) { await step(page); await still(page); }
    if (options.toast === false) await page.addStyleTag({ content: '#toast { display: none !important }' });
    if (full) await page.setViewportSize({ width: 390, height: await page.evaluate(() => { scrollTo(0, 0); return Math.max(844, document.documentElement.scrollHeight); }) });
    await still(page);
    return { lines: await page.evaluate(dump, part), bar: await page.evaluate(dump, '#tabs'), picture: await picture(page), errors };
  } catch (e) { return { failed: e.message.split('\n').slice(0, 3).join(' ') }; } finally { await context.close(); }
}

rmSync(pictures, { recursive: true, force: true }); mkdirSync(pictures, { recursive: true });
const before = await serve(0, build(version)), after = await serve(0, build());
const jobs = THEMES.flatMap(theme => Object.entries(SCREENS).filter(([name]) => new RegExp(filter).test(name)).map(([name, screen]) => ({ name: `${name}-${theme}`, screen, theme }))), all = jobs.length;
let different = 0;
await Promise.all(Array.from({ length: 4 }, async () => {
  let browser = await launch(), born = Date.now();
  for (let job; (job = jobs.shift());) {
    if (Date.now() - born > 17_000) { await browser.close(); browser = await launch(); born = Date.now(); } // the installed Chrome closes itself 30 s after its start
    const [old, now] = await Promise.all([before, after].map(site => see(browser, site.port, job.screen, job.theme))), say = [];
    if (old.failed || now.failed) say.push(`before: ${old.failed ?? 'fine'}`, `now:    ${now.failed ?? 'fine'}`);
    else {
      const px = await pixels(browser, old.picture, now.picture);
      say.push(...diff(old.lines, now.lines).slice(0, 25), ...diff(old.bar, now.bar).slice(0, 6));
      if (px.text) say.push(`pixels: ${px.text}`);
      say.push(...now.errors.filter(e => !old.errors.includes(e)).map(e => `console: ${e}`));
      if (say.length) for (const [when, { picture }] of [['before', old], ['now', now]]) writeFileSync(join(pictures, `${job.name}-${when}.png`), picture);
    }
    if (say.length) { different++; console.log(`DIFFERENT ${job.name}\n${say.map(s => `   ${s.trim()}`).join('\n')}`); }
  }
  await browser.close();
}));
before.close(); after.close();
console.log(all ? `${all - different} of ${all} screens are the same.${different ? ` Pictures: ${pictures}` : ''}` : 'No screen has a name like that.');
process.exit(different || !all ? 1 : 0);
