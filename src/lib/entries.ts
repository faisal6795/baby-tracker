// Turns taps and form values into entries. No DOM, no storage.
import { MIN, HOUR, dayStart, sideSeconds, dur } from './stats.ts';
import type { Draft, Entry, EntryType, Side, Values } from './types.ts';

// Entries are kept newest first.
export const latest = (entries: Entry[], type: EntryType, test: (e: Entry) => unknown = () => true) => entries.find(e => e.type === type && test(e));
export const running = (entries: Entry[], type: 'sleep' | 'feed') => latest(entries, type, e => e.end === null);

export const local = (t: number) => { const d = new Date(t); return new Date(t - d.getTimezoneOffset() * MIN).toISOString().slice(0, 16); };
const other = (s?: Side): Side => (s === 'L' ? 'R' : 'L');

// Tap a side: start the feed, switch sides, or pause the side that is running.
export function tapSide(feed: Entry | null | undefined, side: Side, now: number, by?: string): Draft {
  if (!feed) return { type: 'feed', mode: 'breast', start: now, end: null, left: 0, right: 0, first: side, side, runFrom: now, note: '', by };
  const { L, R } = sideSeconds(feed, now);
  return { ...feed, left: L, right: R, side, runFrom: feed.runFrom && feed.side === side ? null : now };
}
export function finishFeed(feed: Entry, now: number): Entry {
  const { L, R } = sideSeconds(feed, now);
  return { ...feed, left: L, right: R, runFrom: null, end: now };
}

export const LONGEST = 16 * HOUR; // a longer sleep means a wake-up was missed
const NUMBERS = ['ml', 'minutes', 'kg', 'cm', 'head'];
type Read = { entry: Entry; error?: undefined } | { entry?: undefined; error: string };
// Returns { entry } or { error }. `values` are the raw strings from the form.
export function readEntry(draft: Draft, values: Values, { now, dob }: { now: number; dob: number }): Read {
  const e = { note: '', ...draft } as Entry, set = (k: string, v: unknown) => { (e as unknown as Record<string, unknown>)[k] = v; };
  for (const [k, raw] of Object.entries(values)) {
    const x = raw.trim();
    // The form shows whole minutes; keep the exact time unless it was changed.
    if (k === 'start' || k === 'end') { const was = draft[k]; if (!was || local(was) !== x) set(k, +new Date(x)); }
    else if (k === 'left' || k === 'right') { if (Math.round((draft[k] || 0) / 60) !== +x) set(k, +x * 60); }
    else if (NUMBERS.includes(k)) set(k, x === '' ? null : +x);
    else set(k, x);
  }
  const bad = (error: string) => ({ error });
  if (!Number.isFinite(e.start)) return bad('Enter the time.');
  if (e.start > now + MIN) return bad('The time is in the future. Choose an earlier time.');
  if (e.start < dayStart(dob)) return bad('That is before the date of birth. Check the year.');
  if (e.type === 'med' && !e.name) return bad('Enter the name of the medicine.');
  if ((e.type === 'med' || e.type === 'vitd') && !e.dose) return bad('Enter the dose.');
  if (e.type === 'note' && !e.note) return bad('Write the note first.');
  if (e.type === 'growth' && !(e.kg || e.cm || e.head)) return bad('Enter at least one measurement.');
  if (e.type === 'sleep' && e.end != null) {
    if (!(e.end > e.start)) return bad('Waking up has to be after falling asleep.');
    if (e.end > now + MIN) return bad('The wake-up time is in the future.');
    if (e.end - e.start > LONGEST) return bad(`That is ${dur(e.end - e.start)} of sleep. Check the dates.`);
  }
  if (e.type === 'feed' && e.mode === 'breast' && e.end !== null) {
    if (!(e.left || e.right)) return bad('Enter the minutes for at least one side.');
    if (!e.left) e.first = 'R';
    if (!e.right) e.first = 'L';
    e.side = e.left && e.right ? other(e.first) : e.first;
    const length = ((e.left ?? 0) + (e.right ?? 0)) * 1000;
    if (e.start + length > now + MIN) return bad('That feed would still be going. Choose an earlier start.');
    if (!draft.id || e.start !== draft.start || e.left !== draft.left || e.right !== draft.right) e.end = e.start + length;
  }
  return { entry: e };
}
