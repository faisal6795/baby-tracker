// The only file that knows where entries live: Firestore, with a full copy on each phone.
import { create } from 'zustand';
import type { FirebaseApp } from 'firebase/app';
import type { Auth, User } from 'firebase/auth';
import type { CollectionReference, Firestore, QueryDocumentSnapshot } from 'firebase/firestore';
import { FIREBASE, PUSH_KEY } from '../lib/config.ts';
import { toData, changes, newest, type Stored } from '../lib/records.ts';
import { MIN } from '../lib/stats.ts';
import type { Appointment, AppointmentDraft, Data, Device, Draft, Entry, Gate, List, SavedVisit } from '../lib/types.ts';

// While the page is built there is no browser yet; nothing below is used then.
const { search, hostname } = typeof location === 'undefined' ? { search: '', hostname: '' } : location;
const params = new URLSearchParams(search), onMac = ['localhost', '127.0.0.1'].includes(hostname);
export const demo = onMac && params.has('demo');
export const cheerNow = demo && params.has('cheer'); // ?demo&cheer shows the kind words every time
const space = onMac && params.get('space') === 'test' ? 'test' : 'log'; // ?space=test keeps trials out of the real log

// gate: the screen to show instead of the app, or null. unsent: something saved here has not reached the server.
export const useLog = create<{ data: Data; gate: Gate; unsent: boolean }>()(() => ({ data: toData(new Map()), gate: 'loading', unsent: false }));

interface Fire { fs: typeof import('firebase/firestore'); au: typeof import('firebase/auth'); app: FirebaseApp; db: Firestore; auth: Auth; log: CollectionReference }
const records = new Map<string, Stored>(), failures: (() => void)[] = [];
let fb: Fire, user: Pick<User, 'uid'> | null = null, markKey = '', confirmed = false; // confirmed: the server has sent everything at least once
export const onFailure = (fn: () => void) => { failures.push(fn); };

function changed() {
  const data = toData(records, user?.uid);
  useLog.setState({ data, ...(user && { gate: !confirmed ? 'loading' : !records.has('settings') ? 'setup' : !data.settings.me ? 'name' : null }) });
}
const gate = (name: Gate) => useLog.setState({ gate: name });
const load = (docs: QueryDocumentSnapshot[]) => docs.forEach(d => { const { updatedAt: _, ...fields } = d.data(); records.set(d.id, fields); });

// After a save the server refused: go back to what is really stored, and say so.
async function undoRefused() {
  const stored = await fb.fs.getDocsFromCache(fb.log).catch(console.error); // the storage can fail too: then the screen stays as it is
  if (stored) { records.clear(); load(stored.docs); changed(); }
  failures.forEach(fn => fn());
}
// Counted here, because a question for recent changes leaves out what has no server time yet: everything still waiting to be sent.
let waiting = 0, offline = false;
const showUnsent = () => { const unsent = offline && waiting > 0; if (unsent !== useLog.getState().unsent) useLog.setState({ unsent }); };
function untilSent(sending: Promise<void>) { waiting++; showUnsent(); sending.finally(() => { waiting--; showUnsent(); }); }

function save(id: string, fields: object) {
  records.set(id, { ...records.get(id), ...fields });
  changed();
  if (demo) return;
  // Not awaited: offline, this finishes only once the phone is back online.
  untilSent(fb.fs.setDoc(fb.fs.doc(fb.log, id), { ...fields, updatedAt: fb.fs.serverTimestamp() }, { merge: true }).catch(err => { console.error(err); undoRefused(); }));
}
interface Items { entries: Entry | Draft; appointments: Appointment | AppointmentDraft; visits: SavedVisit; devices: Device }
// `base` is the item as it was when the person opened it.
export function put<L extends List>(list: L, item: Items[L], base?: object): Items[L] & { id: string } {
  const id = item.id ??= crypto.randomUUID();
  const now = records.get(id), { id: _, ...fields } = item;
  const diff = now && !now.deleted ? changes(base ?? now, item) : { ...changes({}, fields), list, deleted: false };
  if (Object.keys(diff).length) save(id, diff);
  return item as Items[L] & { id: string };
}
export function remove(id: string) { save(id, { deleted: true }); } // kept as a mark, so the other phone hears about it
export function setting(fields: object) { save('settings', { list: 'settings', deleted: false, ...fields }); }
export const setMe = (name: string) => setting({ people: { ...records.get('settings')?.people as object, [user!.uid]: name } });

// Reminders: this phone's address for notifications is saved with the log, and the Cloudflare worker sends to it.
export const canRemind = !demo && hostname !== 'localhost' && typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
export const reminding = () => canRemind && Notification.permission === 'granted' && useLog.getState().data.devices.some(d => d.id === localStorage.getItem('phone'));
export async function startReminders() {
  const [push, serviceWorkerRegistration] = await Promise.all([import('firebase/messaging'), navigator.serviceWorker.ready]);
  const token = await push.getToken(push.getMessaging(fb.app), { vapidKey: PUSH_KEY, serviceWorkerRegistration });
  const id = localStorage.getItem('phone') ?? `phone-${crypto.randomUUID()}`;
  localStorage.setItem('phone', id);
  put('devices', { id, token, on: useLog.getState().data.devices.find(d => d.id === id)?.on ?? Date.now() });
}
export function stopReminders() { remove(localStorage.getItem('phone')!); localStorage.removeItem('phone'); }

