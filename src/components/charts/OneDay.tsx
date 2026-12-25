import { plural } from '../../lib/format.ts';
import { before, diff, NUMBERS } from '../../lib/periods.ts';
import { addDays, dur, sideSeconds, sleepSpans, summarise, until, type Day } from '../../lib/stats.ts';
import type { Entry } from '../../lib/types.ts';
import { tint } from './axis.tsx';
import { Balance } from './Balance.tsx';
import { Ring } from './Ring.tsx';

// Sleep arcs and feed ticks as fractions of the day.
function DayRing({ entries, d, now }: { entries: Entry[]; d: Day; now: number }) {
  const next = addDays(d.day, 1), f = (t: number) => (t - d.day) / (next - d.day);
  return <Ring sleep={sleepSpans(entries, d.day, next, now).map(([a, b]) => [f(a), f(b)])}
    feeds={entries.filter(e => e.type === 'feed' && e.start >= d.day && e.start < next).map(e => { const { L, R } = sideSeconds(e, now); return { at: f(e.start), minutes: e.mode === 'breast' ? (L + R) / 60 : 10 }; })}
    label={`${dur(d.sleep)} asleep and ${plural(d.feeds, 'feed')}, shown on a 24-hour clock`} />;
}

export function OneDay({ entries, d, back, now }: { entries: Entry[]; d: Day; back: number; now: number }) {
  // Today is compared with yesterday up to the same time, so it isn't always "less".
  const cut = back ? d.day : addDays(now, -1), was = summarise(until(entries, cut), addDays(d.day, -1), cut);
  return <>
    <section className="chart"><h2>Sleep and feeds</h2><div className="clock"><DayRing entries={entries} d={d} now={now} /><div className="mid"><strong>{dur(d.sleep)}</strong><span>asleep</span><strong className="second">{d.feeds}</strong><span>{d.feeds === 1 ? 'feed' : 'feeds'}</span></div></div>
      <div className="legend mid-legend"><span style={tint('--sleep')}>Asleep</span><span className="tick" style={tint('--feed')}>Feed, longer line for a longer feed</span></div></section>
    <section className="chart"><h2>Totals</h2>{was.any && <p className="muted">{`The small text compares with ${before('day', back)}.`}</p>}
      <table className="totals"><tbody>{NUMBERS.map(([name, k, show]) => <tr key={k}><th scope="row">{name}</th><td>{show(d[k])}{was.any && k !== 'vitd' && <small>{diff(d[k], was[k], show)}</small>}</td></tr>)}</tbody></table></section>
    <Balance days={[d]} />
  </>;
}
