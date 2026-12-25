import { date, fmt } from '../../lib/format.ts';

// A small calendar page.
export function DateLeaf({ t, kind }: { t: number; kind: 'visit' | 'shot' }) {
  return <span className={`leaf ${kind}`} aria-label={date(t)}><b>{new Date(t).getDate()}</b><i>{fmt(t, { month: 'short' })}</i></span>;
}