async function listen(uid: string) {
  markKey = `mark:${space}:${uid}`;
  const cached = await fb.fs.getDocsFromCache(fb.log);
  // The mark is saved only after the server has confirmed a complete copy, and is useless without that copy.
  let mark = cached.empty ? 0 : +localStorage.getItem(markKey)! || 0;
  load(cached.docs);
  confirmed = mark > 0;
  let checked = false;
  changed();
  // Only changes since the last visit, with some overlap. Asking for everything on each opening would use up the free daily reads.
  const everything = !mark, query = mark ? fb.fs.query(fb.log, fb.fs.where('updatedAt', '>', fb.fs.Timestamp.fromMillis(mark - 5 * MIN))) : fb.log;
  untilSent(fb.fs.waitForPendingWrites(fb.db).catch(console.error)); // saves from an earlier visit
  fb.fs.onSnapshot(query, { includeMetadataChanges: true }, snap => {
    const all = snap.docChanges(), docs = all.filter(c => c.type !== 'removed').map(c => c.doc), was = confirmed;
    // Records are never really deleted, so this is a save from an earlier visit being refused. Among recent changes it only means: changed here, no server time yet.
    if (everything && all.length > docs.length) undoRefused();
    load(docs);
    if (!snap.metadata.fromCache) {
      // The phone's address can change on its own, so it is checked once on every opening.
      if (!checked) { checked = true; if (canRemind && localStorage.getItem('phone') && Notification.permission === 'granted') startReminders().catch(console.error); }
      confirmed = true;
      mark = newest(mark, docs.map(d => d.data().updatedAt?.toMillis() ?? 0));
      if (mark) localStorage.setItem(markKey, String(mark));
    }
    offline = snap.metadata.fromCache; showUnsent();
    if (docs.length || was !== confirmed) changed();
  }, err => { console.error(err); gate('denied'); });
}

export const signIn = (email: string, password: string) => fb.au.signInWithEmailAndPassword(fb.auth, email, password);
// Clears this phone's copy. Refuses while something has not reached the server, because that would lose it.
export async function signOut() {
  const sent = () => Promise.race([fb.fs.waitForPendingWrites(fb.db).then(() => true), new Promise<false>(r => setTimeout(r, 4000, false))]);
  if (!await sent()) return false;
  if (localStorage.getItem('phone')) { stopReminders(); await sent(); }
  await fb.au.signOut(fb.auth);
  localStorage.removeItem(markKey);
  await fb.fs.terminate(fb.db);
  await fb.fs.clearIndexedDbPersistence(fb.db).catch(console.error);
  location.reload();
  return true;
}

// Everything arrives by itself, but a phone that slept can hold a dead connection. This starts a new one; true if the server answered.
export async function refresh() {
  if (demo) return true;
  const answer = async () => { await fb.fs.disableNetwork(fb.db); await fb.fs.enableNetwork(fb.db); await fb.fs.getDocFromServer(fb.fs.doc(fb.log, 'settings')); return true; };
  return Promise.race([answer().catch(() => false), new Promise<false>(r => setTimeout(r, 8000, false))]);
}

async function showSample() {
  const { settings: { dob, me, ...settings }, ...lists } = (await import('../lib/sample.ts')).sample(Date.now()), d = new Date(dob);
  user = { uid: 'demo' }; confirmed = true;
  records.set('settings', { ...settings, list: 'settings', people: { demo: me }, dob: [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-') });
  for (const [list, items] of Object.entries(lists)) for (const { id, ...fields } of items as Entry[]) records.set(id, { ...fields, list: list as List });
  // For the end-to-end tests: a way to play the other parent.
  Object.assign(window, { testLog: { get data() { return useLog.getState().data; }, status: { get gate() { return useLog.getState().gate; }, set gate(g) { gate(g); }, get unsent() { return useLog.getState().unsent; }, set unsent(unsent) { useLog.setState({ unsent }); } }, put, remove: (_: List, id: string) => remove(id), setting } });
  changed();
}

let connected = false;
// Once per page: React may ask twice.
export async function connect() {
  if (connected) return;
  connected = true;
  if (demo) return showSample();
  try {
    const [{ initializeApp }, au, fs] = await Promise.all([import('firebase/app'), import('firebase/auth'), import('firebase/firestore')]);
    const app = initializeApp(FIREBASE);
    const db = fs.initializeFirestore(app, { ignoreUndefinedProperties: true, localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager(), cacheSizeBytes: fs.CACHE_SIZE_UNLIMITED }) });
    fb = { fs, au, app, db, auth: au.getAuth(app), log: fs.collection(db, space) };
  } catch (err) { console.error(err); return gate('offline'); }
  fb.au.onAuthStateChanged(fb.auth, u => {
    if (u) { if (user) return; user = u; gate('loading'); listen(u.uid).catch(err => { console.error(err); gate('denied'); }); }
    else if (!user) gate('login');
  });
}
