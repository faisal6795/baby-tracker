// What the buttons and forms do. Each reads the newest entries at the moment of the tap.
import { finishFeed, latest, LONGEST, readEntry, running, tapSide } from '../lib/entries.ts';
import { describe, mins, vaccinesAt } from '../lib/format.ts';
import { addDays, dayStart, dur, HOUR, lastWake, MIN, nextSide } from '../lib/stats.ts';
import type { AppointmentDraft, Draft, Entry, EntryType, SavedVisit, Side, Values } from '../lib/types.ts';
import { schedule, type Visit } from '../lib/vaccines.ts';
import { put, remove, setMe, setting, signIn, signOut, useLog } from './log.ts';
import { closeSheet, openSheet, toast, useUi, type FeedMode } from './ui.ts';

const data = () => useLog.getState().data, me = () => data().settings.me;
const byId = (id: string) => data().entries.find(e => e.id === id);

/* ---------- entries ---------- */
export function edit(id: string) { const e = byId(id); if (e) openSheet({ is: 'entry', draft: e, base: e }); }
export function add(type: EntryType) {
  openSheet({ is: 'entry', draft: { type, start: Date.now(), ...(type === 'pump' ? { ml: latest(data().entries, 'pump')?.ml ?? 60 } : type === 'tummy' ? { minutes: 5 } : {}) } });
}
// Opens the entry with a question above it.
const ask = (question: string, draft: Draft, base?: Entry) => openSheet({ is: 'entry', draft, base, question });

// undo: 'remove' takes a new entry away, 'resume' opens a finished sleep or feed again.
function saved(text: string, id: string, undo: 'remove' | 'resume' = 'remove') {
  toast(text, [{ label: 'Undo', run: () => (undo === 'remove' ? takeBack(id) : resume(id)) }, { label: 'Add note', run: () => edit(id) }]);
}
function takeBack(id: string) { remove(id); toast('Removed'); }
function resume(id: string) {
  const e = byId(id);
  if (e && !running(data().entries, e.type as 'sleep' | 'feed')) put('entries', { ...e, end: null });
  useUi.setState({ toast: null });
}
export function deleteEntry(draft: Draft) {
  const e = byId(draft.id!) ?? draft as Entry; // as it is now, so Undo keeps what the other parent changed
  remove(e.id); closeSheet();
  toast('Entry deleted', [{ label: 'Undo', run: () => { put('entries', e); toast('Entry restored'); } }]);
}

/* ---------- sleep ---------- */
export function sleep() {
  if (running(data().entries, 'sleep')) return;
  saved('Sleep started', put('entries', { type: 'sleep', start: Date.now(), end: null, note: '', by: me() }).id);
}
export function wake() {
  // Both phones may have started one while offline; the oldest is the one that can be too long.
  const s = data().entries.findLast(e => e.type === 'sleep' && e.end === null), now = Date.now();
  if (!s && now - (lastWake(data().entries) ?? 0) < 5000) return; // a double tap, or the other phone was first
  if (!s) return ask('No sleep is running. When did this one start?', { type: 'sleep', start: null, end: now });
  if (now - s.start > LONGEST) return ask(`This sleep has been running for ${dur(now - s.start)}. When did it really end?`, { ...s, end: now }, s);
  data().entries.filter(e => e.type === 'sleep' && e.end === null).forEach(e => put('entries', { ...e, end: Math.max(Date.now(), e.start + 1000) }));
  saved(`Slept ${dur(now - s.start)}`, s.id, 'resume');
}

/* ---------- feeds ---------- */
export const MOST = 120; // minutes on one side; more means Finish was missed
export function openFeed(mode: FeedMode = 'timer') {
  const { entries } = data(), now = Date.now();
  if (mode === 'timer') return openSheet({ is: 'feed', mode });
  openSheet({ is: 'feed', mode, draft: mode === 'bottle'
    ? { type: 'feed', mode: 'bottle', ml: latest(entries, 'feed', e => e.mode === 'bottle')?.ml ?? 60, start: now, end: now }
    : { type: 'feed', mode: 'breast', left: 0, right: 0, first: nextSide(entries) || 'L', start: now - 20 * MIN, end: now, runFrom: null } });
}
export function side(s: Side) {
  const now = Date.now(), live = running(data().entries, 'feed'), fedUntil = live ? live.start + ((live.left ?? 0) + (live.right ?? 0)) * 1000 : 0;
  // shortcut: the pause time isn't stored, so long breaks inside one feed count as idle too; store it if feeds get split.
  const forgotten = live && !live.runFrom && now - fedUntil > HOUR; // paused and never finished: this tap is the next feed
  if (forgotten) put('entries', finishFeed(live, fedUntil));
  put('entries', tapSide(forgotten ? null : live, s, now, me()));
}
// When the timer changes, here or on the other phone, a message waiting behind its sheet is out of date.
let timer = '';
useLog.subscribe(({ data: { entries } }) => {
  const f = running(entries, 'feed'), key = f ? [f.id, f.side, f.runFrom, f.left, f.right].join() : '', { sheet, sheetOpen } = useUi.getState();
  if (key !== timer && sheetOpen && sheet?.is === 'feed' && sheet.mode === 'timer') useUi.setState({ toast: null });
  timer = key;
});
export function endFeed() {
  const live = data().entries.filter(x => x.type === 'feed' && x.end === null);
  if (!live.length) return closeSheet();
  const total = (x: Entry) => (x.left ?? 0) + (x.right ?? 0);
  const ended = live.map(x => finishFeed(x, Date.now())), long = ended.findIndex(x => Math.round(Math.max(x.left ?? 0, x.right ?? 0) / 60) > MOST);
  if (long >= 0) return ask(`The timer counted ${dur(total(ended[long]) * 1000)}. How long was this feed really?`, ended[long], live[long]);
  ended.forEach(x => put('entries', x));
  closeSheet(); saved(`Fed ${mins(total(ended[0]))}`, ended[0].id, 'resume');
}

