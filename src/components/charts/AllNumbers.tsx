import { shortDate } from '../../lib/format.ts';
import { NUMBERS } from '../../lib/periods.ts';
import type { Day } from '../../lib/stats.ts';

// Its key in ManyDays closes it again when something is logged, the phone is unlocked or the page refreshed.
export function AllNumbers({ days }: { days: Day[] }) {
  return <details><summary>Show all numbers</summary><div className="scroll"><table><tbody>
    <tr><th scope="col">Day</th>{NUMBERS.map(([n, k]) => <th key={k} scope="col">{n}</th>)}</tr>
    {days.map(d => <tr key={d.day}><th scope="row">{shortDate(d.day)}</th>{NUMBERS.map(([, k, show]) => <td key={k}>{show(d[k])}</td>)}</tr>)}</tbody></table></div></details>;
}
