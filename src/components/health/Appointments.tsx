import { clock, inDays } from '../../lib/format.ts';
import type { Appointment } from '../../lib/types.ts';
import { openAppointment } from '../../store/actions.ts';
import { DateLeaf } from '../ui/DateLeaf.tsx';
import { Icon } from '../ui/Icon.tsx';

function Row({ a, past }: { a: Appointment; past: boolean }) {
  return <button className="appt" onClick={() => openAppointment(a.id)}><DateLeaf t={a.start} kind="visit" />
    <span><b>{a.title}</b><span>{clock(a.start) + (a.place ? `, ${a.place}` : '')}</span>{a.note && <small>{a.note}</small>}</span><span className="status">{past ? 'Past' : inDays(a.start)}</span></button>;
}

export function Appointments({ list, now }: { list: Appointment[]; now: number }) {
  const soon = list.filter(a => a.start >= now).sort((a, b) => a.start - b.start), past = list.filter(a => a.start < now).sort((a, b) => b.start - a.start);
  return <section><header><h2>Appointments</h2><button className="add" onClick={() => openAppointment()}><Icon name="more" />Add</button></header>
    {list.length ? [...soon, ...past].map(a => <Row key={a.id} a={a} past={a.start < now} />) : <p className="muted">No appointments yet. Tap Add to schedule one.</p>}</section>;
}
