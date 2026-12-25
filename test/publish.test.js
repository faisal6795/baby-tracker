// What a phone keeps for offline use, and the files made by tools/. A mistake here can leave phones on an old version.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const run = (tool, target, env = {}) => spawnSync(process.execPath, [join(root, 'tools', tool), target], { encoding: 'utf8', env: { PATH: process.env.PATH, ...env } });
const folder = t => { const dir = mkdtempSync(join(tmpdir(), 'baby-tracker-test-')); t.after(() => rmSync(dir, { recursive: true, force: true })); return dir; };

function build(dir) {
  const put = (f, text = f) => { mkdirSync(join(dir, f, '..'), { recursive: true }); writeFileSync(join(dir, f), text); };
  ['index.txt', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png', '404.html', '_not-found.html', '_not-found/x.txt', '.DS_Store', 'sw.js', '_next/static/chunks/a.js.map', '_next/static/media/f.woff2'].forEach(f => put(f));
  put('index.html', '<script src="/_next/static/chunks/c0.js"></script>');
  put('_next/static/chunks/c0.js', '["static/chunks/c9.js"]');
  put('_next/static/chunks/s.css', '@font-face{src:url(../media/f.woff2)}');
  for (let i = 1; i < 10; i++) put(`_next/static/chunks/c${i}.js`);
  return put;
}
const listed = dir => { const sw = readFileSync(join(dir, 'sw.js'), 'utf8'); return { version: sw.match(/VERSION = '(.*)'/)[1], files: JSON.parse(sw.match(/FILES = (.*);/)[1]) }; };

test('every file the app can ask for is kept, and only a change makes a new version', t => {
  const dir = folder(t), put = build(dir);
  assert.equal(run('finish.mjs', dir).status, 0);
  const first = listed(dir);
  assert.deepEqual(first.files.toSorted(), ['./', 'index.txt', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png', '_next/static/media/f.woff2', '_next/static/chunks/s.css',
    ...Array.from({ length: 10 }, (_, i) => `_next/static/chunks/c${i}.js`)].toSorted());
  run('finish.mjs', dir);
  assert.deepEqual(listed(dir), first);
  put('_next/static/chunks/c5.js', 'changed');
  run('finish.mjs', dir);
  assert.notEqual(listed(dir).version, first.version);
});

test('a build with a missing or too few files is refused', t => {
  const dir = folder(t); build(dir);
  rmSync(join(dir, '_next/static/chunks/c9.js')); // only named inside another file
  assert.match(run('finish.mjs', dir).stderr, /Not in the build: _next\/static\/chunks\/c9\.js/);
  writeFileSync(join(dir, '_next/static/chunks/c0.js'), '');
  for (let i = 1; i < 5; i++) rmSync(join(dir, `_next/static/chunks/c${i}.js`));
  assert.match(run('finish.mjs', dir).stderr, /Only 12 files/);
  assert.equal(readFileSync(join(dir, 'sw.js'), 'utf8'), 'sw.js'); // untouched
});

test('the database rules get the IDs from .env, and are not written without them', t => {
  const target = join(folder(t), 'rules');
  for (const FIREBASE_PARENT_UIDS of ['', 'abc,', "a'b"]) assert.notEqual(run('rules.mjs', target, { FIREBASE_PARENT_UIDS }).status, 0);
  assert.equal(existsSync(target), false);
  run('rules.mjs', target, { FIREBASE_PARENT_UIDS: 'abc, def' });
  assert.match(readFileSync(target, 'utf8'), /request\.auth\.uid in \['abc', 'def'\];/);
});

// The real public/sw.js with a pretend phone and website.
function phone() {
  const kept = new Map(), site = { files: {}, online: true }, at = x => new URL(x.url ?? x, 'https://app/').href;
  class Request { constructor(url, o = {}) { this.url = at(url); this.method = 'GET'; this.mode = 'cors'; Object.assign(this, o); } }
  const fetch = async r => { const path = new URL(at(r)).pathname; if (!site.online) throw Error('offline'); if (!(path in site.files)) throw Error(`404 ${path}`); return site.files[path]; };
  const look = (files, r, o) => { const u = new URL(at(r)); if (o?.ignoreSearch) u.search = ''; return files.get(u.href); };
  const caches = {
    open: async name => { if (!kept.has(name)) kept.set(name, new Map()); const files = kept.get(name); return { addAll: async rs => { for (const r of rs) files.set(at(r), await fetch(r)); }, match: async (r, o) => look(files, r, o) }; },
    keys: async () => [...kept.keys()], delete: async k => kept.delete(k),
    match: async (r, o) => { for (const files of kept.values()) { const hit = look(files, r, o); if (hit) return hit; } },
  };
  let on;
  const event = async (type, more) => { let answer; on[type]({ ...more, waitUntil: p => { answer = p; }, respondWith: p => { answer = p; } }); return answer; };
  return {
    site, kept, ask: (url, mode) => event('fetch', { request: new Request(url, { mode }) }),
    async install(version, files) {
      const before = on; on = {};
      const sw = readFileSync(join(root, 'public/sw.js'), 'utf8').replace("'dev'", `'${version}'`).replace('[]', JSON.stringify(files));
      new Function('self', 'caches', 'fetch', 'Request', 'location', sw)({ addEventListener: (type, fn) => { on[type] = fn; }, skipWaiting() {}, clients: { claim() {} } }, caches, fetch, Request, { origin: 'https://app' });
      try { await event('install'); } catch (err) { on = before; throw err; }
      await event('activate');
    },
  };
}

test('the app opens offline, also with a query, and other addresses are left alone', async () => {
  const { site, ask, install } = phone();
  site.files = { '/': 'page', '/index.txt': 'data' };
  await install('v1', ['./', 'index.txt']); site.online = false;
  assert.deepEqual([await ask('/', 'navigate'), await ask('/?demo', 'navigate'), await ask('/index.txt?_rsc=1')], ['page', 'page', 'data']);
  assert.equal(await ask('https://firestore.googleapis.com/x'), undefined);
});

test('after an update the new page opens, and a page still open from the version before can load its late parts', async () => {
  const { site, kept, ask, install } = phone();
  for (const n of [1, 2, 3]) { site.files = { '/': `page ${n}`, [`/late${n}.js`]: `late ${n}` }; await install(`v${n}`, ['./', `late${n}.js`]); }
  assert.deepEqual([await ask('/', 'navigate'), await ask('/late3.js'), await ask('/late2.js')], ['page 3', 'late 3', 'late 2']);
  assert.deepEqual([...kept.keys()], ['v2', 'v3']);
  await assert.rejects(install('v4', ['./', 'gone.js']), /404/); // one missing file: the phone stays on the version it has
  assert.equal(await ask('/', 'navigate'), 'page 3');
  await install('v5', ['./']);
  assert.deepEqual([...kept.keys()], ['v3', 'v5']);
});
