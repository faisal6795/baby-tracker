import { useLayoutEffect, useRef } from 'react';
import { calm } from '../../lib/motion.ts';
import { useLog } from '../../store/log.ts';
import { view } from '../../store/navigate.ts';
import { markSeen } from '../../store/seen.ts';
import { useUi } from '../../store/ui.ts';
import { Charts } from '../charts/Charts.tsx';
import { lookAgain } from '../glass/lookAgain.ts';
import { Health } from '../health/Health.tsx';
import { History } from '../history/History.tsx';
import { Home } from '../home/Home.tsx';
import { GateScreen } from './GateScreen.tsx';
import { useSwipe } from './useSwipe.ts';

const PAGES = { home: <Home />, history: <History />, charts: <Charts />, health: <Health /> };
const GROWTH = ['fill', 'grow', 'fade']; // the animations under .draw

export function Pages() {
  const { data, gate } = useLog(), tab = useUi(s => s.tab), draws = useUi(s => s.draws), beside = useSwipe(), drawnAt = useRef(0);

  // Charts and petals grow only when someone opens or changes them.
  useLayoutEffect(() => {
    if (gate) return;
    const page = view(), load = document.getElementById('load')!, wait = load.hidden || load.inert || calm() ? 0 : 450; // Home's petals wait for the loading screen to lift
    drawnAt.current = performance.now();
    page.classList.add('draw'); page.style.setProperty('--gone', `${-wait}ms`);
    const t = setTimeout(() => page.classList.remove('draw'), 1300 + wait);
    return () => clearTimeout(t);
  }, [draws, gate]);

  useLayoutEffect(() => {
    if (gate) return;
    // What new entries add while the page is still growing joins in where the rest already is.
    for (const a of view().getAnimations({ subtree: true })) if (a.pending && GROWTH.includes((a as CSSAnimation).animationName)) a.currentTime = performance.now() - drawnAt.current;
    markSeen(); lookAgain();
  }, [data, gate, draws]);

  if (gate) return <main key="gate" id="view">{gate !== 'loading' && <div className="gate"><GateScreen key={gate} gate={gate} /></div>}</main>;
  // The page beside it stays the same element when it becomes the open one, so nothing in it starts again after a swipe.
  return (beside && beside !== tab ? [tab, beside] : [tab]).map(t => (
    <main key={t} id={t === tab ? 'view' : undefined} className={t === tab ? undefined : 'peek'} inert={t !== tab}>{PAGES[t]}</main>
  ));
}
