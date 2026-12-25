import { everyNth, GridLines, H, LEFT, niceMax, TOP, W, type ChartProps } from './axis.tsx';
import { Hit } from './ChartCard.tsx';

const barTop = (x: number, y: number, w: number, h: number) => {
  const r = Math.min(4, h, w / 2);
  return `M${x} ${y + h}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h}Z`;
};

// One bar per day, its values on top of each other, or side by side when grouped.
export function Columns({ groups, colors, grouped = false, label }: ChartProps) {
  const max = niceMax(Math.max(1, ...groups.map(g => (grouped ? Math.max(...g.values) : g.values.reduce((a, b) => a + b, 0)))));
  const slot = (W - LEFT) / groups.length, y = (v: number) => H - (H - TOP) * v / max;
  const n = grouped ? colors.length : 1, w = Math.min(24, (slot * 0.68 - (n - 1) * 2) / n);
  const bars = (values: number[], i: number) => {
    const x0 = LEFT + slot * i + (slot - (w * n + (n - 1) * 2)) / 2, last = values.findLastIndex(v => v > 0);
    let base = H;
    return values.map((v, k) => {
      if (!v) return null;
      const cap = grouped || k === last, full = H - y(v), h = Math.max(1, cap ? full : full - 2), x = grouped ? x0 + k * (w + 2) : x0, top = (grouped ? H : base) - h;
      base -= full;
      return <path key={k} fill={`var(${colors[k]})`} d={cap ? barTop(x, top, w, h) : `M${x} ${top}h${w}v${h}h${-w}Z`} />;
    });
  };
  return <svg viewBox={`0 0 ${W} ${H + 22}`} role="img" aria-label={label}><GridLines ticks={[0, max / 2, max]} y={y} />
    {groups.map((g, i) => [
      <Hit key={i} i={i} partial={g.partial}><rect x={LEFT + slot * i} y="0" width={slot} height={H} fill="transparent" />{bars(g.values, i)}</Hit>,
      everyNth(groups, i) && <text key={`${i} name`} x={LEFT + slot * (i + 0.5)} y={H + 16} textAnchor="middle">{g.label}</text>,
    ])}</svg>;
}
