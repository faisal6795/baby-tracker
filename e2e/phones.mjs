// Two phones and a real database (Firebase's emulators, on this computer): login, live sync, undo, offline, refused saves.
//   npm run phones                  all flows with the files as they are now
//   npm run phones -- offline       only the flows whose name fits
//   npm run upgrade -- 1a2b3c4      a phone with that version (a commit, or a folder with a finished build for the emulators) gets the new one, then goes back
// Needs Java 21 or newer (in the PATH or JAVA_HOME) and Chrome. The first run downloads the emulators.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { build, DATABASE } from './builds.mjs';
import { serve } from './serve.mjs';

const [mode, choice] = process.argv.slice(2), here = import.meta.dirname;
if (!process.env.FIRESTORE_EMULATOR_HOST) { // starts itself again with the emulators running, and stops them at the end
  const PATH = process.env.JAVA_HOME ? `${join(process.env.JAVA_HOME, 'bin')}:${process.env.PATH}` : process.env.PATH;
  if (spawnSync('java', ['-version'], { env: { ...process.env, PATH } }).status !== 0) throw Error('Java 21 or newer was not found. Install it, or set JAVA_HOME.');
  const again = [process.execPath, import.meta.filename, ...process.argv.slice(2)].map(a => `'${a}'`).join(' ');
  // shortcut: version 15, because 16 needs Java 25; take the newest once that is installed.
  process.exit(spawnSync('npx', ['--yes', 'firebase-tools@15.40.0', 'emulators:exec', '--only', 'auth,firestore', '--project', DATABASE.project, '--config', join(here, 'emulators.json'), again], { stdio: 'inherit', env: { ...process.env, PATH } }).status ?? 1);
}

const { project: P, auth: AU, firestore: FS } = DATABASE, PASS = 'made-up-pass';
const own = { authorization: 'Bearer owner', 'content-type': 'application/json' }, must = async r => { if (!r.ok) throw Error(`${r.status} ${await r.text()}`); return r.json(); };
const rules = who => fetch(`${FS}/emulator/v1/projects/${P}:securityRules`, { method: 'PUT', headers: own, body: JSON.stringify({ rules: { files: [{ name: 'r', content: `rules_version='2'; service cloud.firestore { match /databases/{d}/documents { match /{x=**} { ${who} } } }` }] } }) }).then(must);
const PARENTS = "allow read, write: if request.auth != null && request.auth.uid in ['mama', 'papa'];";
async function clean() {
  await rules(PARENTS); await fetch(`${FS}/emulator/v1/projects/${P}/databases/(default)/documents`, { method: 'DELETE', headers: own }).then(must); await fetch(`${AU}/emulator/v1/projects/${P}/accounts`, { method: 'DELETE', headers: own }).then(must);
  for (const u of ['mama', 'papa', 'other']) await fetch(`${AU}/identitytoolkit.googleapis.com/v1/projects/${P}/accounts`, { method: 'POST', headers: own, body: JSON.stringify({ localId: u, email: `${u}@example.com`, password: PASS }) }).then(must);
}
const un = v => ('mapValue' in v ? Object.fromEntries(Object.entries(v.mapValue.fields ?? {}).map(([k, x]) => [k, un(x)])) : 'integerValue' in v ? +v.integerValue : Object.values(v)[0]);
// What the database holds, as { id: fields }.
const stored = async () => Object.fromEntries((((await fetch(`${FS}/v1/projects/${P}/databases/(default)/documents/log?pageSize=300`, { headers: own }).then(must)).documents) ?? []).map(d => [d.name.split('/').pop(), un({ mapValue: { fields: d.fields } })]));
const until = async (what, test, ms = 8000) => { const t = Date.now(); let last; while (Date.now() - t < ms) { try { last = await test(); if (last) return last; } catch (e) { last = e.message; } await new Promise(r => setTimeout(r, 100)); } throw Error(`never happened: ${what} (last: ${JSON.stringify(last)?.slice(0, 300)})`); };
const list = async type => Object.entries(await stored()).filter(([, x]) => x.type === type && !x.deleted).map(([id, x]) => ({ id, ...x }));

