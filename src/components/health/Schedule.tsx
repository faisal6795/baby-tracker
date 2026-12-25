import { fmt, shortDate } from '../../lib/format.ts';
import { dayStart } from '../../lib/stats.ts';
import type { Visit } from '../../lib/vaccines.ts';
import { openVisit } from '../../store/actions.ts';
import { useUi } from '../../store/ui.ts';
import { Icon } from '../ui/Icon.tsx';

function Row({ v, isNext, now }: { v: Visit; isNext: boolean; now: number }) {
  const late = !v.given && v.id !== 'birth' && v.due < dayStart(now);
  const status = v.given ? `Given ${shortDate(v.given)}` : v.id === 'birth' ? 'Check the doctor’s card' : late ? `Was due ${shortDate(v.due)}` : fmt(v.due, { day: 'numeric', month: 'short', year: 'numeric' });
  return <li className={v.given ? 'done' : late ? 'late' : isNext ? 'now' : ''}><button onClick={() => openVisit(v.id)}><i className="node">{v.given && <Icon name="check" />}</i><span><b>{v.name}</b><small>{v.list.join(', ')}</small></span><span className="status">{status}</span></button></li>;
}

// next: the first visit not given yet, if there is one. The list stops two visits after it unless all are asked for.
export function Schedule({ all, next, now }: { all: Visit[]; next?: Visit; now: number }) {
  const open = useUi(s => s.allVisits), few = next ? all.indexOf(next) + 3 : all.length, given = all.filter(v => v.given).length;
  return <section><header><h2>Vaccine schedule</h2><span className="status">{`${given} of ${all.length} done`}</span></header>
    <div className="done-bar" aria-hidden="true"><i style={{ width: `${given / all.length * 100}%` }} /></div>
    <ol className="visits">{(open ? all : all.slice(0, few)).map(v => <Row key={v.id} v={v} isNext={v === next} now={now} />)}</ol>
    {all.length > few && <button className="btn quiet" onClick={() => useUi.setState({ allVisits: !open })}>{open ? 'Show fewer visits' : `Show all ${all.length} visits`}</button>}
    <p className="muted fine">From the IAP 2025 chart. If the doctor’s card says something different, follow the card and change the date here.</p></section>;
}
