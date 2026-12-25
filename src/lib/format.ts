// How times, numbers and entries read on screen.
import { MIN, HOUR, dur, daysBetween, sideSeconds } from './stats.ts';
import type { Entry, EntryType, Side } from './types.ts';

export const fmt = (t: number, o: Intl.DateTimeFormatOptions) => new Date(t).toLocaleString('en-IN', o);
export const clock = (t: number) => fmt(t, { hour: 'numeric', minute: '2-digit', hour12: true });
export const date = (t: number) => fmt(t, { weekday: 'short', day: 'numeric', month: 'short' });
export const shortDate = (t: number) => fmt(t, { day: 'numeric', month: 'short' });
export const ago = (t: number) => { const ms = Date.now() - t; return ms < MIN ? 'just now' : ms < 24 * HOUR ? `${dur(ms)} ago` : shortDate(t); };
export const inDays = (t: number) => { const n = daysBetween(Date.now(), t); return n === 0 ? 'today' : n === 1 ? 'tomorrow' : n > 0 ? `in ${n} days` : `${-n} ${n === -1 ? 'day' : 'days'} ago`; };
export const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const mins = (s: number) => `${Math.max(1, Math.round(s / 60))} min`;
export const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`;
export const SIDE: Record<Side, string> = { L: 'Left', R: 'Right' };
export const FILTERS: Record<EntryType | 'all', string> = { all: 'All', feed: 'Feeds', sleep: 'Sleep', diaper: 'Diapers', pump: 'Pumping', vitd: 'Vitamin D', med: 'Medicine', growth: 'Growth', tummy: 'Tummy time', bath: 'Baths', note: 'Notes' };
export const vaccinesAt = (v: { name: string }) => `Vaccines at ${v.name.toLowerCase()}`;

// What the running feed's clocks show right now.
export function feedClock(e: Entry) {
  const { L, R } = sideSeconds(e, Date.now());
  return { L: mmss(L), R: mmss(R), total: `${e.runFrom && e.side ? `${SIDE[e.side]} side` : 'Paused'}, ${mmss(L + R)}` };
}

// Title and detail of an entry in a list.
export function describe(e: Entry): [string, string] {
  switch (e.type) {
    case 'feed': {
      if (e.mode === 'bottle') return [`Bottle, ${e.ml} ml`, 'Pumped milk'];
      if (!e.mode) return ['Feed', ''];
      const { L, R } = sideSeconds(e, Date.now());
      return [`Breastfed ${mins(L + R)}`, [L && `Left ${mins(L)}`, R && `right ${mins(R)}`].filter(Boolean).join(', ').replace(/^r/, 'R')];
    }
    case 'sleep': return e.end ? [`Slept ${dur(e.end - e.start)}`, `Until ${clock(e.end)}`] : ['Asleep now', ''];
    case 'diaper': return [{ wet: 'Wet diaper', dirty: 'Dirty diaper', both: 'Wet and dirty diaper' }[e.kind!] ?? 'Diaper', ''];
    case 'pump': return [`Pumped ${e.ml} ml`, e.minutes ? `${e.minutes} min` : ''];
    case 'vitd': return ['Vitamin D', e.dose ?? ''];
    case 'med': return [e.name ?? '', e.dose ?? ''];
    case 'growth': return ['Growth', [e.kg && `${e.kg} kg`, e.cm && `${e.cm} cm long`, e.head && `head ${e.head} cm`].filter(Boolean).join(', ')];
    case 'tummy': return [`Tummy time ${e.minutes} min`, ''];
    case 'bath': return ['Bath', ''];
    case 'note': return ['Note', ''];
  }
}