const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'en-IN', timezoneId: 'Asia/Kolkata' };
class Phone {
  static async open(url, dir) { const p = new Phone(); p.dir = dir; p.url = url; await p.start(); return p; }
  async start(opts = {}) {
    this.c = this.dir ? await chromium.launchPersistentContext(this.dir, { channel: 'chrome', ...PHONE, ...opts }) : await (this.b = await chromium.launch({ channel: 'chrome' })).newContext(PHONE);
    await this.c.addInitScript(() => localStorage.setItem('cheer', JSON.stringify({ opens: 1, refreshes: 1 })));
    this.p = this.c.pages()[0] ?? await this.c.newPage(); this.p.setDefaultTimeout(6000); this.errors = []; this.p.on('pageerror', e => this.errors.push(e.message)); this.p.on('console', m => m.type() === 'error' && this.errors.push(m.text()));
    await this.p.goto(this.url);
  }
  async quit() { await this.c.close(); await this.b?.close(); }
  async login(who, name) {
    const { p } = this; await p.locator('[name=email]').fill(`${who}@example.com`); await p.locator('[name=password]').fill(PASS); await p.locator('.gate .btn').click();
    if (name) { await p.locator('[name=me]').waitFor(); if (await p.locator('[name=dob]').count()) { await p.locator('[name=name]').fill('Noor'); await p.locator('[name=dob]').fill('2026-12-02'); } await p.locator('[name=me]').fill(name); await p.locator('.gate .btn').click(); await this.home(); }
  }
  home() { return this.p.locator('.pair').waitFor(); }
  rows(text) { return this.p.locator('.item', { hasText: text }); }
  edit(text) { return this.rows(text).first().dispatchEvent('click'); } // a message may be lying over the row
  async diaper(kind) { await this.p.locator('.act.diaper').click(); await this.p.locator('#sheet button', { hasText: kind }).first().click(); }
  row(n) { return this.p.locator('.item').nth(n); }
  text(sel) { return this.p.locator(sel).innerText(); }
}
const FLOWS = {
  async 'login, setup and both ways'(url) {
    const a = await Phone.open(url); await a.p.locator('[name=email]').fill('mama@example.com'); await a.p.locator('[name=password]').fill('wrong-one'); await a.p.locator('.gate .btn').click();
    await until('wrong password text', async () => (await a.text('.gate .error')).includes('don’t match')); assert.equal(await a.p.locator('[name=email]').inputValue(), 'mama@example.com');
    await a.login('mama', 'Mama'); const b = await Phone.open(url); await b.login('papa', 'Papa'); // the second phone gets the baby, and is only asked for a name
    assert.equal(await b.text('.baby h1'), 'Noor'); await a.diaper('Wet'); await b.rows('Wet diaper').waitFor(); await b.diaper('Dirty'); await a.rows('Dirty diaper').waitFor(); assert.match(await a.rows('Dirty').innerText(), /Papa/);
    // both change the same entry, different fields
    await a.edit('Wet diaper'); await b.edit('Wet diaper'); await a.p.locator('#sheet [name=note]').fill('from Mama'); await b.p.locator('#sheet label', { hasText: 'Dirty' }).first().click().catch(() => b.p.locator('#sheet [name=kind]').selectOption('dirty'));
    await a.p.locator('#sheet form .btn', { hasText: 'Save' }).click(); await b.p.waitForTimeout(300); await b.p.locator('#sheet form .btn', { hasText: 'Save' }).click();
    const both = await until('both changes stored', async () => (await list('diaper')).find(e => e.note === 'from Mama' && e.kind === 'dirty')); assert.equal(both.by, 'Mama');
    await a.quit(); await b.quit();
  },
  async 'sleep and feed are shared live'(url) {
    const a = await Phone.open(url); await a.login('mama', 'Mama'); const b = await Phone.open(url); await b.login('papa', 'Papa');
    await a.p.locator('.pair button').first().click(); await until('asleep on the other phone', () => b.p.locator('.pair button').first().getAttribute('aria-pressed').then(x => x === 'true')); await b.p.locator('.pair button').nth(1).click();
    await until('awake here', () => a.p.locator('.pair button').nth(1).getAttribute('aria-pressed').then(x => x === 'true')); assert.equal((await list('sleep')).length, 1);
    await a.p.locator('.act.feed').click(); await b.p.locator('.act.feed').click(); await a.p.locator('.sides button').first().click(); await until('running on the other phone', () => b.p.locator('.sides [aria-pressed=true]').count());
    await b.p.locator('.sides button').nth(1).click(); await until('right side here', () => a.p.locator('.sides button').nth(1).getAttribute('aria-pressed').then(x => x === 'true'));
    await b.p.locator('#sheet button', { hasText: 'Finish feed' }).click(); await until('finished here', async () => !(await a.p.locator('.sides [aria-pressed=true]').count())); assert.equal((await list('feed')).length, 1); assert.ok((await list('feed'))[0].end); await a.quit(); await b.quit();
  },
  async 'delete, undo and settings'(url) {
    const a = await Phone.open(url); await a.login('mama', 'Mama'); const b = await Phone.open(url); await b.login('papa', 'Papa'); await a.diaper('Wet'); await b.rows('Wet diaper').waitFor(); await b.edit('Wet diaper');
    await b.p.locator('#sheet button', { hasText: 'Delete' }).click(); await until('gone here', async () => !(await a.rows('Wet diaper').count())); await b.p.locator('#toast button', { hasText: 'Undo' }).click(); await a.rows('Wet diaper').waitFor();
    await a.p.locator('.act.vitd').click(); await a.p.locator('#sheet [name=dose]').fill('400 IU'); await a.p.locator('#sheet form .btn').click(); await b.rows('Vitamin D').waitFor(); assert.equal((await stored()).settings.vitd, '400 IU'); assert.deepEqual((await stored()).settings.people, { mama: 'Mama', papa: 'Papa' }); await a.quit(); await b.quit();
  },
  async 'offline, opened again offline, then sent'(url) {
    const a = await Phone.open(url); await a.login('mama', 'Mama'); const b = await Phone.open(url); await b.login('papa', 'Papa');
    await until('kept on the phone', () => a.p.evaluate(async () => !!(await navigator.serviceWorker.getRegistration())?.active && (await caches.keys()).length > 0));
    await a.c.setOffline(true); await a.diaper('Wet'); await a.p.locator('.pair button').first().click(); await until('says it is not sent', async () => /No connection/.test(await a.text('#view'))); await a.p.waitForTimeout(300); await a.p.reload(); await a.home(); await a.rows('Wet diaper').waitFor(); await a.rows('Asleep now').waitFor(); assert.equal((await list('diaper')).length, 0);
    await b.diaper('Dirty'); await a.c.setOffline(false); await b.rows('Wet diaper').waitFor({ timeout: 20000 }); await a.rows('Dirty diaper').waitFor({ timeout: 20000 }); await until('the line is gone', async () => !/No connection/.test(await a.text('#view'))); await a.quit(); await b.quit();
  },
  async 'a later visit: the offline line, and changing a new entry'(url) {
    const a = await Phone.open(url); await a.login('mama', 'Mama'); await a.diaper('Wet'); await until('stored', async () => (await list('diaper')).length === 1);
    await until('kept on the phone', () => a.p.evaluate(async () => !!(await navigator.serviceWorker.getRegistration())?.active && (await caches.keys()).length > 0 && Object.keys(localStorage).some(k => k.startsWith('mark:'))));
    await a.p.reload(); await a.home(); await a.rows('Wet diaper').waitFor(); await a.p.waitForTimeout(1500);
    // changed while online: no word about a save that failed
    await a.p.evaluate(() => { window.said = []; new MutationObserver(() => window.said.push(document.querySelector('#toast')?.innerText)).observe(document.body, { subtree: true, childList: true, characterData: true }); });
    await a.edit('Wet diaper'); await a.p.locator('#sheet [name=note]').fill('changed'); await a.p.locator('#sheet form .btn', { hasText: 'Save' }).click();
    await until('change stored', async () => (await list('diaper'))[0].note === 'changed'); await a.p.waitForTimeout(500);
    assert.deepEqual((await a.p.evaluate(() => window.said)).filter(t => /not|could|couldn/i.test(t ?? '')), []);
    const line = async () => /No connection/.test(await a.text('#view'));
    await a.c.setOffline(true); await a.p.waitForTimeout(500); assert.equal(await line(), false); // nothing is waiting yet
    await a.diaper('Dirty'); await until('says it is not sent', line, 15000); await a.p.waitForTimeout(300);
    await a.p.reload(); await a.home(); await a.rows('Dirty diaper').waitFor(); await until('still says so when opened again', line, 15000);
    await a.c.setOffline(false); await until('sent', async () => (await list('diaper')).length === 2, 20000); await until('the line is gone', async () => !await line()); await a.quit();
  },
  async 'a refused save comes back'(url) {
    const a = await Phone.open(url); await a.login('mama', 'Mama'); await a.diaper('Wet'); await until('stored', async () => (await list('diaper')).length); await rules("allow read: if request.auth != null; allow write: if false;");
    await a.diaper('Dirty'); await until('taken back', async () => !(await a.rows('Dirty diaper').count())); assert.equal(await a.rows('Wet diaper').count(), 1); assert.match(await a.text('#toast'), /not|could/i); await a.quit();
  },
  async 'an account without access, and logging out'(url) {
    const c = await Phone.open(url); await c.login('other'); await until('denied', async () => (await c.text('.gate h1')).includes('Can’t open the log')); await c.quit();
    const a = await Phone.open(url); await a.login('mama', 'Mama'); await a.diaper('Wet'); await a.p.locator('.me').click(); await a.p.locator('#sheet button', { hasText: 'Log out' }).click(); await a.p.locator('[name=email]').waitFor({ timeout: 12000 });
    const left = await a.p.evaluate(async () => ({ mark: Object.keys(localStorage).filter(k => k.startsWith('mark:')), dbs: (await indexedDB.databases()).map(d => d.name) })); assert.deepEqual(left.mark, []); await a.login('mama'); await a.home(); await a.rows('Wet diaper').waitFor(); await a.quit();
  },
};
const versionOf = dir => readFileSync(join(dir, 'sw.js'), 'utf8').match(/VERSION = '(.+?)'/)[1];
async function upgrade(older) {
  const now = build(null, { testDatabase: true }), dir = mkdtempSync(join(tmpdir(), 'phone-')), web = await serve(0, older), url = `http://127.0.0.1:${web.port}/`, phones = [];
  assert.notEqual(versionOf(older), versionOf(now), 'Both versions are the same: nothing to test.');
  const saved = p => until('the app is kept on the phone', () => p.evaluate(async () => !!(await navigator.serviceWorker.getRegistration())?.active && (await caches.keys()).length > 0));
  try {
    await clean();
    const first = await Phone.open(url, dir); phones.push(first);
    await first.login('mama', 'Mama'); await first.diaper('Wet');
    await first.p.evaluate(() => { localStorage.theme = 'dark'; localStorage.chart = 'line'; });
    await saved(first.p); await first.p.reload(); await first.home();
    await until('stored', async () => (await list('diaper')).length === 1);
    await first.c.setOffline(true); await first.diaper('Dirty'); await first.rows('Dirty diaper').waitFor(); await first.p.waitForTimeout(400); await first.quit();
    assert.equal((await list('diaper')).length, 1);
    for (const [name, folder, sent] of [['the new version', now, 2], ['the older version again', older, 3]]) {
      web.dir = folder; // published
      const phone = await Phone.open(url, dir); phones.push(phone); await phone.home();
      await until(`${name} is on the phone`, async () => {
        const ready = (await phone.p.evaluate(() => caches.keys())).includes(versionOf(folder));
        await phone.p.waitForTimeout(ready ? 0 : 2500); await phone.p.reload(); await phone.home(); // reloading more often would keep putting off Chrome's look for a new version
        return ready;
      }, 20_000);
      for (const kind of ['Wet diaper', 'Dirty diaper']) await phone.rows(kind).first().waitFor();
      assert.deepEqual(await phone.p.evaluate(() => [document.documentElement.dataset.theme, localStorage.chart]), ['dark', 'line']);
      await until('the waiting entry arrived', async () => (await list('diaper')).length === sent);
      assert.deepEqual(phone.errors.filter(e => !/ERR_|Failed to load|WebChannel|offline/i.test(e)), []);
      if (sent === 2) { await phone.c.setOffline(true); await phone.p.reload(); await phone.home(); await phone.rows('Dirty diaper').first().waitFor(); await phone.diaper('Both'); await phone.p.waitForTimeout(500); }
      await phone.quit();
      console.log(`     ${name}: still logged in; entries, theme and chart kind kept; the waiting entry was sent`);
    }
  } finally { web.close(); await Promise.all(phones.map(p => p.quit().catch(() => {}))); rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); }
}

let failed = 0;
async function run(name, test) {
  const start = Date.now();
  try { await test(); console.log(`ok   ${name} (${Date.now() - start} ms)`); } catch (e) { failed++; console.log(`FAIL ${name} (${Date.now() - start} ms)\n     ${e.message.slice(0, 900)}`); }
}
if (mode === 'upgrade') await run('upgrade and back', () => upgrade(build(choice ?? 'HEAD', { testDatabase: true })));
else {
  const web = await serve(0, build(null, { testDatabase: true })), names = Object.keys(FLOWS).filter(name => new RegExp(mode ?? '.').test(name));
  for (const name of names) await run(name, async () => { await clean(); await FLOWS[name](`http://127.0.0.1:${web.port}/`); });
  if (!names.length) { failed++; console.log('No flow has a name like that.'); }
  web.close();
}
process.exit(failed ? 1 : 0);
