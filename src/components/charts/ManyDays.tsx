import { date, fmt, plural, shortDate } from '../../lib/format.ts';
import { before, daysIn, diff, hourName, ML, N, period, T, type Show } from '../../lib/periods.ts';
import { average, dayStart, dur, HOUR, hours, type Day, type DayKey } from '../../lib/stats.ts';
import type { Entry } from '../../lib/types.ts';
import type { ChartKind, Range } from '../../store/ui.ts';
import { AllNumbers } from './AllNumbers.tsx';
import type { Group } from './axis.tsx';
import { Balance } from './Balance.tsx';
import { ClusterCard } from './ClusterCard.tsx';
import { DayChart } from './DayChart.tsx';
import { HourCard } from './HourCard.tsx';
import type { HourRow } from './HourGrid.tsx';
import { Suns } from './Suns.tsx';
import { Weight } from './Weight.tsx';

// near: only the entries around this period. all: its days, also those still to come.
interface Props { name: string; entries: Entry[]; near: Entry[]; all: Day[]; range: Range; back: number; kind: ChartKind; now: number }

export function ManyDays({ name, entries, near, all, range, back, kind, now }: Props) {
  const today = dayStart(now), days = all.filter(d => d.day <= today), drawn = range === 'week' ? all : days; // a week always shows Sunday to Saturday
  const prev = daysIn(entries, period(range, back + 1, now), now), word = before(range, back);
  // On a Sunday or the 1st only today is there, and half a day can't be compared with full ones.
  const onlyToday = !days.some(d => d.any && d.day !== today), per = onlyToday ? 'so far today' : 'a day';
  const avg = (key: DayKey, show: Show) => { const v = average(days, key, today); return v == null ? '0' : show(v); };
  const compare = (key: DayKey, show: Show) => {
    const a = average(days, key, today), b = average(prev, key, today);
    if (onlyToday || a == null || b == null) return '';
    const text = diff(a, b, show);
    return text === 'Same' ? `Same as ${word}.` : `${text} than ${word}.`;
  };
  const label = (t: number) => (range === 'week' ? fmt(t, { weekday: 'short' }) : new Date(t).getDate());
  const read = (d: Day, text: string) => `${date(d.day)}: ${d.day > today ? 'not here yet' : text}`;
  const groups = (values: (d: Day) => number[], text: (d: Day) => string): Group[] => drawn.map(d => ({ label: label(d.day), values: values(d), partial: d.day === today, empty: !d.any, read: read(d, text(d)) }));

  // Which hours are usually spent asleep, and when feeds usually begin.
  const byHour = drawn.map(d => hours(near, d.day, now)), sum = (h: number, k: 'sleep' | 'feeds') => byHour.reduce((t, x) => t + x[h][k], 0);
  const best = (k: 'sleep' | 'feeds', sign: 1 | -1) => [...Array(24).keys()].reduce((a, h) => (sign * sum(h, k) > sign * sum(a, k) ? h : a), 0);
  const enough = days.filter(d => d.any).length >= 3, plain = 'Each square is one hour of the day.';
  const rows = (cell: (x: { sleep: number; feeds: number }) => number, text: (d: Day) => string): HourRow[] =>
    drawn.map((d, i) => ({ label: label(d.day), read: read(d, text(d)), cells: byHour[i].map(x => (!d.any || new Date(d.day).setHours(x.h) > now ? null : cell(x))) }));
  const longest = days.reduce((m, d) => (d.longest > m.longest ? d : m));

  return <>
    <DayChart kind={kind} title="Sleep" fig={avg('sleep', T)} per={per} note={`${compare('sleep', T)} ${longest.longest ? `Longest stretch ${dur(longest.longest)} on ${shortDate(longest.day)}.` : ''}`}
      colors={['--sleep', '--sleep-2']} names={['Night, 7pm to 7am (hours)', 'Naps']} groups={groups(d => [d.night / HOUR, d.nap / HOUR], d => `${dur(d.sleep)}, night ${dur(d.night)}, naps ${dur(d.nap)}`)} />
    <HourCard title={`When ${name} sleeps`} note={enough ? `Most often asleep around ${hourName(best('sleep', 1))}, most often awake around ${hourName(best('sleep', -1))}.` : plain}
      color="--sleep" low="Awake" high="Asleep all hour" rows={rows(x => x.sleep, d => `${dur(d.sleep)} of sleep`)} />
    <DayChart kind={kind} title="Feeds" fig={avg('feeds', N)} per={per} note={compare('feeds', N)} colors={['--feed']} names={['Feeds']} groups={groups(d => [d.feeds], d => plural(d.feeds, 'feed'))} />
    <HourCard title="When feeds start" note={enough ? `Most often around ${hourName(best('feeds', 1))}.` : plain}
      color="--feed" low="None" high="2 or more in the hour" rows={rows(x => Math.min(1, x.feeds / 2), d => plural(d.feeds, 'feed'))} />
    <ClusterCard near={near} days={drawn} label={label} now={now} />
    <Balance days={days} />
    <DayChart kind={kind} grouped title="Milk" fig={avg('pumped', ML)} per={`pumped ${per}`} note={`${compare('pumped', ML)} ${avg('bottle', ML)} ${per} given by bottle.`}
      colors={['--pump', '--feed']} names={['Pumped (ml)', 'Given by bottle']} groups={groups(d => [d.pumped, d.bottle], d => `${d.pumped} ml pumped, ${d.bottle} ml by bottle`)} />
    <DayChart kind={kind} title="Diapers" fig={avg('diapers', N)} per={per} note={`${compare('diapers', N)} ${avg('wet', N)} wet and ${avg('dirty', N)} dirty ${per}.`}
      colors={['--diaper', '--diaper-2', '--rest']} names={['Dirty, or both', 'Wet only', 'Not noted']} groups={groups(d => [d.dirty, d.wet, d.unnoted], d => `${d.wet} wet, ${d.dirty} dirty${d.unnoted ? `, ${d.unnoted} not noted` : ''}`)} />
    <Suns days={days} label={label} weekdays={range === 'month'} />
    <Weight entries={entries} kind={kind} />
    <p className="muted group">Averages leave out today, which is drawn lighter because it isn’t over. Tap any day in a chart to see its numbers.</p>
    <AllNumbers key={now} days={days} />
  </>;
}
