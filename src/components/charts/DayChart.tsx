import type { ChartKind } from '../../store/ui.ts';
import { tint, type Group } from './axis.tsx';
import { ChartCard } from './ChartCard.tsx';
import { Columns } from './Columns.tsx';
import { Lines } from './Lines.tsx';

interface Props { kind: ChartKind; title: string; fig: string; per: string; note: string; colors: string[]; names: string[]; groups: Group[]; grouped?: boolean }
export function DayChart({ kind, title, fig, per, note, colors, names, groups, grouped }: Props) {
  const Chart = kind === 'line' ? Lines : Columns;
  return <ChartCard title={title} fig={<p className="fig">{`${fig} `}<small>{per}</small></p>} note={note} days={groups}>
    <Chart label={title} colors={colors} grouped={grouped} groups={groups} />
    {names.length > 1 && <div className="legend">{names.map((n, i) => <span key={n} style={tint(colors[i])}>{n}</span>)}</div>}
  </ChartCard>;
}
