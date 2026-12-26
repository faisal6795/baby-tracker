// store/log.ts against a pretend Firebase: what is asked of the server, what is kept, and what happens to a refused save.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

const MIN = 6e4, saved = {};
globalThis.location = { hostname: 'app', search: '' };
globalThis.localStorage = { getItem: k => saved[k] ?? null, setItem: (k, v) => { saved[k] = String(v); }, removeItem: k => { delete saved[k]; } };

const doc = (id, f) => ({ id, data: () => ({ ...f, updatedAt: f.updatedAt && { toMillis: () => f.updatedAt } }) });
const g = globalThis.google = {
  cache: new Map(), earlier: Promise.resolve(), line: null, asked: null, refuse: false, sent: [],
  firestore: {
    initializeFirestore: () => ({}), persistentLocalCache: () => 0, persistentMultipleTabManager: () => 0, CACHE_SIZE_UNLIMITED: 0,
    collection: () => 'log', doc: (log, id) => id, serverTimestamp: () => null, Timestamp: { fromMillis: t => t },
    where: (field, op, from) => ({ field, op, from }), query: (log, w) => w,
    getDocsFromCache: async () => { const docs = [...g.cache].map(([id, f]) => doc(id, f)); return { docs, empty: !docs.length }; },
    onSnapshot: (query, o, next) => { g.asked = query; g.next = next; },
    waitForPendingWrites: () => g.earlier, setDoc: async (id, f) => { await g.line; if (g.refuse) throw Error('refused'); g.sent.push([id, f]); },
  },
  auth: { getAuth: () => ({}), onAuthStateChanged: (auth, fn) => fn({ uid: 'u1' }) }, app: { initializeApp: () => ({}) },
};
registerHooks({
  resolve: (s, c, next) => (s.startsWith('firebase/') ? { url: `fake:${s.slice(9)}`, shortCircuit: true } : next(s, c)),
  load: (url, c, next) => {
    if (!url.startsWith('fake:')) return next(url, c);
    const name = url.slice(5);
    return { format: 'module', shortCircuit: true, source: Object.keys(g[name]).map(k => `export const ${k} = globalThis.google.${name}.${k};`).join('\n') };
  },
});
const now = app => app.useLog.getState();
const tick = () => new Promise(r => setTimeout(r, 5));
let opened = 0;
async function openApp() { const s = await import(`../src/store/log.ts?${++opened}`); await s.connect(); await tick(); return s; }
// The server's answer: changed records also reach the phone's copy, as Firebase does it.
const answer = (records, fromCache = false) => {
  if (!fromCache) for (const [id, f] of Object.entries(records)) g.cache.set(id, f);
  g.next({ docChanges: () => Object.entries(records).map(([id, f]) => ({ type: 'added', doc: doc(id, f) })), metadata: { fromCache, hasPendingWrites: false } });
};
const T = 1e12, settings = { list: 'settings', name: 'X', dob: '2026-12-02', people: { u1: 'A' }, updatedAt: T };
const bath = updatedAt => ({ list: 'entries', type: 'bath', start: updatedAt, updatedAt });

test('sync: everything once, then only what changed since the last answer from the server', async () => {
  let app = await openApp();
  assert.equal(g.asked, 'log');                                  // the first time: the whole log
  answer({ settings }, true);
  assert.equal(now(app).gate, 'loading');                      // a copy on the phone alone may be incomplete
  assert.equal(saved['mark:log:u1'], undefined);
  answer({ settings, a: bath(T + MIN) });
  assert.equal(now(app).gate, null);
  assert.equal(+saved['mark:log:u1'], T + MIN);

  app = await openApp();
  assert.deepEqual(g.asked, { field: 'updatedAt', op: '>', from: T + MIN - 5 * MIN }); // with some overlap
  assert.deepEqual(now(app).data.entries.map(e => e.id), ['a']);      // shown before the server answers
  answer({ b: bath(T + 9 * MIN) });
  assert.deepEqual(now(app).data.entries.map(e => e.id), ['b', 'a']);
  answer({ a: { ...bath(T + MIN), deleted: true, updatedAt: T + 10 * MIN } });
  assert.deepEqual(now(app).data.entries.map(e => e.id), ['b']);
  assert.equal(+saved['mark:log:u1'], T + 10 * MIN);
});

test('a phone that lost its copy asks for everything again', async () => {
  const copy = new Map(g.cache); g.cache.clear();
  await openApp();
  assert.equal(g.asked, 'log');
  g.cache = copy;
});

test('saving sends only the change; a refused save is taken back and reported', async t => {
  const app = await openApp(); let told = 0; app.onFailure(() => { told += 1; });
  const e = now(app).data.entries[0];
  app.put('entries', { ...e, note: 'hi' }, e); await tick();
  assert.deepEqual(g.sent, [['b', { note: 'hi', updatedAt: null }]]);
  t.mock.method(console, 'error', () => {});
  g.refuse = true; app.remove('b');
  assert.equal(now(app).data.entries.length, 0);
  await tick();
  assert.deepEqual([now(app).data.entries.map(x => x.id), told], [['b'], 1]);
});

test('a storage error after a refused save keeps the log on the screen', async t => {
  t.mock.method(console, 'error', () => {}); g.refuse = false;
  const app = await openApp(), copy = g.cache; let told = 0; app.onFailure(() => { told += 1; });
  answer({ settings }); const before = now(app).data.entries.length;
  g.refuse = true; g.cache = null; app.put('entries', { type: 'bath', start: 1, note: '' }); await tick();
  g.refuse = false; g.cache = copy; app.put('entries', { type: 'bath', start: 2, note: '' }); await tick();
  assert.deepEqual([now(app).gate, now(app).data.entries.length >= before, told], [null, true, 1]);
});

test('a later visit: what waits to be sent is said, and a changed new entry is not a refused save', async () => {
  let back; g.line = g.earlier = new Promise(r => { back = r; });
  const app = await openApp(); let told = 0; app.onFailure(() => { told += 1; });
  assert.notEqual(g.asked, 'log');
  assert.equal(now(app).unsent, false);
  answer({}, true); assert.equal(now(app).unsent, true);               // saved on an earlier visit, opened without a connection
  app.put('entries', { type: 'bath', start: 3, note: '' });
  g.next({ docChanges: () => [{ type: 'removed', doc: doc('b', bath(T)) }], metadata: { fromCache: true, hasPendingWrites: false } });
  back(); await tick();
  assert.deepEqual([now(app).unsent, told], [false, 0]);
  g.line = null; g.earlier = Promise.resolve();
});
