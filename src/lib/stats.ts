// Calculations only: no DOM, no storage.
import type { Entry, Side } from './types.ts';

export const MIN = 6e4, HOUR = 36e5;

export function dayStart(t: number) { const d = new Date(t); d.setHours(0, 0, 0, 0); return +d; }
// Sunday of the week that holds t.
export const weekStart = (t: number) => addDays(dayStart(t), -new Date(t).getDay());
export function addDays(t: number, n: number) { const d = new Date(t); d.setDate(d.getDate() + n); return +d; }
const atHour = (day: number, h: number) => new Date(day).setHours(h, 0, 0, 0);

// Overlapping sleeps (two people logged the same nap) count once.
export function sleepSpans(entries: Entry[], from: number, to: number, now: number) {
  const spans = entries
    .filter(e => e.type === 'sleep')
    .map((e): [number, number] => [Math.max(e.start, from), Math.min(e.end ?? now, to)])
    .filter(([a, b]) => b > a)
    .sort((x, y) => x[0] - y[0]);
  const out: [number, number][] = [];
  for (const [a, b] of spans) {
    const last = out.at(-1);
    if (last && a <= last[1]) last[1] = Math.max(last[1], b);
    else out.push([a, b]);
  }
  return out;
}

const total = (spans: [number, number][]) => spans.reduce((s, [a, b]) => s + b - a, 0);

export function sideSeconds(e: Pick<Entry, 'left' | 'right' | 'side' | 'runFrom'>, now: number) {
  const run = e.runFrom ? (now - e.runFrom) / 1000 : 0;
  return { L: (e.left || 0) + (e.side === 'L' ? run : 0), R: (e.right || 0) + (e.side === 'R' ? run : 0) };
}

// Only what the numbers for these days need, so a long log does not slow the charts. A day more on each side holds sleeps past midnight.
export function within(entries: Entry[], from: number, to: number, now: number) {
  const a = addDays(from, -1), b = addDays(to, 1);
  return entries.filter(e => e.start < b && (e.start >= a || (e.type === 'sleep' && (e.end ?? now) > a)));
}

export function summarise(entries: Entry[], day: number, now: number) {
  const next = addDays(day, 1);
  const on = entries.filter(e => e.start >= day && e.start < next);
  const of = (type: Entry['type']) => on.filter(e => e.type === type);
  const sum = (list: Entry[], f: (e: Entry) => number) => list.reduce((s, e) => s + f(e), 0);
  const feeds = of('feed'), breast = feeds.filter(e => e.mode === 'breast'), diapers = of('diaper');
  const sleep = total(sleepSpans(entries, day, next, now));
  const night = total(sleepSpans(entries, day, atHour(day, 7), now)) + total(sleepSpans(entries, atHour(day, 19), next, now));
  return {
    day, sleep, night, nap: sleep - night,
    // Full length of sleeps that began this day, even past midnight.
    longest: Math.max(0, ...sleepSpans(entries, addDays(day, -1), addDays(next, 1), now).filter(([a]) => a >= day && a < next).map(([a, b]) => b - a)),
    feeds: feeds.length,
    left: sum(breast, e => sideSeconds(e, now).L) * 1000,
    right: sum(breast, e => sideSeconds(e, now).R) * 1000,
    bottle: sum(feeds, e => e.ml || 0),
    pumped: sum(of('pump'), e => e.ml || 0),
    dirty: diapers.filter(e => e.kind === 'dirty' || e.kind === 'both').length,
    wet: diapers.filter(e => e.kind === 'wet').length,
    unnoted: diapers.filter(e => !e.kind).length,
    diapers: diapers.length,
    vitd: of('vitd').length,
    tummy: sum(of('tummy'), e => e.minutes || 0),
    any: on.some(e => e.type !== 'note'), // a day with only a note has no numbers to average
  };
}

export type Day = ReturnType<typeof summarise>;
export type DayKey = Exclude<keyof Day, 'any' | 'day'>;

// Today is still running, so it only counts when it is the only day there is.
export function average(days: Day[], key: DayKey, today: number) {
  const seen = days.filter(d => d.any);
  const full = seen.filter(d => d.day !== today);
  const use = full.length ? full : seen;
  return use.length ? use.reduce((s, d) => s + d[key], 0) / use.length : null;
}

// Alternate the side each feed starts on.
export function nextSide(entries: Entry[]): Side | null {
  const last = entries.filter(e => e.type === 'feed' && e.mode === 'breast').sort((a, b) => b.start - a.start)[0];
  return last ? (last.first === 'L' ? 'R' : 'L') : null;
}

