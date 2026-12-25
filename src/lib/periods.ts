// The day, week or month that Charts shows, and how its numbers read and compare.
import type { Range } from '../store/ui.ts';
import { date, fmt, shortDate } from './format.ts';
import { addDays, dayStart, dur, summarise, weekStart, within, type Day, type DayKey } from './stats.ts';
import type { Entry } from './types.ts';

export interface Period { from: number; to: number; name: string }
// back: how many days, weeks or months ago.
export function period(range: Range, back: number, now: number): Period {
  const today = dayStart(now), d = new Date(today);
  if (range === 'day') { const from = addDays(today, -back); return { from, to: addDays(from, 1), name: back ? date(from) : 'Today' }; }
  if (range === 'week') { const from = addDays(weekStart(today), -back * 7), to = addDays(from, 7); return { from, to, name: `${shortDate(from)} to ${shortDate(addDays(to, -1))}` }; }
  const from = +new Date(d.getFullYear(), d.getMonth() - back, 1), to = +new Date(d.getFullYear(), d.getMonth() - back + 1, 1);
  return { from, to, name: fmt(from, { month: 'long', year: 'numeric' }) };
}
export function daysIn(entries: Entry[], { from, to }: Pick<Period, 'from' | 'to'>, now: number) {
  const out: Day[] = [], near = within(entries, from, to, now);
  for (let d = from; d < to; d = addDays(d, 1)) out.push(summarise(near, d, now));
  return out;
}

export type Show = (v: number) => string;
export const T: Show = v => dur(v), N: Show = v => String(+v.toFixed(1)), ML: Show = v => `${Math.round(v)} ml`, M: Show = v => `${Math.round(v)} min`;
// Every number of a day: its name, where it is, and how to show it.
export const NUMBERS: [string, DayKey, Show][] = [['Sleep', 'sleep', T], ['Night', 'night', T], ['Naps', 'nap', T], ['Longest sleep', 'longest', T], ['Feeds', 'feeds', N], ['Left', 'left', T], ['Right', 'right', T], ['By bottle', 'bottle', ML], ['Pumped', 'pumped', ML],
  ['Diapers', 'diapers', N], ['Wet only', 'wet', N], ['Dirty, or both', 'dirty', N], ['Wet or dirty not noted', 'unnoted', N], ['Vitamin D', 'vitd', v => (v ? 'Given' : 'No')], ['Tummy time', 'tummy', M]];

// What a period is compared with.
export const before = (range: Range, back: number) => ({ day: back ? 'the day before' : 'yesterday by now', week: 'the week before', month: 'the month before' })[range];
export const diff = (a: number, b: number, show: Show) => { const text = show(Math.abs(a - b)); return /^0( |$)/.test(text) ? 'Same' : `${text} ${a > b ? 'more' : 'less'}`; };
export const hourName = (h: number) => `${h % 12 || 12}${h < 12 ? 'am' : 'pm'}`;
