import { createContext, useContext, useState, type ReactNode } from 'react';
import { useLog } from '../../store/log.ts';

const Marked = createContext<{ on: number | null; mark: (i: number) => void }>({ on: null, mark: () => {} });

// A card whose days can be tapped: the day is marked, and its numbers stand in place of the note until something new is logged.
export function ChartCard({ title, fig, note, days, children }: { title: string; fig?: ReactNode; note: string; days: { read: string }[]; children: ReactNode }) {
  const data = useLog(s => s.data), [tapped, setTapped] = useState<{ data: typeof data; i: number }>();
  const on = tapped?.data === data ? tapped.i : null;
  return <section className="chart"><h2>{title}</h2>{fig}<p className="read">{on === null ? note : days[on].read}</p>
    <Marked value={{ on, mark: i => setTapped({ data, i }) }}>{children}</Marked></section>;
}

// One day in a drawing. Its first child is the see-through box that catches the tap and shows the mark.
export function Hit({ i, partial, children }: { i: number; partial?: boolean; children: ReactNode }) {
  const { on, mark } = useContext(Marked);
  return <g className={`hit${partial ? ' partial' : ''}${on === i ? ' on' : ''}`} onClick={() => mark(i)}>{children}</g>;
}