// The last finished sleep to end, not the last to start: one can sit inside another.
export const lastWake = (entries: Entry[]) => entries.reduce((t, e) => (e.type === 'sleep' && e.end && e.end > t ? e.end : t), 0) || null;

// A day as it stood at the same time as now, for a fair comparison with an unfinished day.
export function until(entries: Entry[], cut: number) {
  return entries.filter(e => e.start < cut).map(e => (e.end && e.end > cut ? { ...e, end: cut } : e));
}

export const daysBetween = (a: number, b: number) => Math.round((dayStart(b) - dayStart(a)) / (24 * HOUR));

// Share of each hour spent asleep (0 to 1), and feeds begun in that hour.
export function hours(entries: Entry[], day: number, now: number) {
  return Array.from({ length: 24 }, (_, h) => {
    const a = atHour(day, h), b = atHour(day, h + 1);
    return { h, sleep: b > a ? total(sleepSpans(entries, a, b, now)) / (b - a) : 0, feeds: entries.filter(e => e.type === 'feed' && e.start >= a && e.start < b).length };
  });
}

// Cluster feeding: CLUSTER.feeds or more breast feeds in a row, each starting within CLUSTER.gap of the one before.
// Two sides saved as two entries are one feed. Feeds from an older app, where the kind was not noted, count as breast feeds.
export const CLUSTER = { feeds: 3, gap: 90 * MIN, pause: 20 * MIN };
export interface Cluster { from: number; to: number; starts: number[] }
export function breastFeeds(entries: Entry[], now: number) {
  const out: { start: number; end: number }[] = [];
  for (const e of entries.filter(e => e.type === 'feed' && e.mode !== 'bottle' && e.start <= now).sort((a, b) => a.start - b.start)) {
    const last = out.at(-1), end = e.end ?? now;
    if (last && e.start - last.end < CLUSTER.pause) last.end = Math.max(last.end, end);
    else out.push({ start: e.start, end });
  }
  return out;
}
export function clusters(feeds: { start: number; end: number }[]): Cluster[] {
  const runs: (typeof feeds)[] = [];
  feeds.forEach((f, i) => { if (i && f.start - feeds[i - 1].start <= CLUSTER.gap) runs.at(-1)!.push(f); else runs.push([f]); });
  return runs.filter(r => r.length >= CLUSTER.feeds).map(r => ({ from: r[0].start, to: r.at(-1)!.end, starts: r.map(f => f.start) }));
}
// The three hours of the day that hold most of the clustered time, and on how many days they did. It can run past midnight.
export function usualCluster(list: Cluster[]) {
  const share = (c: Cluster, h: number) => [-1, 0, 1].reduce((t, d) => {
    const day = addDays(dayStart(c.from), d), a = atHour(day, h), b = atHour(day, h + 3);
    return t + Math.max(0, Math.min(c.to, b) - Math.max(c.from, a));
  }, 0);
  const all = Array.from({ length: 24 }, (_, h) => ({ h, time: list.reduce((t, c) => t + share(c, h), 0) })), { h } = all.reduce((a, b) => (b.time > a.time ? b : a));
  return { from: h, to: (h + 3) % 24, days: new Set(list.filter(c => share(c, h) > 0).map(c => dayStart(c.from))).size };
}

// The last 24 hours laid out on a clock face: the share of each clock hour slept, and feeds as fractions of the day.
// The hour we are in also holds the end of the same hour yesterday, so the hours always add up to the total.
export function lastDay(entries: Entry[], now: number) {
  const from = now - 24 * HOUR, near = entries.filter(e => (e.end ?? now) > from || e.start > from);
  return {
    sleep: total(sleepSpans(near, from, now, now)),
    feeds: near.filter(e => e.type === 'feed' && e.start > from && e.start <= now).map(e => (e.start - dayStart(e.start)) / (24 * HOUR)),
    hours: Array.from({ length: 24 }, (_, h) => [dayStart(from), dayStart(now)].reduce((s, d) => s + total(sleepSpans(near, Math.max(from, atHour(d, h)), Math.min(now, atHour(d, h + 1)), now)), 0) / HOUR),
  };
}

export function dueDate(dob: number, { w, m }: { w?: number; m?: number }) {
  if (w != null) return addDays(dob, w * 7);
  const d = new Date(dob), date = d.getDate();
  d.setDate(1); d.setMonth(d.getMonth() + (m ?? 0));
  d.setDate(Math.min(date, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  return +d;
}

export function dur(ms: number) {
  const m = Math.round(ms / MIN);
  if (m < 60) return `${m} min`;
  return m % 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m / 60}h`;
}
