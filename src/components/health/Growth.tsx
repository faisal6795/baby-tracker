import { shortDate } from '../../lib/format.ts';
import type { Entry } from '../../lib/types.ts';
import { add } from '../../store/actions.ts';
import { Icon } from '../ui/Icon.tsx';

// The newest value, and how much it changed since the one before. Each text is one piece: split up, its letters sit a little differently.
function Measure({ entries, name, of, unit }: { entries: Entry[]; name: string; of: 'kg' | 'cm' | 'head'; unit: string }) {
  const [e, was] = entries.filter(x => x.type === 'growth' && x[of]);
  if (!e) return <div className={of}><dt>{name}</dt><dd>Not measured</dd></div>;
  const d = was && e[of]! - was[of]!, change = of === 'kg' ? `${Math.round(Math.abs(d) * 1000)} g` : `${+Math.abs(d).toFixed(1)} cm`;
  return <div className={of}><dt>{name}</dt><dd><strong>{e[of]}</strong>{` ${unit}`}<small>{was ? <>{(d < 0 ? '−' : '+') + change}<br />{`since ${shortDate(was.start)}`}</> : shortDate(e.start)}</small></dd></div>;
}

export function Growth({ entries }: { entries: Entry[] }) {
  return <section><header><h2>Growth</h2><button className="add" onClick={() => add('growth')}><Icon name="more" />Add</button></header>
    <dl className="growth"><Measure entries={entries} name="Weight" of="kg" unit="kg" /><Measure entries={entries} name="Length" of="cm" unit="cm" /><Measure entries={entries} name="Head" of="head" unit="cm" /></dl></section>;
}
