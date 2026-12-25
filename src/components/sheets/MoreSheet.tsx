import { latest } from '../../lib/entries.ts';
import { ago } from '../../lib/format.ts';
import { add, titleOf } from '../../store/actions.ts';
import { Icon } from '../ui/Icon.tsx';
import { SheetHead } from './SheetHead.tsx';
import { useLogOnce } from './useLogOnce.ts';

export function MoreSheet() {
  const { entries } = useLogOnce();
  return <><SheetHead title="Log something else" />
    <div className="menu">{(['med', 'tummy', 'bath', 'growth', 'note'] as const).map(type => {
      const last = latest(entries, type);
      return <button key={type} onClick={() => add(type)}><Icon name={type} />{titleOf(type)}<small>{last ? ago(last.start) : 'None yet'}</small></button>;
    })}</div></>;
}
