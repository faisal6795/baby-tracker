import { date, shortDate } from '../../lib/format.ts';
import type { Entry } from '../../lib/types.ts';
import type { ChartKind } from '../../store/ui.ts';
import type { Group } from './axis.tsx';
import { ChartCard } from './ChartCard.tsx';
import { Columns } from './Columns.tsx';
import { Lines } from './Lines.tsx';

export function Weight({ entries, kind }: { entries: Entry[]; kind: ChartKind }) {
  const all = entries.filter(e => e.type === 'growth' && e.kg).reverse();
  if (!all.length) return null;
  const first = all[0].start, span = all.at(-1)!.start - first, Chart = kind === 'line' ? Lines : Columns;
  const groups = all.map((e): Group => ({ x: span ? (e.start - first) / span : 0.5, values: [e.kg!], label: shortDate(e.start), read: `${date(e.start)}: ${e.kg} kg` }));
  return <ChartCard title="Weight" note="All measurements since birth." days={groups}><Chart unit="kg" fit label="Weight in kilograms" colors={['--grow']} groups={groups} /></ChartCard>;
}
