import { W } from './axis.tsx';
import { Hit } from './ChartCard.tsx';

export interface HourRow { label: string | number; read: string; cells: (number | null)[] }
const LEFT = 40, CELL = (W - LEFT) / 24, TOP = 16;
const HEAD: [number, string][] = [[0, '12am'], [6, '6am'], [12, '12pm'], [18, '6pm']];

// One row per day, one square per hour.
export function HourGrid({ rows, color, label }: { rows: HourRow[]; color: string; label: string }) {
  const rh = rows.length > 10 ? CELL : 18;
  return <svg viewBox={`0 0 ${W} ${TOP + rows.length * rh}`} role="img" aria-label={label}>
    {HEAD.map(([h, t]) => <text key={h} x={LEFT + h * CELL} y="9">{t}</text>)}
    {rows.map((r, i) => {
      const y = TOP + i * rh;
      return <Hit key={i} i={i}><rect x="0" y={y} width={W} height={rh} fill="transparent" />
        {(rows.length <= 10 || i % 5 === 0) && <text x={LEFT - 8} y={y + rh / 2 + 4} textAnchor="end">{r.label}</text>}
        {r.cells.map((v, h) => v !== null && <rect key={h} x={LEFT + h * CELL} y={y} width={CELL - 2} height={rh - 2} rx="3" {...(v ? { fill: `var(${color})`, fillOpacity: (0.15 + 0.85 * v).toFixed(2) } : { className: 'track' })} />)}</Hit>;
    })}</svg>;
}