/* ---------- diaper and vitamin D ---------- */
export function saveDiaper(kind: 'wet' | 'dirty' | 'both') {
  const e = put('entries', { type: 'diaper', kind, start: Date.now(), note: '', by: me() });
  closeSheet(); saved(`${describe(e as Entry)[0]} saved`, e.id);
}
export function logVitamin() {
  const e = put('entries', { type: 'vitd', start: Date.now(), dose: data().settings.vitd, note: '', by: me() });
  saved(`Vitamin D saved, ${data().settings.vitd}`, e.id);
}
export function vitamin() {
  if (!data().settings.vitd) return openSheet({ is: 'dose', next: 'log' });
  const given = latest(data().entries, 'vitd', e => e.start >= dayStart(Date.now()));
  if (given) openSheet({ is: 'vitaminAgain', given }); else logVitamin();
}

/* ---------- appointments and vaccines ---------- */
export function openAppointment(id?: string) {
  openSheet({ is: 'appointment', draft: data().appointments.find(x => x.id === id) ?? { title: '', place: '', note: '', start: addDays(dayStart(Date.now()), 1) + 10 * HOUR } });
}
export function deleteAppointment(a: AppointmentDraft) {
  remove(a.id!); closeSheet();
  toast('Appointment deleted', [{ label: 'Undo', run: () => { put('appointments', a); toast('Appointment restored'); } }]);
}
export function openVisit(id: string) {
  const visit = schedule(data().settings.dob, data().visits).find(x => x.id === id)!;
  openSheet({ is: 'visit', visit, base: data().visits.find(x => x.id === id) });
}

/* ---------- forms: each gives back what is wrong, or nothing once it is saved ---------- */
const TITLE: Record<EntryType, string> = { feed: 'Feed', sleep: 'Sleep', diaper: 'Diaper', pump: 'Pumping', vitd: 'Vitamin D', med: 'Medicine', growth: 'Growth', tummy: 'Tummy time', bath: 'Bath', note: 'Note' };
export const titleOf = (type: EntryType) => TITLE[type];

export function saveEntry(draft: Draft, base: Entry | undefined, v: Values) {
  const { entry, error } = readEntry({ by: me(), ...draft }, v, { now: Date.now(), dob: data().settings.dob });
  if (error !== undefined) return error;
  put('entries', entry, base); closeSheet(); toast(`${TITLE[entry.type]} saved`);
}
export function saveAppointment(draft: AppointmentDraft, v: Values) {
  if (!v.title.trim()) return 'Enter what the appointment is for.';
  put('appointments', { ...draft, title: v.title.trim(), place: v.place.trim(), note: v.note.trim(), start: +new Date(v.start) }, draft.id ? draft : undefined);
  closeSheet(); toast('Appointment saved');
}
export function saveVisit(visit: Visit, base: SavedVisit | undefined, v: Values) {
  const given = v.given ? +new Date(`${v.given}T12:00`) : null;
  if (given && dayStart(given) > Date.now()) return 'The date given is in the future.';
  if (given && given < dayStart(data().settings.dob)) return 'That is before the date of birth. Check the year.';
  const due = +new Date(`${v.due}T00:00`);
  put('visits', { id: visit.id, due: due === visit.due ? base?.due : due, given, note: v.note.trim() }, base ?? { given: null, note: '' });
  closeSheet(); toast(given ? `${vaccinesAt(visit)} marked as given` : 'Vaccine date saved');
}
export function saveDose(next: 'log' | 'set', v: Values) {
  if (!v.dose.trim()) return 'Enter the dose.';
  setting({ vitd: v.dose.trim() }); closeSheet();
  if (next === 'log') logVitamin(); else toast('Vitamin D dose saved');
}
// Used once to set up the log (then with the parent's own name), later from Settings.
export function saveBaby(v: Values) {
  const name = v.name.trim(), own = v.me?.trim();
  if (!name || own === '') return 'Enter the name.';
  if (!(+new Date(`${v.dob}T00:00`) <= Date.now())) return 'Enter the date of birth. It can’t be in the future.';
  setting({ name, dob: v.dob }); if (own) setMe(own);
  if (useUi.getState().sheetOpen) { closeSheet(); toast('Details saved'); }
}
export function saveMe(v: Values) { if (!v.me.trim()) return 'Enter your name.'; setMe(v.me.trim()); }

const LOGIN_ERRORS: Record<string, string> = {
  'auth/network-request-failed': 'No connection. Check the internet and try again.',
  'auth/too-many-requests': 'Too many tries. Wait a few minutes, then try again.',
  'auth/user-disabled': 'This account is turned off in Firebase.',
};
export async function logIn(v: Values) {
  try { await signIn(v.email.trim(), v.password); } catch (err) {
    const { code } = err as { code: string };
    console.error(code);
    return LOGIN_ERRORS[code] ?? 'That email and password don’t match. Check both and try again.';
  }
}
export async function logOut() {
  closeSheet(); toast('Logging out…', [], 20000); // it can take a while, and a sheet would cover the message
  if (!await signOut()) toast('Not logged out: some entries have not synced yet. Connect to the internet first.');
}
