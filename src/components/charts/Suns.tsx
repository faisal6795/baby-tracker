import { date, plural } from '../../lib/format.ts';
import type { Day } from '../../lib/stats.ts';
import { Icon } from '../ui/Icon.tsx';

// Vitamin D: one sun per day, under its weekday.
export function Suns({ days, label, weekdays }: { days: Day[]; label: (t: number) => string | number; weekdays: boolean }) {
  return <section className="chart"><h2>Vitamin D</h2><p className="muted">{`Given on ${days.filter(d => d.vitd).length} of ${plural(days.filter(d => d.any).length, 'day')} with entries.`}</p>
    <div className="suns">{weekdays && ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(n => <b key={n}>{n}</b>)}
      {days.map((d, i) => <span key={d.day} className={d.vitd ? 'yes' : d.any ? 'no' : ''} style={i ? undefined : { gridColumnStart: new Date(d.day).getDay() + 1 }} role="img" aria-label={`${date(d.day)}: ${d.vitd ? 'given' : d.any ? 'not given' : 'nothing logged'}`}><Icon name="vitd" />{label(d.day)}</span>)}</div></section>;
}
