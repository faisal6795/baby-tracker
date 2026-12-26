import { clock, date, plural, shortDate } from '../../lib/format.ts';
import { hourName } from '../../lib/periods.ts';
import { addDays, breastFeeds, CLUSTER, clusters, dur, usualCluster, type Day } from '../../lib/stats.ts';
import type { Entry } from '../../lib/types.ts';
import { tint } from './axis.tsx';
import { ChartCard } from './ChartCard.tsx';
import { DayRows, hourX } from './HourGrid.tsx';

const RULE = `A cluster is ${CLUSTER.feeds} or more breast feeds in a row, each starting within ${dur(CLUSTER.gap)} of the one before.`;

// A dot for every breast feed, and a band behind the feeds that came close together. near reaches a day past both ends, so a cluster over midnight is whole.
export function ClusterCard({ near, days, label, now }: { near: Entry[]; days: Day[]; label: (t: number) => string | number; now: number }) {
  const feeds = breastFeeds(near, now), all = clusters(feeds), clustered = new Set(all.flatMap(c => c.starts));
  const rows = days.map(({ day }) => {
    const next = addDays(day, 1), hour = (t: number) => hourX((Math.min(Math.max(t, day), next) - day) / (next - day) * 24);
    const starts = feeds.map(f => f.start).filter(t => t >= day && t < next), begun = all.filter(c => c.from >= day && c.from < next);
    const read = [plural(starts.length, 'breast feed'), ...begun.map(c => `cluster of ${c.starts.length} from ${clock(c.from)} to ${clock(c.to)}`)].join(', ');
    return { label: label(day), read: `${date(day)}: ${day > now ? 'not here yet' : read}`, begun, empty: day > now,
      dots: starts.map(t => ({ x: hour(t), on: clustered.has(t) })), bands: all.filter(c => c.from < next && c.to > day).map(c => [hour(c.from), hour(c.to)]) };
  });
  const found = rows.flatMap(r => r.begun), fedDays = rows.filter(r => r.dots.length).length, on = rows.filter(r => r.begun.length).length;
  if (!fedDays) return null;
  const mean = (f: (c: typeof found[number]) => number) => found.reduce((t, c) => t + f(c), 0) / found.length;
  const usual = found.length > 1 && usualCluster(found), [one] = found;
  const note = !one ? 'No feeds came close enough together.'
    : usual ? `${usual.days > 1 ? `Most often between ${hourName(usual.from)} and ${hourName(usual.to)}, on ${usual.days} days.` : 'At different times of the day so far.'} About ${Math.round(mean(c => c.starts.length))} feeds in ${dur(mean(c => c.to - c.from))} each time.`
    : `On ${shortDate(one.from)} from ${clock(one.from)} to ${clock(one.to)}, ${one.starts.length} feeds.`;
  return <ChartCard title="Cluster feeding" fig={<p className="fig">{on ? `${on} of ${plural(fedDays, 'day')}` : 'None'} <small>{on ? 'had a cluster' : 'in this period'}</small></p>} note={note} days={rows}>
    <DayRows rows={rows} label="Cluster feeding" draw={(r, y, rh) => <>
      {!r.empty && <rect className="track" x={hourX(0)} y={y} width={hourX(24) - hourX(0)} height={rh - 2} rx="3" />}
      {r.bands.map(([a, b]) => <rect key={a} className="cluster" x={a - 5} y={y} width={b - a + 10} height={rh - 2} rx={(rh - 2) / 2} />)}
      {r.dots.map(d => <circle key={d.x} className={d.on ? 'fed close' : 'fed'} cx={d.x} cy={y + rh / 2 - 1} r={rh > 15 ? 3.5 : 2.5} />)}
    </>} />
    <div className="legend"><span className="dot" style={tint('--feed')}>Breast feed</span><span className="band" style={tint('--feed')}>Cluster</span></div>
    <p className="muted">{RULE}</p>
  </ChartCard>;
}
