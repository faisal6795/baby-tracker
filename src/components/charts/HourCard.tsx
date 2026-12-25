import { tint } from './axis.tsx';
import { ChartCard } from './ChartCard.tsx';
import { HourGrid, type HourRow } from './HourGrid.tsx';

export function HourCard({ title, note, color, low, high, rows }: { title: string; note: string; color: string; low: string; high: string; rows: HourRow[] }) {
  return <ChartCard title={title} note={note} days={rows}>
    <HourGrid label={title} color={color} rows={rows} />
    <div className="legend scale"><span style={tint('--page')}>{low}</span><span style={tint(color)}>{high}</span></div>
  </ChartCard>;
}
