import { plural } from '../../lib/format.ts';
import { dayStart, dur, summarise } from '../../lib/stats.ts';
import { useLog } from '../../store/log.ts';
import { useNow } from '../../store/ui.ts';
import { EntryRow } from '../ui/EntryRow.tsx';
import { NextUp } from './NextUp.tsx';
import { Sky } from './Sky.tsx';
import { Tiles } from './Tiles.tsx';

export function Home() {
  const { entries } = useLog(s => s.data), unsent = useLog(s => s.unsent), now = useNow(), today = dayStart(now);
  const s = summarise(entries, today, now), list = entries.filter(e => e.start >= today);
  return <>
    <Sky />
    <div className="pad">
      {unsent && <p className="unsent" role="status">No connection. New entries are saved on this device and will sync later.</p>}
      <Tiles />
      <NextUp />
      <section className="group"><h2>Today <span>{`${dur(s.sleep)} sleep, ${plural(s.feeds, 'feed')}, ${plural(s.diapers, 'diaper')}`}</span></h2>
        {list.length ? list.map(e => <EntryRow key={e.id} entry={e} />) : <p className="muted pad-y">Nothing logged yet today. Tap a button above to start.</p>}</section>
    </div>
  </>;
}
