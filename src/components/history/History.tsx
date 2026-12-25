import { date, FILTERS, plural } from '../../lib/format.ts';
import { AT_ONCE } from '../../lib/motion.ts';
import { dayStart, dur, summarise } from '../../lib/stats.ts';
import { useLog } from '../../store/log.ts';
import { openSheet, useNow, useUi } from '../../store/ui.ts';
import { EntryRow } from '../ui/EntryRow.tsx';
import { Icon } from '../ui/Icon.tsx';

const MAIN = ['all', 'feed', 'sleep', 'diaper', 'pump'] as const; // the rest is behind More: everything fits, nothing to scroll sideways

export function History() {
  const { entries } = useLog(s => s.data), filter = useUi(s => s.filter), shown = useUi(s => s.older), now = useNow(), today = dayStart(now);
  const list = entries.filter(e => filter === 'all' || e.type === filter), older = [...new Set(list.map(e => dayStart(e.start)))].filter(d => d < today);
  const other = MAIN.some(k => k === filter) ? null : filter;
  return <>
    <header className="head"><h1>History</h1></header>
    {/* The keys make a new circle when its filter goes on or off, so its colour changes at once. */}
    <div className="filters" role="group" aria-label="Show">
      {MAIN.map(k => <button key={k} className={k} style={AT_ONCE} aria-pressed={filter === k} onClick={() => useUi.setState({ filter: k })}><i key={`${filter === k}`}><Icon name={k} /></i>{FILTERS[k]}</button>)}
      <button className={other === 'vitd' ? 'vitd' : 'plain'} style={AT_ONCE} aria-pressed={!!other} aria-haspopup="dialog" onClick={() => openSheet({ is: 'filters' })}><i key={other}><Icon name={other ?? 'dots'} /></i>{other ? FILTERS[other] : 'More'}</button></div>
    <div className="pad">
      {[today, ...older.slice(0, shown)].map(d => {
        const s = summarise(entries, d, now), rows = list.filter(e => dayStart(e.start) === d);
        return <section key={d} className="group"><h2>{`${d === today ? 'Today' : date(d)} `}<span>{`${dur(s.sleep)} sleep, ${plural(s.feeds, 'feed')}`}</span></h2>
          {rows.length ? rows.map(e => <EntryRow key={e.id} entry={e} />) : <p className="muted pad-y">{`${filter === 'all' ? 'Nothing' : `${FILTERS[filter]}: nothing`} logged yet today.`}</p>}</section>;
      })}
      {older.length > shown && <div className="group"><button className="btn quiet" onClick={() => useUi.setState({ older: shown + 1 })}>Show more data</button><p className="muted center">{`Next: ${date(older[shown])}`}</p></div>}
    </div>
  </>;
}
