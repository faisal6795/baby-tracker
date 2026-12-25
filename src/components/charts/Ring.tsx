// A 24-hour ring: midnight at the top, noon at the bottom, clockwise.
const C = 150, R = 112, BAND = 20, AROUND = 2 * Math.PI * R;
const CLOCK: [number, string][] = [[0, '12am'], [.25, '6am'], [.5, '12pm'], [.75, '6pm']];
const spot = (f: number, r: number) => { const a = (f * 360 - 90) * Math.PI / 180; return [(C + r * Math.cos(a)).toFixed(2), (C + r * Math.sin(a)).toFixed(2)]; };

// Each sleep is a ring slice with rounded corners that never reach past its real start and end.
function Slice({ from, to }: { from: number; to: number }) {
  const c = Math.min(4, (to - from) * AROUND / 2), s = from + c / AROUND, e = Math.min(to - c / AROUND, s + 0.9999), big = e - s > 0.5 ? 1 : 0, out = R + BAND / 2 - c, inn = R - BAND / 2 + c;
  return <path strokeWidth={(2 * c).toFixed(2)} d={`M${spot(s, out)}A${out} ${out} 0 ${big} 1 ${spot(e, out)}L${spot(e, inn)}A${inn} ${inn} 0 ${big} 0 ${spot(s, inn)}Z`} />;
}
// A longer line for a longer feed, up to 30 minutes.
function Tick({ at, minutes }: { at: number; minutes: number }) {
  const [x1, y1] = spot(at, R + 17), [x2, y2] = spot(at, R + 21 + Math.min(minutes, 30) / 30 * 12);
  return <line x1={x1} y1={y1} x2={x2} y2={y2} />;
}

// Both as fractions of the day.
export function Ring({ sleep, feeds, label }: { sleep: [number, number][]; feeds: { at: number; minutes: number }[]; label: string }) {
  return <svg viewBox="0 0 300 300" className="ring" role="img" aria-label={label}><circle cx={C} cy={C} r={R} className="ring-track" strokeWidth={BAND} />
    <g className="ring-sleep">{sleep.map(([from, to]) => <Slice key={from} from={from} to={to} />)}</g>
    <g className="ring-feed">{feeds.map((f, i) => <Tick key={i} {...f} />)}</g>
    {CLOCK.map(([f, t]) => { const [x, y] = spot(f, R - 24); return <text key={t} x={x} y={+y + 4} textAnchor="middle">{t}</text>; })}</svg>;
}
