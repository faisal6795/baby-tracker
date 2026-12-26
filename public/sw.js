// Keeps the app itself on the phone, so it opens at once and without the internet.
// tools/finish.mjs fills in both lines after each build; a new VERSION fetches every file again, together.
const VERSION = 'dev';
const FILES = [];

self.addEventListener('install', e => e.waitUntil((async () => {
  const cache = await caches.open(VERSION);
  try { await cache.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))); } catch (err) { await caches.delete(VERSION); throw err; } // or the empty one would count as the version before
  await self.skipWaiting();
})()));
// The version before this one stays: a page still open from it may ask for a part it has not loaded yet, and the website no longer has that file.
self.addEventListener('activate', e => e.waitUntil((async () => {
  const old = (await caches.keys()).filter(k => k !== VERSION);
  for (const k of old.slice(0, -1)) await caches.delete(k);
  await self.clients.claim();
})()));
// Some systems stop delivering if a message ever shows nothing, so there is always something to show.
self.addEventListener('push', e => {
  let m = {};
  try { m = e.data.json().data ?? {}; } catch { /* shown as the plain text below */ }
  e.waitUntil(self.registration.showNotification(m.title ?? 'Baby Tracker', { body: m.body ?? 'Open the app to see what is coming up.', tag: m.tag, icon: 'icon-180.png' }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(([open]) => (open ? open.focus() : self.clients.openWindow('./'))));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const { origin, pathname } = new URL(e.request.url);
  if (origin !== location.origin) return; // the database connection is left alone
  const page = e.request.mode === 'navigate' && pathname.endsWith('/');
  const find = where => where.match(page ? './' : e.request, { ignoreSearch: true }); // Next adds ?_rsc=… to its own data file
  e.respondWith(caches.open(VERSION).then(find).then(async hit => hit ?? await find(caches) ?? fetch(e.request)));
});
