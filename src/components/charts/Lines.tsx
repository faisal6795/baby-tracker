import { everyNth, GridLines, H, LEFT, niceMax, TOP, W, type ChartProps } from './axis.tsx';
import { Hit } from './ChartCard.tsx';

export function Lines({ groups, colors, label, fit = false, unit = '' }: ChartProps) {
  const all = groups.flatMap(g => g.values), lo = fit ? Math.floor(Math.min(...all) * 2) / 2 : 0, hi = fit ? Math.max(lo + 0.5, Math.ceil(Math.max(...all) * 2) / 2) : niceMax(Math.max(1, ...all));
  const span = W - LEFT - (unit ? 74 : 24), slot = span / Math.max(1, groups.length - 1);
  const x = (i: number) => LEFT + 12 + span * (groups[i].x ?? (groups.length > 1 ? i / (groups.length - 1) : 0.5)), y = (v: number) => H - (H - TOP) * (v - lo) / (hi - lo);
  const small = groups.length > 10, end = groups.length - 1;
  // Days with nothing logged are gaps, not zeros.
  const points = (k: number) => groups.map((g, i) => (g.empty ? '' : `${x(i).toFixed(1)},${y(g.values[k]).toFixed(1)}`)).join(' ');
  return <svg viewBox={`0 0 ${W} ${H + 22}`} role="img" aria-label={label}><GridLines ticks={[lo, (lo + hi) / 2, hi]} y={y} />
    {colors.map((c, k) => <polyline key={c} fill="none" stroke={`var(${c})`} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" points={points(k)} />)}
    {groups.map((g, i) => [
      <Hit key={i} i={i}><rect x={x(i) - slot / 2} y="0" width={Math.max(slot, 1)} height={H} fill="transparent" />
        {!g.empty && g.values.map((v, k) => <circle key={k} cx={x(i)} cy={y(v)} r={small ? 2.5 : 4} fill={`var(${g.partial ? '--surface' : colors[k]})`} stroke={`var(${g.partial ? colors[k] : '--surface'})`} strokeWidth={small ? 1 : 2} />)}</Hit>,
      everyNth(groups, i) && <text key={`${i} name`} x={x(i)} y={H + 16} textAnchor="middle">{g.label}</text>,
    ])}
    {unit && <text className="strong" x={x(end) + 9} y={y(groups[end].values[0]) + 4}>{`${groups[end].values[0]} ${unit}`}</text>}</svg>;
}
