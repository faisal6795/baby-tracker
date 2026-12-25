// Moving between the tabs.
import { flushSync } from 'react-dom';
import { move } from '../lib/motion.ts';
import { redraw, TABS, useUi, type Tab } from './ui.ts';

export const view = () => document.getElementById('view')!;
// History stays as it was left, scrolled to the same place, until the app is closed.
let at = 0;
export const historyAt = () => at;

// Drawn at once, so the page is scrolled to its place before anyone sees it.
export function openTab(t: Tab) {
  if (useUi.getState().tab === 'history') at = scrollY;
  flushSync(() => redraw({ tab: t, heading: null, allVisits: false }));
  scrollTo(0, t === 'history' ? at : 0);
}
export function goTab(t: Tab) {
  const { heading, tab } = useUi.getState();
  if (t === (heading ?? tab)) return;
  useUi.setState({ heading: t }); // the bar moves at once; the page itself is drawn right after
  requestAnimationFrame(() => setTimeout(() => {
    const now = useUi.getState();
    if (now.heading !== t) return; // another tab was tapped meanwhile
    const step = TABS.indexOf(t) - TABS.indexOf(now.tab);
    openTab(t);
    if (step) move(view(), [{ transform: `translateX(${Math.sign(step) * 28}px)`, opacity: 0 }, {}], 220);
  }));
}
