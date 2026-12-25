import { dur, type Day } from '../../lib/stats.ts';
import { tint } from './axis.tsx';

export function Balance({ days }: { days: Day[] }) {
  const left = days.reduce((s, d) => s + d.left, 0), right = days.reduce((s, d) => s + d.right, 0), lp = Math.round(left / (left + right) * 100);
  if (!(left + right)) return null;
  return <section className="chart"><h2>Left and right</h2><div className="split" role="img" aria-label={`Left ${lp}%, right ${100 - lp}%`}><i style={tint('--feed', `${lp}%`)} /><i style={tint('--feed-2', `${100 - lp}%`)} /></div>
    <p className="split-names"><span>{`Left ${dur(left)}, ${lp}%`}</span><span>{`Right ${dur(right)}, ${100 - lp}%`}</span></p></section>;
}
