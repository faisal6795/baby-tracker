import { FILTERS } from '../../lib/format.ts';
import { useUi } from '../../store/ui.ts';
import { Icon } from '../ui/Icon.tsx';
import { SheetHead } from './SheetHead.tsx';

// The kinds that have no button of their own on the History page.
export function FiltersSheet() {
  return <><SheetHead title="Show in History" />
    <div className="menu">{(['vitd', 'med', 'growth', 'tummy', 'bath', 'note'] as const).map(type =>
      <button key={type} onClick={() => useUi.setState({ filter: type, sheetOpen: false })}><Icon name={type} />{FILTERS[type]}</button>)}</div></>;
}
