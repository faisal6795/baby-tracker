import { useLog } from '../../store/log.ts';
import { goTab } from '../../store/navigate.ts';
import { TABS, useUi } from '../../store/ui.ts';
import { Glass, Lens, Pill } from '../glass/Glass.tsx';
import { Icon } from '../ui/Icon.tsx';

const NAMES = { home: 'Home', history: 'History', charts: 'Charts', health: 'Health' };

export function Tabs() {
  const hidden = useLog(s => !!s.gate), shown = useUi(s => s.heading ?? s.tab);
  return <nav id="tabs" aria-label="Main" hidden={hidden}><div role="tablist" data-glass-host=""><Glass is="bar" /><Lens value={shown} over="glass" />
    {TABS.map(t => <button key={t} type="button" role="tab" aria-controls="view" aria-selected={t === shown} onClick={() => goTab(t)}>{t === shown && <Pill />}<Icon name={t} /><b>{NAMES[t]}</b></button>)}
  </div></nav>;
}
