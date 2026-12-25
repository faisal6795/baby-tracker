import { clock, inDays, vaccinesAt } from '../../lib/format.ts';
import { schedule } from '../../lib/vaccines.ts';
import { useLog } from '../../store/log.ts';
import { goTab } from '../../store/navigate.ts';
import { useNow } from '../../store/ui.ts';
import { DateLeaf } from '../ui/DateLeaf.tsx';

// The next appointment or vaccines, whichever comes first.
export function NextUp() {
  const { appointments, visits, settings } = useLog(s => s.data), now = useNow();
  const [up] = [
    ...appointments.filter(a => a.start >= now).map(a => ({ t: a.start, title: a.title, time: `${clock(a.start)}, ` })),
    ...schedule(settings.dob, visits).slice(1).filter(v => !v.given).map(v => ({ t: v.due, title: vaccinesAt(v), time: '' })), // not the ones at birth
  ].sort((a, b) => a.t - b.t);
  return up && <button className="upnext" onClick={() => goTab('health')}><DateLeaf t={up.t} kind={up.time ? 'visit' : 'shot'} /><span><b>{up.title}</b><span className="muted">{up.time + inDays(up.t)}</span></span></button>;
}
