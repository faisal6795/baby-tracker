import { fmt, inDays } from '../../lib/format.ts';
import { dayStart } from '../../lib/stats.ts';
import type { Visit } from '../../lib/vaccines.ts';
import { openVisit } from '../../store/actions.ts';
import { DateLeaf } from '../ui/DateLeaf.tsx';
import { GlassButton } from '../ui/GlassButton.tsx';

export function NextVaccines({ next, now }: { next?: Visit; now: number }) {
  if (!next) return <section className="hero"><h2>All vaccines given</h2><p>Every visit up to age 6 is marked as given.</p></section>;
  const when = inDays(next.due);
  return <section className="hero"><p className="when">{next.due < dayStart(now) ? 'Overdue vaccines' : 'Next vaccines'}</p>
    <div className="hero-top"><DateLeaf t={next.due} kind="shot" /><div><h2>{when[0].toUpperCase() + when.slice(1)}</h2><p>{`${next.name}, ${fmt(next.due, { weekday: 'long' })}`}</p></div></div>
    {next.moved && <p className="muted">Moved to keep 4 weeks after the last visit.</p>}
    <ul className="doses">{next.list.map(x => <li key={x}>{x}</li>)}</ul><GlassButton className="btn" onClick={() => openVisit(next.id)}>Mark as given</GlassButton></section>;
}
