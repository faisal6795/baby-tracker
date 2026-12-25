import { memo } from 'react';
import { AT_ONCE } from '../../lib/motion.ts';
import { daysIn, period } from '../../lib/periods.ts';
import { dayStart, within } from '../../lib/stats.ts';
import { useLog } from '../../store/log.ts';
import { redraw, setKind, useNow, useUi, type ChartKind, type Range } from '../../store/ui.ts';
import { Segmented, type Choice } from '../ui/Segmented.tsx';
import { ManyDays } from './ManyDays.tsx';
import { OneDay } from './OneDay.tsx';

const RANGES: Choice<Range>[] = [{ value: 'day', label: 'Day' }, { value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }];
const KINDS: Choice<ChartKind>[] = [{ value: 'bar', label: 'Bars' }, { value: 'line', label: 'Lines' }];

// memo: a month is a lot of calculation, so a message or a sheet opening must not start it again.
export const Charts = memo(function Charts() {
  const { entries, settings } = useLog(s => s.data), range = useUi(s => s.range), back = useUi(s => s.back), kind = useUi(s => s.kind), draws = useUi(s => s.draws), now = useNow();
  const p = period(range, back, now), near = within(entries, p.from, p.to, now), all = daysIn(near, p, now), today = dayStart(now);
  const hasOlder = p.from > (entries.at(-1)?.start ?? Infinity), logged = all.some(d => d.day <= today && (d.any || d.sleep));
  // The cards are new after every change here, so they grow again. The switches stay, so their pill can slide.
  const cards = `${draws} ${p.from}`;
  return <>
    <header className="head"><h1>Charts</h1></header>
    <div className="pad">
      <Segmented aria-label="Period" choices={RANGES} value={range} onPick={r => redraw({ range: r, back: 0 })} />
      <div className="period"><button aria-label="Earlier" style={AT_ONCE} disabled={!hasOlder} onClick={() => redraw({ back: back + 1 })}>‹</button><span>{p.name}</span><button aria-label="Later" style={AT_ONCE} disabled={!back} onClick={() => redraw({ back: back - 1 })}>›</button></div>
      {!logged ? <p className="muted">Nothing was logged in this period.</p>
        : range === 'day' ? <OneDay key={cards} entries={entries} d={all[0]} back={back} now={now} />
        : <><div className="kind"><span id="kind-name">Show charts as</span><Segmented aria-labelledby="kind-name" choices={KINDS} value={kind} onPick={setKind} /></div>
          <ManyDays key={cards} name={settings.name} entries={entries} near={near} all={all} range={range} back={back} kind={kind} now={now} /></>}
    </div>
  </>;
});
