import { useLog } from '../../store/log.ts';
import { goTab } from '../../store/navigate.ts';
import { TABS, useUi } from '../../store/ui.ts';
import { Icon } from '../ui/Icon.tsx';
import { usePill } from '../ui/usePill.ts';

const NAMES = { home: 'Home', history: 'History', charts: 'Charts', health: 'Health' };

export function Tabs() {
  const hidden = useLog(s => !!s.gate), [bar, shown] = usePill(useUi(s => s.heading ?? s.tab));
  return <nav id="tabs" aria-label="Main" hidden={hidden}><div ref={bar} role="tablist">
    {TABS.map(t => <button key={t} type="button" role="tab" aria-controls="view" aria-selected={t === shown} onClick={() => goTab(t)}><Icon name={t} /><b>{NAMES[t]}</b></button>)}
  </div></nav>;
}
